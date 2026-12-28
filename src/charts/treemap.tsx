import { useContext } from "react";
import { hierarchy, treemap, treemapSquarify } from "d3-hierarchy";
import { formatter, share } from "../lib/format.js";
import { useValue } from "../state/index.js";
import { Label, type LabelLine, lineWidth } from "./axis.js";
import { ExpandedHeight } from "./frame.js";
import { clip, distinct, LINE, num, pct, px, type Row, str, wrap } from "./geometry.js";
import { Canvas, ChartBox, chartName, type ChartProps, CONTEXT, Framed, listed, painter, Tiers, useSelection, Variants } from "./plot.js";

export interface TreemapProps extends Omit<ChartProps, "bind" | "hidden" | "bindHidden" | "show" | "bindShow" | "selectable"> {
  /** Fields of each row. Default "id", "parent", "label" and "value". A row with no parent is the whole. */
  id?: string;
  parent?: string;
  label?: string;
  value?: string;
  /** How many levels to draw at once: 2 puts the parts of each block inside it. */
  levels?: 1 | 2;
  /** Field on the top rows that colours them (a sector). Default: one colour per top row, or one for all when there are more than eight. */
  colorBy?: string;
  /** The id of the block that is open; null for the whole. A click opens a block, the path above the chart goes back. */
  open?: string | null;
  onOpenChange?: (id: string | null) => void;
  /** Share which block is open under this name. */
  bind?: string;
  /** Share the highlight under this name. */
  bindHighlight?: string;
  /** Let blocks open. Default true when there is something inside them. */
  drill?: boolean;
  /** What to call the whole when the data has no row for it. */
  rootName?: string;
  /** Parts below this share of the view are added up in one tile. Default 0.004. */
  minShare?: number;
  height?: number;
}
interface Node { id: string; name: string; v: number; group: string; kids: Node[]; up: Node | null }
interface Tile { node: Node; top: Node; x0: number; x1: number; y0: number; y1: number }

function treeOf(data: Row[], f: { id: string; parent: string; label: string; value: string; colorBy?: string }, rootName: string): Node {
  const byId = new Map(data.map((r) => [str(r[f.id]), { id: str(r[f.id]), name: str(r[f.label]), v: num(r[f.value]) ?? 0, group: f.colorBy ? str(r[f.colorBy]) : "", kids: [], up: null } as Node]));
  const loose: Node[] = [];
  for (const r of data) {
    const me = byId.get(str(r[f.id]))!, up = r[f.parent] == null ? undefined : byId.get(str(r[f.parent]));
    if (up) { up.kids.push(me); me.up = up; } else loose.push(me);
  }
  const tidy = (n: Node) => { n.kids.sort((a, b) => b.v - a.v); n.kids.forEach(tidy); if (!n.v) n.v = n.kids.reduce((s, k) => s + k.v, 0); };
  if (loose.length === 1 && loose[0]!.kids.length) { tidy(loose[0]!); return loose[0]!; }
  const root: Node = { id: "", name: rootName, v: 0, group: "", kids: loose, up: null };
  loose.forEach((n) => (n.up = root));
  tidy(root);
  return root;
}
const find = (n: Node, id: string): Node | null => (n.id === id ? n : n.kids.reduce<Node | null>((hit, k) => hit ?? find(k, id), null));
const HEAD = 22;

