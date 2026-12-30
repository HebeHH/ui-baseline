/**
 * Where everything in a Sankey goes. Pure: no DOM, no React, same answer on
 * the server and in the browser, so it can be tested as arithmetic.
 *
 * The data is one tree with a hub (the budget). Branches on the "in" side sit
 * left of it, branches on the "out" side right of it, each level in its own
 * column. Because it is a tree, no two flows ever cross.
 *
 * What makes it readable:
 * - Bars are to scale, everywhere. A bar too thin for a line of text still
 *   gets a line's worth of room, so every box on screen has its label.
 * - The scale is as large as that rule allows. Only when a column can't hold
 *   its boxes at a decent scale are the smallest siblings folded into one
 *   "9 smaller programmes" box, which opens like any other.
 * - Parents sit level with their children, and slack becomes space between boxes.
 */
export type SankeySide = "in" | "out";
export type SankeyMode = "fit" | "zoom";

/** One row of the tree. All of it is data, so an .astro page can pass it. */
export interface SankeyNode {
  id: string;
  label: string;
  /** Leave it out to use the sum of the children. */
  value?: number;
  /** The row with no parent is the hub. */
  parent?: string | null;
  /** Which side of the hub. Only needed on the hub's own children; the rest follow their parent. */
  side?: SankeySide;
  /** Series slot, 0 to 7. Children take their parent's. None is the quiet neutral. */
  color?: number;
  /** "Ministry": said in the panel and the hover card when the name doesn't already say it. */
  kind?: string;
  /** What its children are called, one and many: ["ministry", "ministries"]. */
  nouns?: [string, string];
  description?: string;
  /** Extra words the search box should find it by. */
  keywords?: string[];
}

export interface TreeNode extends SankeyNode {
  value: number;
  /** Its share of the hub, in the hub's units, after rounding differences are evened out. Drawn heights use this. */
  flow: number;
  side: SankeySide;
  /** 0 for the hub. */
  depth: number;
  up: TreeNode | null;
  kids: TreeNode[];
}
export interface SankeyTree { root: TreeNode; byId: Map<string, TreeNode> }

/** Published figures rarely add up to the last digit. Inside this, it's rounding; outside it, a gap worth showing. */
const ROUNDING = 0.004;
const sum = <T,>(xs: readonly T[], f: (x: T) => number) => xs.reduce((a, x) => a + f(x), 0);
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export function buildTree(nodes: readonly SankeyNode[]): SankeyTree {
  const byId = new Map<string, TreeNode>();
  for (const n of nodes) byId.set(n.id, { ...n, value: n.value ?? NaN, flow: 0, side: n.side ?? "out", depth: 0, up: null, kids: [] });
  const root = [...byId.values()].find((n) => n.parent == null) ?? [...byId.values()][0];
  if (!root) throw new Error("Sankey: it needs at least one node");
  for (const n of byId.values()) {
    if (n === root) continue;
    const up = (n.parent != null && byId.get(n.parent)) || root;
    if (up === n) continue;
    n.up = up; up.kids.push(n);
  }
  const value = (n: TreeNode): number => {
    for (const k of n.kids) value(k);
    if (Number.isNaN(n.value)) n.value = n === root ? Math.max(sum(n.kids.filter((k) => k.side === "in"), (k) => k.value), sum(n.kids.filter((k) => k.side === "out"), (k) => k.value)) : sum(n.kids, (k) => k.value);
    return n.value;
  };
  value(root);
  const settle = (n: TreeNode) => {
    const groups = n === root ? [n.kids.filter((k) => k.side === "in"), n.kids.filter((k) => k.side === "out")] : [n.kids];
    n.kids = [];
    for (const group of groups) {
      const live = group.filter((k) => k.value > 0);
      if (!live.length) continue;
      const total = sum(live, (k) => k.value);
      // the parts fall short of the whole: say so, don't stretch them to fit
      if (total < n.value * (1 - ROUNDING)) {
        const id = `rest:${n.id}${n === root ? `:${live[0]!.side}` : ""}`;
        const gap: TreeNode = { id, label: "Not broken down", value: n.value - total, flow: 0, side: live[0]!.side, depth: 0, up: n, kids: [] };
        byId.set(id, gap); live.push(gap);
      }
      const all = sum(live, (k) => k.value);
      for (const k of live) {
        k.flow = (n.flow * k.value) / all; k.depth = n.depth + 1;
        if (n !== root) { k.side = n.side; k.color ??= n.color; }
        n.kids.push(k);
        settle(k);
      }
    }
  };
  root.flow = root.value;
  settle(root);
  return { root, byId };
}

/** From the hub down to the node's parent. */
export function pathTo(tree: SankeyTree, id: string): TreeNode[] {
  const out: TreeNode[] = [];
  for (let n = tree.byId.get(id)?.up; n; n = n.up) out.unshift(n);
  return out;
}

// ---------- opening and closing ----------
export const MORE = "more:";
export const canOpen = (tree: SankeyTree, id: string) => id !== tree.root.id && (id.startsWith(MORE) || !!tree.byId.get(id)?.kids.length);

