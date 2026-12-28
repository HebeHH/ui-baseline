import { useContext, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { hierarchy, treemap, treemapSquarify } from "d3-hierarchy";
import { formatter, share } from "../lib/format.js";
import { useMaybeShared, useValue } from "../state/index.js";
import { Label, type LabelLine, lineWidth } from "./axis.js";
import { ExpandedHeight } from "./frame.js";
import { clip, distinct, LINE, num, pct, px, type Row, str, TEXT, textWidth, TICK, wrap } from "./geometry.js";
import { Canvas, ChartBox, chartName, type ChartProps, CONTEXT, Framed, listed, painter, Tiers, useSelection, Variants } from "./plot.js";

export interface TreemapProps extends Omit<ChartProps, "bind" | "hidden" | "bindHidden" | "selectable"> {
  /**
   * Fields of each row. Default "id", "parent", "label" and "value". A row with no parent is the whole, and a row
   * with no value is the sum of its parts.
   */
  id?: string;
  parent?: string;
  label?: string;
  value?: string;
  /** Field with a shorter name ("MSF") for tiles the full one doesn't fit. Default "short"; rows without one get cut names. */
  short?: string;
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
  /** Take the height of the parent instead, for stage layouts. */
  fill?: boolean;
}
export interface Node { id: string; name: string; short?: string; v: number; group: string; kids: Node[]; up: Node | null }
interface Tile { node: Node; top: Node; x0: number; x1: number; y0: number; y1: number }

function treeOf(data: Row[], f: { id: string; parent: string; label: string; value: string; short: string; colorBy?: string }, rootName: string): Node {
  const byId = new Map(data.map((r) => [str(r[f.id]), { id: str(r[f.id]), name: str(r[f.label]), short: str(r[f.short]) || undefined, v: num(r[f.value]) ?? 0, group: f.colorBy ? str(r[f.colorBy]) : "", kids: [], up: null } as Node]));
  const loose: Node[] = [];
  for (const r of data) {
    const me = byId.get(str(r[f.id]))!, up = r[f.parent] == null ? undefined : byId.get(str(r[f.parent]));
    if (up) { up.kids.push(me); me.up = up; } else loose.push(me);
  }
  // the parts first: a row's own sum has to be known before it is put in order
  const tidy = (n: Node) => { n.kids.forEach(tidy); n.kids.sort((a, b) => b.v - a.v); if (!n.v) n.v = n.kids.reduce((s, k) => s + k.v, 0); };
  if (loose.length === 1 && loose[0]!.kids.length) { tidy(loose[0]!); return loose[0]!; }
  const root: Node = { id: "", name: rootName, v: 0, group: "", kids: loose, up: null };
  loose.forEach((n) => (n.up = root));
  tidy(root);
  return root;
}
/** Only what is named (by id, name or group) or lies inside something named, with the sums made again. */
function only(root: Node, names: string[]): Node {
  const cut = (n: Node, up: Node | null): Node | null => {
    if (up && (names.includes(n.id) || names.includes(n.name) || (n.group && names.includes(n.group)))) return { ...n, up };
    const me: Node = { ...n, up, kids: [] };
    me.kids = n.kids.flatMap((k) => cut(k, me) ?? []).sort((a, b) => b.v - a.v);
    me.v = me.kids.reduce((s, k) => s + k.v, 0);
    return me.kids.length || !up ? me : null;
  };
  return cut(root, null)!;
}
const find = (n: Node, id: string): Node | null => (n.id === id ? n : n.kids.reduce<Node | null>((hit, k) => hit ?? find(k, id), null));
const HEAD = 22;

/** With `fill`: what the box leaves under the path, in px. Null on the server, which draws `height`. */
function useRoom(ref: RefObject<HTMLDivElement | null>, on: boolean | undefined): number | null {
  const [room, setRoom] = useState<number | null>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!on || !el) return;
    const read = () => { const h = el.clientHeight - (el.querySelector<HTMLElement>(".ub-chart-path")?.offsetHeight ?? 0); if (h > 0) setRoom(Math.floor(h)); };
    read();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref, on]);
  return room;
}