/** Parts of a whole by area. Good for "a few big, many small"; for close comparisons use bars. */
export function Treemap(props: TreemapProps) {
  const { data, id = "id", parent = "parent", label = "label", value = "value", levels = 1, colorBy, open, onOpenChange, bind, bindHighlight, rootName = "All", minShare = 0.004, height = 380, format, colors } = props;
  const H = useContext(ExpandedHeight) ?? height;
  const fmt = formatter(format);
  const root = treeOf(data, { id, parent, label, value, colorBy }, rootName);
  const [openId, setOpen] = useValue<string | null>({ value: bind ? undefined : open, defaultValue: open ?? null, onValueChange: onOpenChange, bind }, null);
  const at = (openId && find(root, openId)) || root;
  const here = at.kids.length ? at : at.up ?? root;
  const deep = root.kids.some((k) => k.kids.length > 1);
  const drill = props.drill ?? deep;

  // colour belongs to the top block (or its group), so it stays the same after opening one
  const groups = distinct(data.filter((r) => str(r[parent]) === root.id || (!root.id && r[parent] == null)), colorBy).filter(Boolean);
  const names = colorBy ? groups : root.kids.length <= 8 ? root.kids.map((k) => k.name) : [""];
  const color = painter(names, colors, "fill");
  const topOf = (n: Node): Node => { let t = n; while (t.up && t.up !== root) t = t.up; return t; };
  const colorOf = (n: Node) => { const t = topOf(n); return color(colorBy ? t.group : names.length === 1 && !names[0] ? "" : t.name); };
  const pick = useSelection({ highlight: props.highlight, onHighlightChange: props.onHighlightChange, bind: bindHighlight }, [...new Set([...groups, ...data.flatMap((r) => [str(r[id]), str(r[label])])])]);
  const on = (n: Node): boolean => { for (let t: Node | null = n; t; t = t.up) if (pick.any && pick.on(t.id, t.name, t.group)) return true; return !pick.any; };

  const total = here.kids.reduce((s, k) => s + Math.max(0, k.v), 0);
  const fold = (kids: Node[], up: Node): Node[] => {
    const big = kids.filter((k) => k.v > 0 && k.v / total >= minShare), small = kids.filter((k) => k.v > 0 && k.v / total < minShare);
    return small.length < 2 ? [...big, ...small] : [...big, { id: `${up.id}…`, name: `${small.length} smaller`, v: small.reduce((s, k) => s + k.v, 0), group: "", kids: [], up }];
  };
  type Pack = { node: Node; kids: Pack[] };
  const pack: Pack = { node: here, kids: fold(here.kids, here).map((k) => ({ node: k, kids: levels === 2 && k.kids.length > 1 ? fold(k.kids, k).map((c) => ({ node: c, kids: [] })) : [] })) };
  // The layout is made for one typical width on each side of the breakpoint and stretched to the real one,
  // so tiles don't regroup while a window is resized or when the page hydrates.
  const lay = (kind: "narrow" | "wide") => {
    const W = kind === "narrow" ? 310 : 820;
    const h = hierarchy<Pack>(pack, (d) => d.kids).sum((d) => (d.kids.length ? 0 : Math.max(0, d.node.v)));
    const out = treemap<Pack>().size([W, H]).tile(treemapSquarify.ratio(1.3)).paddingTop((n) => (n.depth === 1 && n.children ? HEAD : 0))(h);
    const tile = (n: (typeof out.children & object)[number], top: Node): Tile => ({ node: n.data.node, top, x0: n.x0 / W, x1: n.x1 / W, y0: n.y0, y1: n.y1 });
    const tops = out.children ?? [];
    return { tiles: tops.flatMap((t) => (t.children ? t.children.map((c) => tile(c, t.data.node)) : [tile(t, t.data.node)])), heads: tops.filter((t) => t.children).map((t) => tile(t, t.data.node)) };
  };
  const canOpen = (t: Tile) => drill && t.top.kids.length > 1 && t.top !== here;

  const summary = props.summary ?? (here.kids.length ? `${here.name}, ${fmt(here.v)}, in ${here.kids.length} parts. ${listed(here.kids.slice(0, 5).map((k) => `${k.name} ${fmt(k.v)}`))}${here.kids.length > 5 ? `, and ${here.kids.length - 5} more` : ""}.` : "Nothing to show.");
  const trail: Node[] = []; for (let t: Node | null = here; t; t = t.up) trail.unshift(t);
  const plot = (
    <ChartBox moveOn={[data, H, here.id, levels]}>
      {drill && (
        <nav className="ub-chart-path" aria-label="Open part">
          <ol>{trail.map((n, i) => <li key={n.id}>{i < trail.length - 1 ? <button type="button" onClick={() => setOpen(n === root ? null : n.id)}>{n.name}</button> : <span aria-current="true">{n.name}</span>}</li>)}</ol>
          <span className="ub-value">{fmt(here.v)}</span>
        </nav>
      )}
      <Variants>{(kind) => {
        const { tiles, heads } = lay(kind);
        return (
          <Canvas name={chartName(props as ChartProps, "Treemap")} summary={summary} height={H} ml={1} mr={1}
            nav={{
              count: tiles.length,
              at: (i) => { const t = tiles[i]!; return { f: (t.x0 + t.x1) / 2, y: (t.y0 + t.y1) / 2, tip: { kicker: t.node !== t.top ? t.top.name : t.top.group || undefined, swatch: colorOf(t.node), title: t.node.name, figure: fmt(t.node.v), facts: [{ label: `Of ${here === root ? "the total" : here.name}`, value: share(t.node.v, here.v) }], hint: canOpen(t) ? `Click to open ${t.top.name}` : undefined } }; },
              locate: (f, y) => {
                const i = tiles.findIndex((t) => f >= t.x0 && f < t.x1 && y >= t.y0 && y < t.y1);
                if (i >= 0) return i;
                // on a block's name: its first tile stands for it
                const h = heads.find((t) => f >= t.x0 && f < t.x1 && y >= t.y0 && y < t.y1);
                return h ? tiles.findIndex((t) => t.top === h.node) : null;
              },
              select: drill || pick.toggle ? (i) => { const t = tiles[i]!; if (canOpen(t)) setOpen(t.top.id); else pick.toggle?.(t.node.name); } : undefined,
            }}>
            {(active) => (
              <>
                {heads.map((t) => <rect key={t.node.id} className="ub-tile" data-head="" data-quiet={on(t.node) ? undefined : ""} x={pct(t.x0)} width={pct(t.x1 - t.x0)} y={px(t.y0)} height={px(t.y1 - t.y0)} style={{ fill: on(t.node) ? colorOf(t.node) : CONTEXT }} />)}
                {tiles.map((t, i) => <rect key={t.node.id} className="ub-tile" data-active={active === i ? "" : undefined} data-quiet={on(t.node) ? undefined : ""} x={pct(t.x0)} width={pct(t.x1 - t.x0)} y={px(t.y0)} height={px(t.y1 - t.y0)} style={{ fill: on(t.node) ? colorOf(t.node) : CONTEXT }} />)}
                <Tiers plan={(w) => [tiles.map((t) => tileLines(t, w, fmt)), heads.map((t) => headLine(t, w, fmt))] as const}>
                  {([inTiles, inHeads]) => (
                    <>
                      {tiles.map((t, i) => inTiles[i] && <Label key={t.node.id} f={t.x0} dx={6} y={px(t.y0 + 4)} at="top" lines={inTiles[i]!} onFill={on(t.node)} />)}
                      {heads.map((t, i) => inHeads[i] && <Label key={t.node.id} className="ub-label ub-tile-head" f={t.x0} dx={6} y={px(t.y0 + HEAD / 2)} lines={[inHeads[i]!]} onFill={on(t.node)} />)}
                    </>
                  )}
                </Tiers>
              </>
            )}
          </Canvas>
        );
      }}</Variants>
    </ChartBox>
  );
  return (
    <Framed props={props as ChartProps} parts={{
      items: colorBy ? groups.map((g) => ({ id: g, color: color(g), value: root.kids.filter((k) => k.group === g).reduce((s, k) => s + k.v, 0) })) : [], needed: !!colorBy,
      table: {
        columns: [{ key: "n", label: here === root ? "Part" : `Part of ${here.name}` }, ...(colorBy && here === root ? [{ key: "g", label: colorBy.charAt(0).toUpperCase() + colorBy.slice(1) }] : []), { key: "v", label: "Amount", format: format ?? { kind: "number" as const } }, { key: "s", label: "Share", format: { kind: "percent" as const } }],
        rows: here.kids.map((k) => ({ n: k.name, g: k.group, v: k.v, s: here.v ? (k.v / here.v) * 100 : 0 })),
      },
    }}>{plot}</Framed>
  );
}

/** Name and figure if both fit, else the name, else nothing: a tile never holds a cut-off word. The hover card and the table have them all. */
function tileLines(t: Tile, w: number, fmt: (v: number) => string): LabelLine[] | null {
  const width = (t.x1 - t.x0) * w - 12, room = Math.floor((t.y1 - t.y0 - 7) / LINE);
  if (room < 1) return null;
  const name = wrap(t.node.name, width, Math.min(room, 5));
  if (!name) return null;
  const one: LabelLine = { text: name.at(-1)!, value: fmt(t.node.v) }, own: LabelLine = { value: fmt(t.node.v) };
  if (name.length < room && lineWidth(own) <= width) return [...name, own];
  return lineWidth(one) <= width ? [...name.slice(0, -1), one] : name;
}
function headLine(t: Tile, w: number, fmt: (v: number) => string): LabelLine | null {
  const width = (t.x1 - t.x0) * w - 12, both: LabelLine = { text: t.node.name, value: fmt(t.node.v) };
  if (lineWidth(both, { bold: true }) <= width) return both;
  return width >= 60 ? clip(t.node.name, width, 1, { bold: true })[0]! : null;
}