/** Closing a branch closes everything inside it, so opening it again starts tidy. */
export function closeBranch(tree: SankeyTree, open: readonly string[], id: string): string[] {
  const inside = (e: string) => {
    for (let n = tree.byId.get(e.startsWith(MORE) ? e.slice(MORE.length) : e); n; n = n.up ?? undefined) if (n.id === id) return true;
    return false;
  };
  return open.filter((e) => !inside(e));
}
export const openBranch = (open: readonly string[], ...ids: string[]) => [...new Set([...open, ...ids])];
export const toggleBranch = (tree: SankeyTree, open: readonly string[], id: string) =>
  !canOpen(tree, id) ? [...open] : open.includes(id) ? closeBranch(tree, open, id) : openBranch(open, id);

/** What has to be open for this node to be on the chart. */
export const reveal = (tree: SankeyTree, open: readonly string[], id: string) =>
  openBranch(open, ...pathTo(tree, id).filter((n) => n !== tree.root).map((n) => n.id));

/**
 * The closed boxes one level down from what shows: the shallowest closed level,
 * on both sides. Empty once every branch is open.
 */
export function nextLevel(tree: SankeyTree, open: readonly string[]): string[] {
  const is = new Set(open);
  let level = tree.root.kids;
  while (level.length) {
    const closed = level.filter((n) => n.kids.length && !is.has(n.id));
    if (closed.length) return closed.map((n) => n.id);
    level = level.flatMap((n) => n.kids);
  }
  return [];
}

/** Everything that can be open, down to this many levels from the hub. */
export const openToDepth = (tree: SankeyTree, depth: number) => [...tree.byId.values()].filter((n) => n.depth > 0 && n.depth <= depth && n.kids.length).map((n) => n.id);

// ---------- what is on the chart ----------
export interface FoldInfo { count: number; reason: "small" | "filter"; members: string[] }
/** A box as the layout sees it: a tree node, or a fold that stands for several. */
export interface Box {
  id: string;
  label: string;
  value: number;
  flow: number;
  side: SankeySide;
  /** Negative left of the hub, 0 for the hub, positive right. */
  col: number;
  color?: number;
  node: TreeNode | null;
  fold: FoldInfo | null;
  up: Box | null;
  kids: Box[];
  openable: boolean;
  opened: boolean;
  /** Bar, to scale. */
  x0: number; x1: number; y0: number; y1: number;
  /** The room it has, never less than a line of text. */
  slot0: number; slot1: number;
  /** Lines of text it is given room for: two when its name needs them and the column can spare them. */
  lines: number;
}
export interface Flow {
  id: string;
  /** The end nearer the hub, and the end further out. Money runs left to right either way. */
  near: Box; far: Box;
  value: number;
  side: SankeySide;
  color?: number;
  x0: number; x1: number;
  /** Top edges at the left and right ends, and its thickness: exactly to scale. */
  y0: number; y1: number; w: number;
}
export interface Column { col: number; x: number; width: number; title: string; total: number; count: number }

/** Sizes in px. The component reads them from the tokens; these stand in on the server, at the tokens' own values. */
export interface SankeyMetrics {
  nodeWidth: number; gap: number; line: number; colMin: number; pitch: number;
  /** Least height a box is given. A line of text, unless something bigger has to fit (a thumb, on phones). */
  slot: number;
  textLabel: number; textLead: number; textHub: number;
  /** Names in the narrow view, where the window has the room. */
  textRow: number;
}
export const METRICS: SankeyMetrics = { nodeWidth: 10, gap: 6, line: 15, slot: 15, colMin: 200, pitch: 250, textLabel: 12, textLead: 21, textHub: 26, textRow: 15 };

export interface Only { /** The rows the filter covers. */ from: string[]; /** The ones picked. Empty means no filter. */ show: string[] }
export interface LayoutInput {
  width: number;
  /** Room for the boxes; column heads are drawn above it. */
  height: number;
  open: readonly string[];
  mode?: SankeyMode;
  /** The selected node. It and the boxes above it are never folded away. */
  keep?: string | null;
  only?: Only;
  /** First column to show when not all fit; left out, the deepest ones (or the selected one's) show. */
  start?: number | null;
  titles?: { in?: string[]; hub?: string; out?: string[] };
  metrics?: SankeyMetrics;
  /** Real letter widths, once there are any. */
  measure?: Measure;
  /** How amounts are written. Zoom gives every box the lines its name and amount need at full size. */
  format?: (v: number) => string;
}
export interface SankeyLayout {
  boxes: Box[];
  flows: Flow[];
  columns: Column[];
  width: number; height: number;
  /** px per unit of value. */
  scale: number;
  /** Width of a column: of every one in zoom mode, on average in fit mode, where columns.width has each one's own. */
  step: number;
  /** Columns left out at each side because the width can't hold them. */
  moreLeft: number; moreRight: number;
  start: number;
  metrics: SankeyMetrics;
}

/** How far a closed box's fan reaches, in bar widths. */
export const FAN = 2.6;
const plural = (n: number, nouns?: [string, string]) => (nouns ? nouns[n === 1 ? 0 : 1] : n === 1 ? "item" : "items");
const foldLabel = (parent: Box, f: FoldInfo) => {
  const nouns = parent.node?.nouns, all = f.count === parent.node?.kids.length;
  return `${f.count} ${f.reason === "filter" ? "other " : all ? "" : "smaller "}${plural(f.count, nouns)}`;
};

