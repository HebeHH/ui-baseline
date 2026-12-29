import { useLayoutEffect, useRef, useState, type RefObject } from "react";
import type { CSSProperties } from "react";
import { hierarchy, treemap, treemapDice, treemapSquarify } from "d3-hierarchy";
import { formatter, share } from "../lib/format.js";
import { useMaybeShared, useValue } from "../state/index.js";
import { Label, type LabelLine, lineWidth } from "./axis.js";
import { useTall } from "./frame.js";
import { clip, distinct, LINE, num, pct, px, type Row, str, TEXT, type TextStyle, textWidth, TICK, wrap } from "./geometry.js";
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
  /** Field with a shorter name ("MSF") for tiles the full one doesn't fit. Default "short"; without one a long name is cut, but never to a stub. */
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
interface Tile { node: Node; top: Node; x0: number; x1: number; y0: number; y1: number; /** Px taken off the left and right, for the gap between groups. */ l: number; r: number; /** A group's name: where its room ends across, its middle down, and how many lines it may take. */ head?: { x1: number; y: number; rows: number } }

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
/** A group's strip with one line of name in it, and what is kept free beside the name. */
const HEAD = 22, HEAD_PAD = 12;
/** Half the paper left between two groups, in px, so neighbours of one colour don't read as one. */
const GAP = 1.5;

interface Pack { node: Node; kids: Pack[] }
type Placed = Pick<Tile, "node" | "x0" | "x1" | "y0" | "y1">;
type Group = { at: Placed; kids: Placed[]; head?: Tile["head"] };
type Write = (v: number) => string;
/** The strip a group's name gets: one line, or two or three where the group is narrow and tall enough to spare them. */
function headRoom(node: Node, w: number, h: number, fmt: Write): number {
  const rows = Math.min(3, Math.max(1, 1 + Math.floor((h / 5 - HEAD) / LINE)));
  return HEAD + ((headLines(node, w - HEAD_PAD - 2 * GAP, rows, fmt)?.length ?? 1) - 1) * LINE;
}
/** Squares off the blocks in a box; the ones with parts keep a strip on top for their name. */
function squares(top: Pack, w: number, h: number, fmt: Write): Group[] {
  const root = hierarchy<Pack>(top, (d) => d.kids).sum((d) => (d.kids.length ? 0 : Math.max(0, d.node.v)));
  const out = treemap<Pack>().size([w, h]).tile(treemapSquarify.ratio(1.3)).paddingTop((n) => (n.depth === 1 && n.children ? headRoom(n.data.node, n.x1 - n.x0, n.y1 - n.y0, fmt) : 0))(root);
  const at = (n: (typeof out.children & object)[number]): Placed => ({ node: n.data.node, x0: n.x0, x1: n.x1, y0: n.y0, y1: n.y1 });
  // a group lower than its name and a line of text is one tile: d3 would push its parts out of the chart
  return (out.children ?? []).map((t) => ({ at: at(t), kids: t.y1 - t.y0 < HEAD + 14 ? [] : (t.children ?? []).map(at) }));
}
const areaOf = (g: Group) => (g.kids.length ? g.kids : [g.at]).reduce((s, t) => s + (t.x1 - t.x0) * (t.y1 - t.y0), 0);
/**
 * Every tile and group, across as a share of the width and down in px. When the last and smallest group would be a
 * column too thin for its own name, it lies along the bottom instead: named above its tiles, or, where those are
 * lower than a line of text, beside them. Its tiles keep the same scale as all the others either way.
 */