/** Parts of a whole by area. Good for "a few big, many small"; for close comparisons use bars. */
export function Treemap(props: TreemapProps) {
  const { data, id = "id", parent = "parent", label = "label", value = "value", short = "short", levels = 1, colorBy, open, onOpenChange, bind, bindHighlight, rootName = "All", minShare = 0.004, height = 380, format, colors } = props;
  const room = useRef<HTMLDivElement>(null);
  const filled = useRoom(room, props.fill), expanded = useContext(ExpandedHeight);
  const H = expanded ?? filled ?? height;
  const fmt = formatter(format);
  const whole = treeOf(data, { id, parent, label, value, short, colorBy }, rootName);
  const [shared] = useMaybeShared<string[]>(props.bindShow, { initial: props.show });
  const show = (props.bindShow ? shared : props.show) ?? [];
  const root = show.length ? only(whole, show) : whole;
  const [openId, setOpen] = useValue<string | null>({ value: bind ? undefined : open, defaultValue: open ?? null, onValueChange: onOpenChange, bind }, null);
  const at = (openId && find(root, openId)) || root;
  const here = at.kids.length ? at : at.up ?? root;
  const deep = root.kids.some((k) => k.kids.length > 1);
  const drill = props.drill ?? deep;

  // colour belongs to the top block (or its group), so it stays the same after opening one
  const groups = distinct(data.filter((r) => str(r[parent]) === whole.id || (!whole.id && r[parent] == null)), colorBy).filter(Boolean);
  const names = colorBy ? groups : whole.kids.length <= 8 ? whole.kids.map((k) => k.name) : [""]; // of everything, so a filter changes no colour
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
    <ChartBox moveOn={[data, H, here.id, levels, show.join("\u0000")]}>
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
                <Tiers plan={(w) => [tiles.map((t) => tileLines(t.node, (t.x1 - t.x0) * w, t.y1 - t.y0, fmt)), heads.map((t) => headLine(t, w, fmt))] as const}>
                  {([inTiles, inHeads]) => (
                    <>
                      {tiles.map((t, i) => { const l = inTiles[i]; return l && <Label key={t.node.id} className={l.small ? "ub-label ub-tile-small" : "ub-label"} size={l.small ? TICK : TEXT} f={t.x0} dx={l.pad} y={px(l.flat ? (t.y0 + t.y1) / 2 : t.y0 + 4)} at={l.flat ? "middle" : "top"} lines={l.lines} onFill={on(t.node)} />; })}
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
    <Framed props={props as ChartProps & { fill?: boolean }} parts={{
      items: colorBy ? groups.map((g) => ({ id: g, color: color(g), value: root.kids.filter((k) => k.group === g).reduce((s, k) => s + k.v, 0) })) : [], needed: !!colorBy,
      table: {
        columns: [{ key: "n", label: here === root ? "Part" : `Part of ${here.name}` }, ...(colorBy && here === root ? [{ key: "g", label: colorBy.charAt(0).toUpperCase() + colorBy.slice(1) }] : []), { key: "v", label: "Amount", format: format ?? { kind: "number" as const } }, { key: "s", label: "Share", format: { kind: "percent" as const } }],
        rows: here.kids.map((k) => ({ n: k.name, g: k.group, v: k.v, s: here.v ? (k.v / here.v) * 100 : 0 })),
      },
    }}>{props.fill ? <div ref={room} className="ub-chart-room">{plot}</div> : plot}</Framed>
  );
}

export interface TileLabel { lines: LabelLine[]; /** Set in the small size. */ small?: boolean; /** One line across the middle: too low for the usual inset. */ flat?: boolean; pad: number }
/**
 * What a tile says. Every tile that can hold some text gets some, in this order: the name whole (then its short
 * form), at the usual size and then smaller; the name cut short; the figure alone. Only slivers under about
 * 24 by 14 px stay blank. The hover card and the table have the full names.
 */
export function tileLines({ name, short, v }: Pick<Node, "name" | "short" | "v">, w: number, h: number, fmt: (v: number) => string): TileLabel | null {
  if (w < 24 || h < 14) return null;
  const flat = h < LINE + 8, pad = w < 60 ? 3 : 6, width = w - 2 * pad;
  const sizes = flat && h < LINE + 2 ? [true] : [false, true];
  const rows = (small: boolean) => (flat ? 1 : Math.min(5, Math.floor((h - 7) / (small ? LINE - 1 : LINE))));
  for (const text of short ? [name, short] : [name]) for (const small of sizes) {
    const size = small ? TICK : TEXT, room = rows(small), lines = wrap(text, width, room, { size });
    if (!lines) continue;
    const own: LabelLine = { value: fmt(v) }, last: LabelLine = { text: lines.at(-1)!, value: fmt(v) };
    return { small, flat, pad, lines: lines.length < room && lineWidth(own, { size }) <= width ? [...lines, own] : lineWidth(last, { size }) <= width ? [...lines.slice(0, -1), last] : lines };
  }
  const cut = clip(short ?? name, width, rows(true), { size: TICK }), letters = cut.join("").length - 1;
  if (letters >= 4 && cut.at(-1)!.length > 2) return { small: true, flat, pad, lines: cut };
  if (textWidth(fmt(v), { size: TICK, face: "data" }) <= width) return { small: true, flat, pad, lines: [{ value: fmt(v) }] };
  const one = clip(short ?? name, width, 1, { size: TICK });
  return textWidth(one[0]!, { size: TICK }) <= width ? { small: true, flat, pad, lines: one } : null;
}
function headLine(t: Tile, w: number, fmt: (v: number) => string): LabelLine | null {
  const width = (t.x1 - t.x0) * w - 12, both: LabelLine = { text: t.node.name, value: fmt(t.node.v) };
  if (lineWidth(both, { bold: true }) <= width) return both;
  return width >= 60 ? clip(t.node.name, width, 1, { bold: true })[0]! : null;
}