function boxOf(n: TreeNode, up: Box | null, open: Set<string>, hub: boolean): Box {
  return {
    id: n.id, label: n.label, value: n.value, flow: n.flow, side: n.side, col: n.side === "in" ? -n.depth : n.depth, color: n.color, node: n, fold: null, up, kids: [],
    openable: !hub && n.kids.length > 0, opened: hub || (n.kids.length > 0 && open.has(n.id)), x0: 0, x1: 0, y0: 0, y1: 0, slot0: 0, slot1: 0, lines: 1,
  };
}
/** Puts some of a parent's boxes into its one fold box (made on first use, always last). */
function foldInto(parent: Box, away: Box[], reason: FoldInfo["reason"]) {
  const side = away[0]!.side;
  let fold = parent.kids.find((k) => k.fold && k.side === side);
  const rest = parent.kids.filter((k) => !away.includes(k) && k !== fold);
  if (!fold) {
    // the hub can have one on each side, so its left one needs a name of its own
    fold = { ...away[0]!, id: MORE + parent.id + (side === "in" && !parent.up ? ":in" : ""), node: null, value: 0, flow: 0, color: parent.color, kids: [], openable: true, opened: false, lines: 1, fold: { count: 0, reason, members: [] } };
  }
  const f = fold.fold!;
  for (const a of away) { f.count++; f.members.push(a.id); fold.value += a.value; fold.flow += a.flow; }
  fold.label = foldLabel(parent, f);
  const last = rest.map((k) => k.side).lastIndexOf(side) + 1;
  parent.kids = [...rest.slice(0, last), fold, ...rest.slice(last)];
}

const padFor = (n: number, height: number, m: SankeyMetrics) => (n < 2 ? 0 : Math.min(m.gap, (height * 0.12) / (n - 1)));
/** Between neighbours; cousins stand a little further apart than siblings, so families read as groups. */
const gapAfter = (col: Box[], i: number, pad: number) => (i >= col.length - 1 ? 0 : col[i]!.up === col[i + 1]!.up ? pad : pad * 1.8);
const slotOf = (b: Box, k: number, m: SankeyMetrics) => Math.max(b.flow * k, m.slot + (b.lines - 1) * m.line);
const need = (col: Box[], k: number, height: number, m: SankeyMetrics) => {
  const pad = padFor(col.length, height, m);
  return sum(col, (b) => slotOf(b, k, m)) + sum(col.map((_, i) => gapAfter(col, i, pad)), (x) => x);
};

/** Folds the smallest siblings, a pair or one at a time, until the column fits at this scale. */
function foldToFit(parents: Box[], k: number, height: number, m: SankeyMetrics, kept: Set<string>, open: Set<string>, side: SankeySide, last?: string | null) {
  // a phone held sideways has room for a handful of rows: what the reader has just opened is folded after everything else
  if (last && height < m.slot * 12) foldToFit(parents.filter((p) => p.id !== last), k, height - need(parents.find((p) => p.id === last)?.kids ?? [], k, height, m), m, kept, open, side);
  const kidsOf = () => parents.flatMap((p) => p.kids.filter((b) => b.side === side));
  const foldable = (b: Box) => !b.fold && !b.kids.length && !kept.has(b.id) && !open.has(MORE + b.up!.id);
  for (let col = kidsOf(); need(col, k, height, m) > height; col = kidsOf()) {
    let best: Box[] | null = null, bestFlow = Infinity;
    for (const p of parents) {
      const mine = p.kids.filter((b) => b.side === side);
      const small = mine.filter(foldable).sort((a, b) => a.flow - b.flow);
      const has = mine.some((b) => b.fold);
      const pick = has ? small.slice(0, 1) : small.slice(0, 2);
      if (pick.length < (has ? 1 : 2)) continue;
      const flow = pick[pick.length - 1]!.flow;
      if (flow < bestFlow) { best = pick; bestFlow = flow; }
    }
    if (!best) return;
    foldInto(best[0]!.up!, best, "small");
  }
}

/** Least total movement from where each box would like to be, keeping order, spacing and the column's ends. */
function settleColumn(col: Box[], k: number, pad: number, height: number, m: SankeyMetrics, wish: (b: Box, i: number) => [number, number]) {
  if (!col.length) return;
  const h = col.map((b) => slotOf(b, k, m)), off = [0];
  for (let i = 1; i < col.length; i++) off[i] = off[i - 1]! + h[i - 1]! / 2 + gapAfter(col, i - 1, pad) + h[i]! / 2;
  const pools: { at: number; weight: number; n: number }[] = [];
  col.forEach((b, i) => {
    const [y, w] = wish(b, i);
    pools.push({ at: y - off[i]!, weight: Math.max(1e-6, w), n: 1 });
    for (let a = pools[pools.length - 2], z = pools[pools.length - 1]!; a && a.at > z.at; a = pools[pools.length - 2], z = pools[pools.length - 1]!) {
      pools.pop();
      a.at = (a.at * a.weight + z.at * z.weight) / (a.weight + z.weight); a.weight += z.weight; a.n += z.n;
    }
  });
  const lo = h[0]! / 2, hi = Math.max(lo, height - h[h.length - 1]! / 2 - off[off.length - 1]!);
  let i = 0;
  for (const p of pools) for (let j = 0; j < p.n; j++, i++) {
    const c = clamp(p.at, lo, hi) + off[i]!, b = col[i]!, bar = b.flow * k;
    b.y0 = c - bar / 2; b.y1 = c + bar / 2; b.slot0 = c - h[i]! / 2; b.slot1 = c + h[i]! / 2;
  }
}
const mid = (b: Box) => (b.y0 + b.y1) / 2;
/** Middle of the stretch of its parent's edge that a box's flow leaves from. */
function port(b: Box, k: number) {
  const p = b.up!;
  let y = p.y0;
  for (const s of p.kids) { if (s.side !== b.side) continue; if (s === b) break; y += s.flow * k; }
  return y + (b.flow * k) / 2;
}