export function layTiles(pack: Pack, w: number, h: number, fmt: Write = String): { tiles: Tile[]; heads: Tile[] } {
  let groups = squares(pack, w, h, fmt);
  const last = groups.at(-1), end = pack.kids.at(-1);
  if (last && end && groups.length > 2 && last.kids.length) {
    const wide = last.at.x1 - last.at.x0;
    if (last.at.y1 - last.at.y0 > 2 * wide && textWidth(last.at.node.name, { bold: true }) > wide - 12) {
      const most: Pack = { node: pack.node, kids: pack.kids.slice(0, -1) }, sum = (p: Pack) => p.kids.reduce((s, k) => s + Math.max(0, k.node.v), 0);
      const share = Math.max(0, end.node.v) / sum(pack);
      let deep = share * (h - HEAD), rest = squares(most, w, h - HEAD - deep, fmt), beside = deep < 14;
      if (beside) {
        rest = squares(most, w, h - HEAD, fmt);
        deep = (rest.reduce((s, g) => s + areaOf(g), 0) / sum(most)) * end.node.v / w;
        beside = deep < HEAD;
      }
      const x0 = beside ? w * (1 - deep / HEAD) : 0, y0 = beside ? h - HEAD : h - deep;
      const row = hierarchy<Pack>(end, (d) => d.kids).sum((d) => (d.kids.length ? 0 : Math.max(0, d.node.v)));
      const kids = (treemap<Pack>().size([w - x0, h - y0]).tile(treemapDice)(row).children ?? []).map((t): Placed => ({ node: t.data.node, x0: x0 + t.x0, x1: x0 + t.x1, y0: y0 + t.y0, y1: y0 + t.y1 }));
      const top = beside ? y0 : y0 - HEAD;
      groups = [...rest, { at: { node: end.node, x0: 0, x1: w, y0: top, y1: h }, kids, head: beside ? { x1: x0 / w, y: (y0 + h) / 2, rows: 1 } : undefined }];
    }
  }
  const apart = groups.some((g) => g.kids.length) ? GAP : 0, eps = 1e-6;
  const tile = (t: Placed, g: Group): Tile => {
    const edge = (a: number, b: number, end: number) => (apart && Math.abs(a - b) < eps && Math.abs(b - end) > eps ? apart : 0); // on its group's edge, and not the chart's
    return { node: t.node, top: g.at.node, x0: t.x0 / w, x1: t.x1 / w, y0: t.y0 + edge(t.y0, g.at.y0, 0), y1: t.y1 - edge(t.y1, g.at.y1, h), l: edge(t.x0, g.at.x0, 0), r: edge(t.x1, g.at.x1, w) };
  };
  return {
    tiles: groups.flatMap((g) => (g.kids.length ? g.kids : [g.at]).map((t) => tile(t, g))),
    heads: groups.filter((g) => g.kids.length).map((g) => {
      const t = tile(g.at, g), strip = Math.min(...g.kids.map((k) => k.y0)) - g.at.y0;
      return { ...t, head: g.head ? { ...g.head, y: g.head.y + (t.y0 - g.at.y0) / 2 } : { x1: t.x1, y: (t.y0 + g.at.y0 + strip) / 2, rows: 1 + Math.round((strip - HEAD) / LINE) } };
    }),
  };
}
/** A tile's rect. The gap is taken off in CSS, because an attribute can't mix a share with px; without it there is only no gap. */
const rectOf = (t: Tile) => ({ x: pct(t.x0), width: pct(t.x1 - t.x0), y: px(t.y0), height: px(t.y1 - t.y0) });
const gapOf = (t: Tile) => (t.l || t.r ? ({ x: `calc(${pct(t.x0)} + ${t.l}px)`, width: `calc(${pct(t.x1 - t.x0)} - ${t.l + t.r}px)` } as CSSProperties) : undefined);
const roomOf = (t: Tile, w: number) => (t.x1 - t.x0) * w - t.l - t.r;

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
  const filled = useRoom(room, props.fill), [expanded, onTall] = useTall();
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
  const pack: Pack = { node: here, kids: fold(here.kids, here).map((k) => ({ node: k, kids: levels === 2 && k.kids.length > 1 ? fold(k.kids, k).map((c) => ({ node: c, kids: [] })) : [] })) };
  // The layout is made for one typical width on each side of the breakpoint and stretched to the real one,
  // so tiles don't regroup while a window is resized or when the page hydrates.
  const lay = (kind: "narrow" | "wide") => layTiles(pack, kind === "narrow" ? 310 : 820, H, fmt);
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
              at: (i) => { const t = tiles[i]!; return { f: (t.x0 + t.x1) / 2, y: (t.y0 + t.y1) / 2, tip: { kicker: t.node !== t.top ? t.top.name : t.top.group || undefined, swatch: colorOf(t.node), title: t.node.name, figure: fmt(t.node.v), facts: [{ label: `Of ${here === root ? "the total" : here.name}`, value: share(t.node.v, here.v) }], hint: canOpen(t) ? `Press to open ${t.top.name}` : undefined } }; },
              locate: (f, y) => {
                const i = tiles.findIndex((t) => f >= t.x0 && f < t.x1 && y >= t.y0 && y < t.y1);
                if (i >= 0) return i;
                // on a block's name: its first tile stands for it
                const h = heads.find((t) => f >= t.x0 && f < t.x1 && y >= t.y0 && y < t.y1);
                return h ? tiles.findIndex((t) => t.top === h.node) : null;
              },
              select: drill || pick.toggle ? (i) => { const t = tiles[i]!; if (canOpen(t)) { setOpen(t.top.id); return "gone"; } pick.toggle?.(t.node.name); } : undefined,
            }}>
            {(active) => (
              <>
                {heads.map((t) => <rect key={t.node.id} className="ub-tile" data-head="" data-quiet={on(t.node) ? undefined : ""} {...rectOf(t)} style={{ ...gapOf(t), fill: on(t.node) ? colorOf(t.node) : CONTEXT }} />)}
                {tiles.map((t, i) => <rect key={t.node.id} className="ub-tile" data-active={active === i ? "" : undefined} data-quiet={on(t.node) ? undefined : ""} {...rectOf(t)} style={{ ...gapOf(t), fill: on(t.node) ? colorOf(t.node) : CONTEXT }} />)}
                <Tiers plan={(w) => [tiles.map((t) => tileLines(t.node, roomOf(t, w), t.y1 - t.y0, fmt)), heads.map((t) => headLines(t.node, (t.head!.x1 - t.x0) * w - t.l - t.r - HEAD_PAD, t.head!.rows, fmt))] as const}>
                  {([inTiles, inHeads]) => (
                    <>
                      {tiles.map((t, i) => { const l = inTiles[i]; return l && <Label key={t.node.id} className={l.small ? "ub-label ub-tile-small" : "ub-label"} size={l.small ? TICK : TEXT} f={t.x0} dx={t.l + l.pad} y={px(l.flat ? (t.y0 + t.y1) / 2 : t.y0 + 4)} at={l.flat ? "middle" : "top"} lines={l.lines} onFill={on(t.node)} />; })}
                      {heads.map((t, i) => inHeads[i] && <Label key={t.node.id} className="ub-label ub-tile-head" f={t.x0} dx={t.l + 6} y={px(t.head!.y)} lines={inHeads[i]!} onFill={on(t.node)} />)}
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
    <Framed props={props as ChartProps & { fill?: boolean }} onTall={onTall} parts={{
      items: colorBy ? groups.map((g) => ({ id: g, color: color(g), value: root.kids.filter((k) => k.group === g).reduce((s, k) => s + k.v, 0) })) : [], needed: !!colorBy,
      table: {
        columns: [{ key: "n", label: here === root ? "Part" : `Part of ${here.name}` }, ...(colorBy && here === root ? [{ key: "g", label: colorBy.charAt(0).toUpperCase() + colorBy.slice(1) }] : []), { key: "v", label: "Amount", format: format ?? { kind: "number" as const } }, { key: "s", label: "Share", format: { kind: "percent" as const } }],
        rows: here.kids.map((k) => ({ n: k.name, g: k.group, v: k.v, s: here.v ? (k.v / here.v) * 100 : 0 })),
      },
    }}>{props.fill ? <div ref={room} className="ub-chart-room">{plot}</div> : plot}</Framed>
  );
}

export interface TileLabel { lines: LabelLine[]; /** Set in the small size. */ small?: boolean; /** One line across the middle: too low for the usual inset. */ flat?: boolean; pad: number }
const STUB = 5;
/** A name cut to fit, or null when what is left says nothing: fewer than five letters of a word, or of a name. */
export function cutName(name: string, width: number, max: number, style?: TextStyle): string[] | null {
  const lines = clip(name, width, max, style);
  if (!lines.at(-1)!.endsWith("…")) return lines;
  const words = name.split(/\s+/);
  let last = lines.pop()!.slice(0, -1);
  const at = last.lastIndexOf(" ") + 1;
  if (last.length - at < STUB && !words.includes(last.slice(at))) last = last.slice(0, at);
  for (;;) {
    last = last.replace(/(?:(?:^|\s+)(?:and|of|the|for|in|to|&))+\s*$/i, "").replace(/[\s,(&-]+$/, "");
    if (last) break;
    if (!lines.length) return null;
    last = lines.pop()!;
  }
  return last.length >= STUB && textWidth(`${last}…`, style) <= width ? [...lines, `${last}…`] : null;
}
/**
 * What a tile says, the first of these that fits: the name whole, at the usual size and then smaller; its short form,
 * the same way; either of them closer to the edges; the name cut, never to a stub like "Env…"; the figure alone.
 * A tile with room for none of them stays blank. The hover card and the table have the full names.
 */
export function tileLines({ name, short, v }: Pick<Node, "name" | "short" | "v">, w: number, h: number, fmt: (v: number) => string): TileLabel | null {
  if (w < 24 || h < 14) return null;
  const flat = h < LINE + 8, names = short ? [name, short] : [name];
  const sizes = flat && h < LINE + 2 ? [true] : [false, true];
  const rows = (small: boolean) => (flat ? 1 : Math.min(5, Math.floor((h - 7) / (small ? LINE - 1 : LINE))));
  for (const pad of w < 60 ? [3] : [6, 3]) for (const text of names) for (const small of sizes) {
    const size = small ? TICK : TEXT, room = rows(small), width = w - 2 * pad, lines = wrap(text, width, room, { size });
    if (!lines) continue;
    const own: LabelLine = { value: fmt(v) }, last: LabelLine = { text: lines.at(-1)!, value: fmt(v) };
    return { small, flat, pad, lines: lines.length < room && lineWidth(own, { size }) <= width ? [...lines, own] : lineWidth(last, { size }) <= width ? [...lines.slice(0, -1), last] : lines };
  }
  const pad = w < 60 ? 3 : 6, width = w - 2 * pad;
  const cut = cutName(short ?? name, width, rows(true), { size: TICK });
  if (cut) return { small: true, flat, pad, lines: cut };
  return textWidth(fmt(v), { size: TICK, face: "data" }) <= width ? { small: true, flat, pad, lines: [{ value: fmt(v) }] } : null;
}
/**
 * What a group's strip says, the first that fits: its name with its figure; its short form with the figure, where the
 * name would take more than a line and leave the figure out; the name alone; its short form; the name cut.
 */
export function headLines({ name, short, v }: Pick<Node, "name" | "short" | "v">, width: number, rows: number, fmt: Write): LabelLine[] | null {
  const bold = { bold: true }, value = fmt(v);
  const lay = (text: string): { lines: LabelLine[]; figure: boolean } | null => {
    const lines = wrap(text, width, rows, bold);
    if (!lines) return null;
    const last: LabelLine = { text: lines.at(-1)!, value };
    if (lineWidth(last, bold) <= width) return { lines: [...lines.slice(0, -1), last], figure: true };
    return lines.length < rows && lineWidth({ value }, bold) <= width ? { lines: [...lines, { value }], figure: true } : { lines, figure: false };
  };
  const whole = lay(name), brief = short ? lay(short) : null;
  if (brief && !whole?.figure && (!whole || (brief.figure && whole.lines.length > 1))) return brief.lines;
  return whole?.lines ?? cutName(short ?? name, width, rows, bold);
}