/** What a column loses to its bar and the space round the label. */
const barRoom = (m: SankeyMetrics) => m.nodeWidth * 2.2 + 2;
/**
 * How wide each column is when all of them share a fixed width. A column of few big boxes (the hub, the sectors) needs
 * room for a large figure and no more; one of many thin rows needs its names. So each asks for what nearly all of its
 * labels take on one line, none gets less than a figure needs, and what is over or short is shared out.
 */
function columnWidths(shown: Box[][], width: number, scale: number, m: SankeyMetrics, measure: Measure): number[] {
  const least = Math.min(width / shown.length, m.textHub * 4.4 + barRoom(m)), figure = m.textLabel * 4.6;
  const wants = shown.map((col) => {
    const each = col.map((b) => {
      const name = measure(b.label, m.textLabel, "name");
      // a tall box has lines to spare: its name can take two of them, with the figure on its own
      return b.flow * scale >= m.slot * 3 ? Math.max(name * 0.56, m.textLead * 4) : name + figure;
    }).sort((a, b) => a - b);
    return clamp((each[Math.floor((each.length - 1) * 0.92)] ?? 0) + barRoom(m), least, Math.max(least, width * 0.4));
  });
  const spare = width - sum(wants, (w) => w), over = sum(wants, (w) => w - least);
  return wants.map((w) => (spare >= 0 ? w + spare / wants.length : least + (w - least) * ((width - least * wants.length) / over)));
}

export function layoutSankey(tree: SankeyTree, input: LayoutInput): SankeyLayout {
  const m = input.metrics ?? METRICS, mode = input.mode ?? "fit", open = new Set(input.open);
  const kept = new Set<string>();
  for (let n = input.keep ? tree.byId.get(input.keep) : undefined; n; n = n.up ?? undefined) kept.add(n.id);
  const show = new Set(input.only?.show), from = new Set(show.size ? input.only!.from : []);

  // which boxes there are
  const hub = boxOf(tree.root, null, open, true);
  const grow = (b: Box) => {
    if (!b.opened || !b.node) return;
    b.kids = b.node.kids.map((n) => boxOf(n, b, open, false));
    if (from.size && !open.has(MORE + b.id)) {
      const out = b.kids.filter((c) => from.has(c.id) && !show.has(c.id) && !kept.has(c.id));
      if (out.length) foldInto(b, out, "filter");
    }
    b.kids.forEach(grow);
  };
  grow(hub);
  const levels = (side: SankeySide) => {
    const out: Box[][] = [];
    for (let col = hub.kids.filter((b) => b.side === side); col.length; col = col.flatMap((b) => b.kids)) out.push(col);
    return out;
  };
  const colsNow = () => { const map = new Map<number, Box[]>([[0, [hub]]]); for (const side of ["in", "out"] as const) levels(side).forEach((c, i) => map.set(side === "in" ? -(i + 1) : i + 1, c)); return map; };

  // which columns the width can hold
  let cols = colsNow();
  const present = [...cols.keys()].sort((a, b) => a - b);
  const room = mode === "zoom" ? present.length : Math.max(2, Math.floor(input.width / (m.colMin * 0.9)));
  let first = 0;
  if (present.length > room) {
    const last = present.length - room;
    first = last;
    if (input.start != null) first = clamp(present.findIndex((c) => c >= input.start!), 0, last);
    else {
      const sel = input.keep ? tree.byId.get(input.keep) : undefined;
      const at = sel ? present.indexOf(sel.side === "in" ? -sel.depth : sel.depth) : -1;
      if (at >= 0) first = Math.min(first, sel!.side === "in" && open.has(sel!.id) ? Math.max(0, at - 1) : at);
    }
  }
  const shown = present.slice(first, first + room);

  const measure = input.measure ?? estimate;
  // a closed box on the left edge needs room there for its fan
  const indentNow = () => (cols.get(shown[0]!)!.some((b) => b.side === "in" && !b.fold && b.openable && !b.opened) ? m.nodeWidth * FAN : 0);
  // zoom has a canvas as wide as it likes, so its columns are even. When not all fit, a whole number of them does: no name starts
  // in view and ends out of it until the reader moves the chart. Fit gives the width to the columns with the long names
  const per = Math.max(2, Math.floor(input.width / m.colMin)), beyond = mode === "zoom" && shown.length > per;
  const across = () => (beyond ? shown.map(() => (input.width - indentNow()) / per) : mode === "zoom" ? shown.map(() => input.width / shown.length) : columnWidths(shown.map((c) => cols.get(c)!), input.width, top * 0.5, m, measure));
  /** The names that need a second line in a column this wide. A bar two lines tall has the room already. */
  const long = (c: number, width: number, k: number) => (c === 0 ? [] : cols.get(c)!.filter((b) => !b.fold && b.flow * k < m.slot + m.line && measure(b.label, m.textLabel, "name") > width - barRoom(m)));

  /** Lines a box needs in zoom for its whole name and its amount, as placeLabels breaks them. */
  const lines = (b: Box, room: number) => {
    const name = (t: string) => measure(t, m.textLabel, "name"), figure = m.textLabel * 0.45 + (input.format ? measure(input.format(b.value), m.textLabel, "value") : m.textLabel * 4.2);
    for (let n = 1; n <= MOST; n++) { const rows = whole(b.label, room, n, name); if (rows) return name(rows.at(-1)!) + figure <= room ? rows.length : Math.min(MOST, rows.length + 1); }
    return MOST;
  };

  // the scale: as large as the fullest column allows, folding small boxes before it gets poor
  let height = input.height;
  const top = (height * 0.88) / hub.flow, decent = top * 0.3;
  if (mode === "fit") {
    // whole names before more rows: a name that wraps is counted at two lines when deciding how many rows fit
    const widths = across();
    shown.forEach((c, i) => { for (const b of long(c, widths[i]!, decent)) b.lines = 2; });
    for (const c of shown) {
      if (!c) continue;
      const side = c < 0 ? "in" : "out";
      cols = colsNow();
      foldToFit(cols.get(c < 0 ? c + 1 : c - 1) ?? [hub], decent, height, m, kept, open, side, input.keep);
    }
    cols = colsNow();
  } else {
    const widths = across();
    shown.forEach((c, i) => { if (c) for (const b of cols.get(c)!) b.lines = lines(b, widths[i]! - barRoom(m)); });
    // zoom folds nothing: the canvas is as tall as the fullest column needs at a comfortable scale
    for (let i = 0; i < 12; i++) for (const c of shown) height = Math.max(height, need(cols.get(c)!, top * 0.8, height, m));
  }
  // a name wider than its column gets a second line, unless that would shrink the bars much
  const widths = across();
  if (mode === "fit") {
    for (const c of shown) for (const b of cols.get(c)!) b.lines = 1;
    const most = (col: Box[]) => { let lo = 0, hi = top; for (let i = 0; i < 24; i++) { const at = (lo + hi) / 2; if (need(col, at, height, m) <= height) lo = at; else hi = at; } return lo; };
    const best = Math.min(...shown.map((c) => most(cols.get(c)!)));
    shown.forEach((c, i) => {
      const wrapped = long(c, widths[i]!, best);
      for (const b of wrapped) b.lines = 2;
      if (wrapped.length && most(cols.get(c)!) < best * 0.6) for (const b of wrapped) b.lines = 1;
    });
  }
  const fits = (k: number) => shown.every((c) => need(cols.get(c)!, k, height, m) <= height + 1e-6);
  let scale = height > input.height ? top * 0.8 : top;
  if (!fits(scale)) {
    if (!fits(scale * 0.12)) {
      // someone opened a fold that has no room: let the chart run taller than its box and scroll
      scale = decent * 0.8;
      for (let i = 0; i < 12; i++) for (const c of shown) height = Math.max(height, need(cols.get(c)!, scale, height, m));
    } else {
      let lo = scale * 0.12, hi = scale;
      for (let i = 0; i < 40; i++) { const at = (lo + hi) / 2; if (fits(at)) lo = at; else hi = at; }
      scale = lo;
    }
  }

  // where they go: the fullest column first, then its parents level with it, then its children
  const spread = (col: Box[]) => {
    const pad = padFor(col.length, height, m), slack = Math.max(0, height - need(col, scale, height, m));
    const extra = col.length > 1 ? Math.min(m.line * 2.4, slack / (col.length - 1)) : 0;
    let y = (slack - extra * (col.length - 1)) / 2;
    const at = new Map<Box, number>();
    col.forEach((b, i) => { const h = slotOf(b, scale, m); at.set(b, y + h / 2); y += h + gapAfter(col, i, pad) + extra; });
    return { pad, at };
  };
  for (const side of ["in", "out"] as const) {
    const mine = shown.filter((c) => (side === "in" ? c < 0 : c > 0)).map((c) => cols.get(c)!);
    if (side === "in") mine.reverse(); // nearest the hub first
    if (!mine.length) continue;
    let full = 0;
    mine.forEach((c, i) => { if (need(c, scale, height, m) > need(mine[full]!, scale, height, m)) full = i; });
    const start = spread(mine[full]!);
    settleColumn(mine[full]!, scale, start.pad, height, m, (b) => [start.at.get(b)!, 1]);
    for (let i = full - 1; i >= 0; i--) {
      const { pad, at } = spread(mine[i]!);
      settleColumn(mine[i]!, scale, pad, height, m, (b) => (b.kids.length ? [sum(b.kids, (c) => mid(c) * c.flow) / sum(b.kids, (c) => c.flow), b.flow] : [at.get(b)!, b.flow * 0.05]));
    }
    for (let i = full + 1; i < mine.length; i++) {
      const pad = padFor(mine[i]!.length, height, m);
      settleColumn(mine[i]!, scale, pad, height, m, (b) => [port(b, scale), b.flow]);
    }
  }
  const beside = hub.kids.filter((b) => shown.includes(b.col));
  settleColumn([hub], scale, 0, height, m, () => [beside.length ? sum(beside, (b) => mid(b) * b.flow) / sum(beside, (b) => b.flow) : height / 2, 1]);

  // across: labels inside their column, its bar on the column's left edge
  const indent = indentNow(), width = beyond ? sum(widths, (w) => w) + indent : input.width;
  const step = (width - indent) / shown.length, squeeze = (width - indent) / sum(widths, (w) => w);
  let left = indent;
  const boxes: Box[] = [], columns: Column[] = [];
  shown.forEach((c, i) => {
    const col = cols.get(c)!, mine = widths[i]! * squeeze;
    for (const b of col) { b.x0 = left + 1; b.x1 = b.x0 + m.nodeWidth; boxes.push(b); }
    const title = c === 0 ? input.titles?.hub ?? tree.root.label : (c < 0 ? input.titles?.in?.[-c - 1] : input.titles?.out?.[c - 1]) ?? "";
    columns.push({ col: c, x: left, width: mine, title, total: sum(col, (b) => b.value), count: sum(col, (b) => b.fold?.count ?? 1) });
    left += mine;
  });

  const on = new Set(boxes), flows: Flow[] = [];
  for (const p of boxes) {
    const at = { in: p.y0, out: p.y0 };
    for (const b of p.kids) {
      const w = b.flow * scale, y = at[b.side];
      at[b.side] += w;
      if (!on.has(b)) continue;
      flows.push({ id: b.id, near: p, far: b, value: b.value, side: b.side, color: b.color, w, ...(b.side === "out" ? { x0: p.x1, x1: b.x0, y0: y, y1: b.y0 } : { x0: b.x1, x1: p.x0, y0: b.y0, y1: y }) });
    }
  }
  return { boxes, flows, columns, width, height, scale, step, moreLeft: first, moreRight: present.length - first - shown.length, start: shown[0]!, metrics: m };
}

/**
 * One parent and its children, for a narrow screen. The parent is the first box; heights are as tall as the children
 * need, and at least `least`: the room left in the window. A few boxes are not blown up to fill it.
 */
export function layoutBranch(tree: SankeyTree, id: string, side: SankeySide, width: number, metrics: SankeyMetrics = METRICS, least = 0): SankeyLayout {
  const node = tree.byId.get(id) ?? tree.root, m = metrics;
  const parent = { ...boxOf(node, null, new Set(), true), col: 0 };
  parent.kids = node.kids.filter((n) => node !== tree.root || n.side === side).map((n) => ({ ...boxOf(n, parent, new Set(), false), side: "out" as const, col: 1 }));
  const col = parent.kids;
  let scale = (width * 0.9) / Math.max(node.flow, 1e-9);
  const tallEnough = 1e6, at60 = need(col, scale * 0.6, tallEnough, m), own = Math.max(width * 0.9, at60); // full gaps: the page scrolls, so nothing is squeezed
  const height = Math.max(own, Math.min(least, col.length * m.slot * 3));
  scale = Math.max(scale, height / Math.max(node.flow, 1e-9));
  while (need(col, scale, tallEnough, m) > height && scale > 1e-9) scale *= 0.99;
  let y = 0;
  const pad = m.gap;
  settleColumn(col, scale, pad, height, m, (b, i) => { const at = y + slotOf(b, scale, m) / 2; y += slotOf(b, scale, m) + gapAfter(col, i, pad); return [at, 1]; });
  const tall = col.length ? col[col.length - 1]!.slot1 : height;
  // beside a long list the trunk stays near the top, where the reader starts
  settleColumn([parent], scale, 0, tall, m, () => [Math.min(tall / 2, (node.flow * scale) / 2 + m.slot), 1]);
  const gutter = Math.min(width * 0.22, m.colMin / 2);
  parent.x0 = 1; parent.x1 = 1 + m.nodeWidth;
  const flows: Flow[] = [];
  let at = parent.y0;
  for (const b of col) {
    b.x0 = gutter; b.x1 = gutter + m.nodeWidth;
    const w = b.flow * scale;
    flows.push({ id: b.id, near: parent, far: b, value: b.value, side: "out", color: b.color, x0: parent.x1, x1: b.x0, y0: at, y1: b.y0, w });
    at += w;
  }
  return { boxes: [parent, ...col], flows, columns: [], width, height: tall, scale, step: width - gutter, moreLeft: 0, moreRight: 0, start: 0, metrics: m };
}

/** The filled shape of a flow: straight ends, same thickness all the way across. */
export function flowPath(f: Pick<Flow, "x0" | "x1" | "y0" | "y1" | "w">, least = 1): string {
  const w = Math.max(least, f.w), d = (w - f.w) / 2, r = (v: number) => Math.round(v * 100) / 100;
  const a = r(f.y0 - d), b = r(f.y1 - d), c = r(f.y1 - d + w), e = r(f.y0 - d + w), x0 = r(f.x0), x1 = r(f.x1), xm = r((f.x0 + f.x1) / 2);
  return `M${x0},${a}C${xm},${a} ${xm},${b} ${x1},${b}L${x1},${c}C${xm},${c} ${xm},${e} ${x0},${e}Z`;
}

/** The short fan of flows that shows a closed box has more inside, split the way its children are. */
export function fanPaths(b: Box, length: number, line: number): string[] {
  const parts = (b.node?.kids.map((k) => k.flow) ?? [1, 1, 1]).sort((x, y) => y - x);
  const vals = parts.length > 6 ? [...parts.slice(0, 5), sum(parts.slice(5), (v) => v)] : parts;
  const total = sum(vals, (v) => v) || 1, h = b.y1 - b.y0, left = b.side === "in";
  const x0 = left ? b.x0 - length : b.x1, x1 = left ? b.x0 : b.x1 + length;
  const span = Math.max(h * 1.12, line * 0.8), gap = Math.min(line * 0.14, (span * 0.3) / vals.length), usable = span - gap * (vals.length - 1);
  let near = b.y0, far = mid(b) - span / 2;
  return vals.map((v) => {
    const wn = (h * v) / total, wf = (usable * v) / total, xm = (x0 + x1) / 2;
    const [a, aw, z, zw] = left ? [far, wf, near, wn] : [near, wn, far, wf];
    near += wn; far += wf + gap;
    return `M${x0},${a}C${xm},${a} ${xm},${z} ${x1},${z}L${x1},${z + zw}C${xm},${z + zw} ${xm},${a + aw} ${x0},${a + aw}Z`;
  });
}

/** The boxes and flows on a node's own path: up to the hub, and everything open beneath it. */
export function trace(layout: SankeyLayout, id: string | null | undefined): Set<string> {
  const on = new Set<string>(), b = id ? layout.boxes.find((x) => x.id === id) : undefined;
  if (!b) return on;
  for (let n: Box | null = b; n; n = n.up) on.add(n.id);
  const down = (n: Box) => { on.add(n.id); n.kids.forEach(down); };
  down(b);
  return on;
}

// ---------- labels ----------
export type Measure = (text: string, size: number, role: LabelRole) => number;
export type LabelRole = "name" | "value" | "lead" | "hub";
export interface LabelPart { text: string; role: LabelRole }
/** Most lines a label takes. */
const MOST = 3;
export interface LabelLine { y: number; parts: LabelPart[] }
export interface Label { id: string; box: Box; x: number; room: number; top: number; bottom: number; lines: LabelLine[] }

/** Width of a run of text by its letters, a little generous, for when there is nothing to measure with. */
export const estimate: Measure = (text, size) => {
  let em = 0;
  for (const ch of text) em += /[iljtfrI.,:;'’|()[\]!/ -]/.test(ch) ? 0.34 : /[mwMW@%–]/.test(ch) ? 0.88 : /[A-Z0-9$€£&]/.test(ch) ? 0.64 : 0.56;
  return em * size;
};
/** The longest start of the text that fits, with an ellipsis; "" when not even three letters do. */
export function cut(text: string, room: number, width: (t: string) => number): string {
  if (width(text) <= room) return text;
  let lo = 0, hi = text.length;
  while (lo < hi) { const at = (lo + hi + 1) >> 1; if (width(`${text.slice(0, at).trimEnd()}…`) <= room) lo = at; else hi = at - 1; }
  return lo > 2 ? `${text.slice(0, lo).trimEnd()}…` : "";
}
function wrap(text: string, room: number, lines: number, width: (t: string) => number): string[] {
  const words = text.split(" "), out: string[] = [];
  let line = "";
  while (words.length) {
    const next = line ? `${line} ${words[0]}` : words[0]!;
    if (!line || width(next) <= room) { line = next; words.shift(); if (words.length) continue; }
    if (out.length === lines - 1) { out.push(cut([line, ...words].join(" "), room, width)); return out.filter(Boolean); }
    out.push(cut(line, room, width)); line = "";
  }
  return out.filter(Boolean);
}

export interface LabelInput {
  format: (v: number) => string;
  measure?: Measure;
  /** Where the layout is on screen: zoom, zoom across where that differs, and how far it is moved. */
  view?: { s: number; sx?: number; tx: number; ty: number };
  /** What can be seen, in screen px. */
  width: number; height: number;
  /** Set the biggest boxes' figures large, and let a name push its figure out. A plain list of rows wants neither. */
  leads?: boolean;
  /** A canvas that moves: a column that is partly past the right edge keeps its labels as they are and the edge cuts them off, as on a map. */
  canvas?: boolean;
}
/** The text broken into at most `lines` lines, or null when that means cutting it. */
function whole(text: string, room: number, lines: number, width: (t: string) => number): string[] | null {
  const out: string[] = [];
  for (const word of text.split(" ")) {
    const last = out.at(-1);
    if (last !== undefined && width(`${last} ${word}`) <= room) out[out.length - 1] = `${last} ${word}`;
    else if (width(word) > room || out.push(word) > lines) return null;
  }
  return out;
}
/** Room the last column's labels want beside it, in px. The other columns have the next column to stop at; this one has the edge of the chart. */
export function tailRoom(layout: SankeyLayout, { format, measure = estimate, width }: Pick<LabelInput, "format" | "measure" | "width">): number {
  const m = layout.metrics, last = layout.columns.at(-1)?.col;
  const want = Math.max(0, ...layout.boxes.filter((b) => b.col === last).map((b) => measure(b.label, m.textLabel, "name") + m.textLabel * 0.45 + measure(format(b.value), m.textLabel, "value")));
  return Math.ceil(m.nodeWidth * 1.6 + Math.min(Math.max(want, m.line * 6), width * 0.3) + 2);
}
/** Text for the boxes in view, at a constant size whatever the zoom. Biggest first; none ever covers another. */
export function placeLabels(layout: SankeyLayout, { format, measure = estimate, view = { s: 1, tx: 0, ty: 0 }, width, height, leads = true, canvas = false }: LabelInput): Label[] {
  const m = layout.metrics, taken = new Map<number, [number, number][]>(), out: Label[] = [];
  const inset = m.nodeWidth * 0.6, first = layout.columns[0]?.col, last = layout.columns.at(-1)?.col, sx = view.sx ?? view.s;
  const up = (b: Box) => b.slot0 * view.s + view.ty, down = (b: Box) => b.slot1 * view.s + view.ty;
  // the blank space around a box is its label's too: up to halfway to the next box, or to the end of the column
  const own = new Map<Box, [number, number]>();
  for (const col of new Set(layout.boxes.map((b) => b.col))) {
    const mine = layout.boxes.filter((b) => b.col === col).sort((a, b) => a.slot0 - b.slot0);
    mine.forEach((b, i) => own.set(b, [i ? (down(mine[i - 1]!) + up(b)) / 2 : 0, i < mine.length - 1 ? (down(b) + up(mine[i + 1]!)) / 2 : height]));
  }
  const wide = new Map(layout.columns.map((c) => [c.col, c.width]));
  const order = [...layout.boxes].sort((a, b) => Number(!!a.fold) - Number(!!b.fold) || b.flow - a.flow);
  for (const b of order) {
    const y0 = Math.max(0, up(b)), y1 = Math.min(height, down(b));
    const x = b.x1 * sx + view.tx + inset, edge = width - x - 1;
    const mine = (wide.get(b.col) ?? layout.step) * sx - (b.x1 - b.x0) * sx - inset * 2;
    const room = canvas ? (b.col === last ? Math.max(mine, edge) : mine) : b.col === last ? edge : Math.min(mine, edge);
    if (canvas && edge < m.line * 2) continue;
    if (y1 - y0 < Math.min(m.line * 0.4, (down(b) - up(b)) * 0.6) || x < 0 || room < m.line * 2) continue;
    const [o0, o1] = own.get(b)!, lo = Math.max(0, Math.min(o0, y0)), hi = Math.min(height, Math.max(o1, y1));
    const tall = Math.max(m.line, y1 - y0), space = Math.max(tall, hi - lo), text = format(b.value);
    const w = (role: LabelRole) => (t: string) => measure(t, role === "hub" ? m.textHub : role === "lead" ? m.textLead : m.textLabel, role);
    const name = w("name"), figure = m.textLabel * 0.45 + w("value")(text);
    const lead: LabelRole | null = !leads ? null : b.col === 0 && tall > m.textHub * 1.2 + m.line ? "hub" : (Math.abs(b.col) === 1 || b.col === first) && !b.fold && tall >= m.textLead * 1.15 + m.line ? "lead" : null;
    const line = (t: string, value?: boolean) => ({ h: m.line, parts: [...(t ? [{ text: t, role: "name" as const }] : []), ...(value ? [{ text, role: "value" as const }] : [])] });
    let rows: { h: number; parts: LabelPart[] }[] = [];
    if (lead && w(lead)(text) <= room) {
      const h = (lead === "hub" ? m.textHub : m.textLead) * 1.12;
      rows = [{ h, parts: [{ text, role: lead }] }, ...wrap(b.label, room, clamp(Math.floor((space - h) / m.line), 1, 2), name).map((t) => line(t))];
    } else {
      // the name on as few lines as hold it, with its figure at the end or on a line of its own
      const most = clamp(Math.floor((space + 0.5) / m.line), 1, MOST);
      for (let n = 1; n <= most && !rows.length; n++) {
        const names = whole(b.label, room, n, name);
        if (!names) continue;
        if (name(names.at(-1)!) + figure <= room) rows = names.map((t, i) => line(t, i === names.length - 1));
        else if (names.length < most && figure <= room) rows = [...names.map((t) => line(t)), line("", true)];
      }
      // no room for both: the figure goes before the name is cut. In a list of rows the figure is the point, so there it stays
      if (!rows.length && leads) rows = (whole(b.label, room, most, name) ?? wrap(b.label, room, most, name)).map((t) => line(t));
      if (!rows.length) {
        const names = most > 1 ? wrap(b.label, room, most - 1, name) : [cut(b.label, room - figure, name)];
        rows = most > 1 ? [...names.map((t) => line(t)), line("", true)] : [line(names[0]!, true)];
      }
    }
    rows = rows.filter((r) => r.parts.every((p) => p.text));
    if (!rows.length) continue;
    const h = sum(rows, (r) => r.h), mid = (y0 + y1) / 2, c = hi - lo < h ? clamp(mid, h / 2, height - h / 2) : clamp(mid, lo + h / 2, hi - h / 2), t0 = c - h / 2, t1 = c + h / 2;
    const list = taken.get(b.col) ?? [];
    if (t0 < -0.5 || list.some(([a, z]) => t0 < z - 0.5 && t1 > a + 0.5)) continue;
    taken.set(b.col, [...list, [t0, t1]]);
    let y = t0;
    out.push({ id: b.id, box: b, x, room, top: t0, bottom: t1, lines: rows.map((r) => { const line = { y: y + r.h / 2, parts: r.parts }; y += r.h; return line; }) });
  }
  return out;
}

/** The kind of thing it is, unless its name says so already ("Development spending" over "Development expenditure"). */
export function kindLine(kind: string | undefined, label: string): string {
  if (!kind) return "";
  const words = (s: string) => (s.toLowerCase().match(/[a-z]+/g) ?? []).map((w) => w.replace(/(ies|y|s)$/, "").replace(/e$/, ""));
  const inName = new Set(words(label)), quiet = new Set(["and", "the", "for", "with", "spending", "total", "type"].map((w) => words(w)[0]));
  return words(kind).some((w) => w.length > 3 && !quiet.has(w) && inName.has(w)) ? "" : kind;
}
