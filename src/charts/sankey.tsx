import "ui-baseline/css/chart.css";
import "ui-baseline/css/nav.css";
import "ui-baseline/css/text.css";
import "ui-baseline/css/sankey.css";
import { memo, useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties, KeyboardEvent, MouseEvent, PointerEvent, RefObject } from "react";
import { fill, onThemeChange } from "../lib/chart-theme.js";
import { cx } from "../lib/cx.js";
import { formatter, share, type FormatSpec } from "../lib/format.js";
import { useValue, type Persist } from "../state/index.js";
import { Meter } from "../ui/bars.js";
import { IconButton } from "../ui/button.js";
import { Icon } from "../ui/icon.js";
import { ToggleGroup } from "../ui/toggle.js";
import {
  FAN, METRICS, MORE, buildTree, canOpen, estimate, fanPaths, flowPath, layoutBranch, layoutSankey, openBranch, pathTo, placeLabels, reveal, tailRoom, toggleBranch, trace,
  type Box, type Label, type Measure, type Only, type SankeyLayout, type SankeyMetrics, type SankeyMode, type SankeyNode, type SankeySide, type SankeyTree, type TreeNode,
} from "./sankey-layout.js";
import { Datatip, useTapAway, type TipContent } from "./datatip.js";
import { useMoving } from "./use-size.js";

export type { Only, SankeyMode, SankeyNode, SankeySide } from "./sankey-layout.js";
export { nextLevel, openToDepth } from "./sankey-layout.js";

export interface SankeyProps {
  /** What the chart shows, read aloud: "Singapore Budget 2026, from revenue to programmes". */
  label: string;
  /** One tree. The row with no parent is the hub; its children say which side they are on. */
  nodes: SankeyNode[];
  format?: FormatSpec;
  /** Column heads: `in` counts outward to the left of the hub, `out` to the right. */
  titles?: { in?: string[]; hub?: string; out?: string[] };
  /** The two directions in words, for the narrow view. */
  sides?: { in: string; out: string };
  /** Boxes whose branch is open. */
  open?: string[]; defaultOpen?: string[]; onOpenChange?: (open: string[]) => void; bindOpen?: string;
  selected?: string | null; defaultSelected?: string | null; onSelectedChange?: (id: string | null) => void; bindSelected?: string;
  /** fit: everything inside the box. zoom: every box at full size on a canvas you move around. */
  mode?: SankeyMode; defaultMode?: SankeyMode; onModeChange?: (mode: SankeyMode) => void; bindMode?: string;
  /** With the bind props: also remember them. */
  persist?: Persist;
  /** A filter: of the rows in `from`, show these and gather the others up. */
  only?: Only;
  /** A tap also opens the card a mouse gets by hovering. Default true; false where a panel beside the chart already says it all. */
  tapTip?: boolean;
  /** "chart" draws the columns, "steps" one parent and its children at a time. Left out, its own width decides: steps up to 640px. */
  view?: "chart" | "steps";
  /** "fill" takes its parent's height, "screen" the window's, a number is px. */
  height?: "fill" | "screen" | number;
  /** Fixes the width instead of measuring it, for a picture that never changes size. */
  width?: number;
  className?: string;
}

const NONE: string[] = [], EMPTY: ReadonlySet<string> = new Set();
const STATIC = { w: 1200, h: 600 }, NARROW = 640, ZOOM_MAX = 8;
/** How far from a box a finger may land and still mean it, in px: a bar 10 wide and 15 high takes 42 by 47, less where another is nearer. */
const REACH = 16;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
/** Zoom, zoom across, and how far it is moved. Across never goes smaller than what fits the width, so zooming out can't squeeze the names while the sides stay empty. */
type View = { s: number; sx: number; tx: number; ty: number };
const REST: View = { s: 1, sx: 1, tx: 0, ty: 0 };
type Size = { w: number; h: number };
/** One parent at a time. The same line as the container query in sankey.css, which decides before there is a measurement. */
export const isNarrow = (size: Size) => size.w <= NARROW;

/** A flow diagram of one budget: money in on the left, through the hub, out to the right, each box opening into its parts. */
export function Sankey(props: SankeyProps) {
  const { label, nodes, format, titles, sides = { in: "Where it comes from", out: "Where it goes" }, only, tapTip = true, view, height = "fill", width, persist, className } = props;
  const [open, setOpen] = useValue<string[]>({ value: props.open, defaultValue: props.defaultOpen, onValueChange: props.onOpenChange, bind: props.bindOpen, persist }, NONE);
  const [selected, setSelected] = useValue<string | null>({ value: props.selected, defaultValue: props.defaultSelected, onValueChange: props.onSelectedChange, bind: props.bindSelected, persist }, null);
  const [mode] = useValue<SankeyMode>({ value: props.mode, defaultValue: props.defaultMode, onValueChange: props.onModeChange, bind: props.bindMode, persist }, "fit");
  const tree = useMemo(() => buildTree(nodes), [nodes]);
  const money = useMemo(() => formatter(format ?? { kind: "number", digits: 1 }), [format]);

  const host = useRef<HTMLDivElement>(null), area = useRef<HTMLDivElement>(null);
  const measured = useBox(host, width);
  const { metrics, measure } = useType(host);
  // before the first measurement both views are in the page and CSS shows the one that fits
  const narrow = measured ? (view ? view === "steps" : isNarrow(measured)) : null;
  // kept here, not in the two views: a fold that opens or a tablet that turns swaps one for the other
  const zoom = useState<View | null>(null), column = useState<number | null>(null);
  // picked anywhere, also in the find box or the panel: its column shows, wherever the reader had moved to
  const [was, setWas] = useState(selected);
  if (was !== selected) { setWas(selected); if (selected) column[1](null); }
  const [side, setSide] = useState<SankeySide>(() => (tree.root.kids.some((k) => k.side === "out") ? "out" : "in"));
  /** One step in the narrow view. The branches on the way open too, so the wide view would show the same box. */
  const go = (id: string) => {
    const node = tree.byId.get(id), top = !node || node === tree.root;
    if (!top) { setSide(node.side); const shown = reveal(tree, open, id); setOpen(canOpen(tree, id) ? openBranch(shown, id) : shown); }
    setSelected(top ? null : id);
  };

  const act = useCallback((id: string) => {
    if (id === selected) setOpen(toggleBranch(tree, open, id));
    else { if (canOpen(tree, id)) setOpen(openBranch(open, id)); setSelected(id); }
  }, [tree, open, selected, setOpen, setSelected]);

  const shared = { tree, money, label, selected, open, metrics, measure };
  return (
    <div ref={host} className={cx("ub-sankey-host", className)} data-mode={mode} data-height={typeof height === "string" ? height : undefined} data-static={measured ? undefined : ""}
      style={{ width: width ? `${width}px` : undefined, "--sankey-height": typeof height === "number" ? `${height}px` : undefined } as CSSProperties}>
      {narrow !== true && <Wide {...shared} titles={titles} only={only} mode={mode} area={area} fixed={width != null ? { w: width, h: typeof height === "number" ? height - METRICS.line * 3.2 : STATIC.h } : undefined}
        act={act} setOpen={setOpen} setSelected={setSelected} zoomState={zoom} columnState={column} tapTip={tapTip} />}
      {narrow !== false && <Steps {...shared} sides={sides} side={side} setSide={setSide} width={measured?.w ?? 360} go={go} />}
    </div>
  );
}

interface Shared { tree: SankeyTree; money: (v: number) => string; label: string; selected: string | null; open: string[]; metrics: SankeyMetrics; measure: Measure }

// ---------- the chart ----------
interface WideProps extends Shared {
  titles: SankeyProps["titles"]; only?: Only; mode: SankeyMode; area: RefObject<HTMLDivElement | null>; fixed?: Size;
  act: (id: string) => void; setOpen: (open: string[]) => void; setSelected: (id: string | null) => void;
  /** The zoom, and the first column shown when not all fit. */
  zoomState: State<View | null>; columnState: State<number | null>; tapTip: boolean;
}
type State<T> = [T, (value: T) => void];
/** `at` is where the mouse is. Without it (a tap, or focus from the keyboard) the card stands by the box, wherever that has moved to. */
interface Hover { id: string; flow: boolean; at?: { x: number; y: number }; touch?: boolean }

function Wide({ tree, money, label, selected, open, metrics, measure, titles, only, mode, area, fixed, act, setOpen, setSelected, zoomState, columnState, tapTip }: WideProps) {
  const uid = useId().replace(/\W/g, "");
  const svg = useRef<SVGSVGElement>(null), scroll = useRef<HTMLDivElement>(null);
  const known = useBox(area) ?? fixed, box = known ?? STATIC;
  const [start, setStart] = columnState;
  const [hover, setHover] = useState<Hover | null>(null);
  const [rover, setRover] = useState<string | null>(null);
  const wanted = useRef<string | null>(null); // the box to focus once it has been drawn
  const tapped = useRef(false); // the click on its way is a finger's
  const anchor = useRef<string | null>(null); // the box to hold still while the chart changes around it

  const layout = useMemo(() => layoutSankey(tree, { width: box.w, height: box.h, open, mode, keep: selected, only, start, titles, metrics, measure }), [tree, box.w, box.h, open, mode, selected, only, start, titles, metrics, measure]);
  const zoomed = mode === "zoom", moving = useMoving([open, start, only]) && !zoomed;
  const tail = useMemo(() => tailRoom(layout, { format: money, measure, width: box.w }), [layout, money, measure, box.w]);
  const zoom = useZoom(svg, layout, box, tail, zoomed, !!known, anchor, selected, zoomState);
  const view = zoom.view;
  const labels = useMemo(() => placeLabels(layout, { format: money, measure, view, width: box.w, height: zoomed ? box.h : layout.height }), [layout, money, measure, view, box.w, box.h, zoomed]);

  const at = hover && layout.boxes.some((b) => b.id === hover.id) ? hover : null;
  const on = useMemo(() => {
    if (at?.flow) { const f = layout.flows.find((x) => x.id === at.id); return new Set(f ? [f.near.id, f.far.id] : []); }
    return trace(layout, at?.id ?? selected);
  }, [layout, at?.id, at?.flow, selected]);
  // what the filter leaves out steps back; the way to what it shows, and the other side of the hub, don't
  const dim = useMemo(() => {
    const shown = only?.show.filter((id) => tree.byId.has(id)) ?? [];
    if (!shown.length) return EMPTY;
    const keep = new Set(shown.flatMap((id) => [...pathTo(tree, id).map((n) => n.id), ...trace(layout, id)])), sides = new Set(shown.map((id) => tree.byId.get(id)!.side));
    return new Set(layout.boxes.filter((b) => b.col !== 0 && sides.has(b.side) && !keep.has(b.id)).map((b) => b.id));
  }, [tree, layout, only]);
  const find = (id: string | undefined) => layout.boxes.find((b) => b.id === id);
  const tabbable = find(rover ?? undefined)?.id ?? find(selected ?? undefined)?.id ?? tree.root.id;
  const tabId = find(tabbable)?.id ?? layout.boxes[0]?.id;

  const element = (id: string) => [...(svg.current?.querySelectorAll<SVGGElement>("[data-box]") ?? [])].find((g) => g.dataset.box === id);
  const focus = (id: string) => { setRover(id); const g = element(id); if (g) { zoom.ensure(id); g.focus({ preventScroll: zoomed }); } else wanted.current = id; };
  useLayoutEffect(() => { if (wanted.current) { const id = wanted.current; wanted.current = null; element(id)?.focus({ preventScroll: zoomed }); } });

  /** Click, Enter: select it and open it; again to close it. A fold opens in place. */
  const press = (b: Box) => {
    setStart(null); setHover(null);
    if (b.fold) {
      const first = b.fold.members[0]!, up = b.up!;
      anchor.current = up.id; wanted.current = first; setRover(first);
      setOpen(openBranch(open, MORE + up.id));
      return;
    }
    anchor.current = b.id; setRover(b.id); act(b.id);
  };
  const toggle = (b: Box) => {
    if (b.fold || !b.openable) return press(b);
    setStart(null); anchor.current = b.id; setOpen(toggleBranch(tree, open, b.id));
    // closing it over the selected box: what was picked is now this one
    if (b.opened && selected && pathTo(tree, selected).some((n) => n.id === b.id)) setSelected(b.id);
  };

  const target = (e: { target: EventTarget }) => {
    const g = (e.target as Element).closest<SVGElement>("[data-box],[data-flow],[data-label]");
    return g ? { id: (g.dataset.box ?? g.dataset.label ?? g.dataset.flow)!, flow: g.dataset.flow !== undefined } : null;
  };
  const local = (e: { clientX: number; clientY: number }) => { const r = area.current!.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  /** The box a finger meant: the one it is on, else the nearest within reach of its middle, so close ones never take each other's taps. Then a flow. */
  const under = (e: MouseEvent) => {
    const t = target(e), b = find(t?.id);
    if (b && !t!.flow) return b;
    const r = svg.current!.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, off = (v: number, lo: number, hi: number) => Math.max(lo - v, 0, v - hi);
    let best = b, near = REACH;
    for (const o of layout.boxes) {
      const d = Math.hypot(off(x, o.x0 * view.sx + view.tx, o.x1 * view.sx + view.tx), off(y, o.slot0 * view.s + view.ty, o.slot1 * view.s + view.ty));
      if (d < near) { near = d; best = o; }
    }
    return best;
  };
  const onClick = (e: MouseEvent) => {
    if (zoom.swallow()) return;
    const touch = tapped.current, b = touch ? under(e) : find(target(e)?.id);
    if (!b) { setHover(null); setSelected(null); return; }
    press(b);
    if (touch && tapTip && !b.fold) setHover({ id: b.id, flow: false, touch: true });
  };
  const onDown = (e: PointerEvent) => { tapped.current = e.pointerType === "touch"; zoom.down(e); };
  useTapAway(svg, !!hover?.touch, () => setHover(null));
  const onMove = (e: PointerEvent) => {
    if (zoom.move(e)) { setHover(null); return; }
    if (e.pointerType === "touch") return;
    const t = target(e);
    setHover(t ? { ...t, at: local(e) } : null);
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (zoomed && zoom.key(e)) { e.preventDefault(); return; }
    const b = find(target(e)?.id);
    if (!b) return;
    const column = layout.boxes.filter((x) => x.col === b.col), i = column.indexOf(b);
    const outward = (side: SankeySide) => { const kids = b.kids.filter((k) => k.side === side && find(k.id)); return kids.sort((p, q) => Math.abs(p.y0 + p.y1 - b.y0 - b.y1) - Math.abs(q.y0 + q.y1 - b.y0 - b.y1))[0]; };
    const inward = () => find(b.up?.id);
    let next: Box | undefined;
    switch (e.key) {
      case "ArrowDown": next = column[i + 1]; break;
      case "ArrowUp": next = column[i - 1]; break;
      case "Home": next = column[0]; break;
      case "End": next = column[column.length - 1]; break;
      case "ArrowRight": next = b.col < 0 ? inward() : outward("out"); break;
      case "ArrowLeft": next = b.col > 0 ? inward() : outward("in"); break;
      case "Enter": e.preventDefault(); press(b); return;
      case " ": e.preventDefault(); toggle(b); return;
      case "Escape": setHover(null); setSelected(null); return;
      default: return;
    }
    e.preventDefault();
    if (next) focus(next.id);
  };
  const onFocus = (e: { target: EventTarget }) => {
    const b = find(target(e)?.id);
    if (!b) return;
    setRover(b.id);
    // only when it came from the keyboard; a click already has the pointer's own card
    if (byKeyboard(e.target as Element)) setHover({ id: b.id, flow: false });
  };

  const pct = (v: number) => `${(v / box.w) * 100}%`;
  const tipBox = at && find(at.id);
  const tipAt = at?.at ?? (tipBox ? { x: tipBox.x1 * view.sx + view.tx, y: clamp(((tipBox.y0 + tipBox.y1) / 2) * view.s + view.ty - (scroll.current?.scrollTop ?? 0), 0, box.h) } : { x: 0, y: 0 });
  const taller = !zoomed && layout.height > box.h + 1;
  return (
    <div className="ub-sankey-wide" data-keep-sheet="" onPointerLeave={(e) => { if (e.pointerType !== "touch") setHover(null); }}>
      <div className="ub-sankey-heads" aria-hidden="true">
        {layout.columns.map((c, i) => {
          // a column half off the left edge keeps its name in view, over the part that still shows
          const x = c.x * view.sx + view.tx, left = Math.max(0, x), right = i === layout.columns.length - 1 ? Math.max(x + c.width * view.sx, box.w) : x + c.width * view.sx;
          return right > 0 && (
            <div key={c.col} className="ub-sankey-head" data-hub={c.col === 0 ? "" : undefined} style={{ left: pct(left), width: pct(right - left) }}>
              {right - left >= metrics.line * 3 && <><strong>{c.title}</strong><span>{money(c.total)}</span></>}
            </div>
          );
        })}
      </div>
      {!zoomed && layout.moreLeft > 0 && <IconButton className="ub-sankey-more" data-side="left" size="sm" variant="default" icon="chevron-left" label={`Show the column to the left (${layout.moreLeft} hidden)`} onClick={() => setStart(layout.start - 1)} />}
      {!zoomed && layout.moreRight > 0 && <IconButton className="ub-sankey-more" data-side="right" size="sm" variant="default" icon="chevron-right" label={`Show the column to the right (${layout.moreRight} hidden)`} onClick={() => setStart(layout.start + 1)} />}
      <div ref={area} className="ub-sankey-area">
        <div ref={scroll} className="ub-sankey-scroll" data-taller={taller ? "" : undefined}>
          <svg ref={svg} className="ub-sankey" role="group" aria-label={label} aria-describedby={`${uid}-how`} data-tracing={at && !at.touch ? "" : undefined} data-moving={moving ? "" : undefined} data-dragging={zoom.dragging ? "" : undefined} data-whole={zoomed && zoom.whole ? "" : undefined}
            viewBox={`0 0 ${box.w} ${zoomed ? box.h : layout.height}`} style={{ "--sankey-w": `${box.w}px`, "--sankey-h": `${zoomed ? box.h : layout.height}px` } as CSSProperties}
            onClick={onClick} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={zoom.up} onPointerCancel={zoom.up}
            onKeyDown={onKeyDown} onFocus={onFocus} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setHover(null); }}>
            <g transform={zoomed ? `translate(${view.tx} ${view.ty}) scale(${view.sx} ${view.s})` : undefined}>
              <Marks layout={layout} on={on} dim={dim} selected={selected} tabId={tabId} uid={uid} money={money} least={1 / view.s} />
            </g>
            <Labels labels={labels} on={on} dim={dim} selected={selected} />
          </svg>
        </div>
        <p id={`${uid}-how`} className="ub-sr-only">Arrow keys move between boxes, Enter selects one and opens it, Space opens or closes it.{zoomed && " Plus and minus zoom, 0 shows everything, Shift with an arrow moves the view."}</p>
        {zoomed && (
          <div className="ub-sankey-zoom" role="group" aria-label="Zoom" data-density="compact">
            <IconButton icon="minus" size="sm" label="Zoom out (−)" disabled={view.s <= zoom.min + 1e-6} onClick={() => zoom.by(1 / 1.4)} />
            <output>{Math.round(view.s * 100)}%</output>
            <IconButton icon="plus" size="sm" label="Zoom in (+)" disabled={view.s >= ZOOM_MAX - 1e-6} onClick={() => zoom.by(1.4)} />
            <IconButton icon="zoom-fit" size="sm" label="Show everything (0)" disabled={view.s <= zoom.min + 1e-6} onClick={zoom.all} />
          </div>
        )}
        <Datatip content={tipBox && at ? tipFor(tree, tipBox, at.flow, money, selected) : null} x={tipAt.x} y={tipAt.y} touch={at?.touch} />
      </div>
    </div>
  );
}

const byKeyboard = (el: Element) => { try { return el.matches(":focus-visible"); } catch { return false; } };
const tone = (b: { color?: number; col?: number; fold?: unknown }) => (b.col === 0 ? "hub" : b.fold ? "fold" : b.color == null ? "neutral" : undefined);
const paint = (name: "--node" | "--flow" | "--fan", color?: number) => (color == null ? undefined : ({ [name]: fill(color) } as CSSProperties));

/** Bars, flows and fans. Only redrawn when the layout or the traced path changes, not on every step of a zoom. */
const Marks = memo(function Marks({ layout, on, dim, selected, tabId, uid, money, least }: { layout: SankeyLayout; on: Set<string>; dim: ReadonlySet<string>; selected: string | null; tabId?: string; uid: string; money: (v: number) => string; least: number }) {
  const m = layout.metrics, fans = new Map<string, { id: string; color?: number; left: boolean; tone?: string }>();
  const fanOf = (b: Box) => {
    const left = b.side === "in", key = `${b.color ?? "none"}${left ? "l" : "r"}`;
    if (!fans.has(key)) fans.set(key, { id: `${uid}-${key}`, color: b.color, left, tone: tone(b) });
    return `url(#${fans.get(key)!.id})`;
  };
  const length = Math.min(m.nodeWidth * FAN, layout.step * 0.3);
  const boxes = layout.boxes.map((b) => {
    const kind = b.node?.kind, closed = b.openable && !b.opened && !b.fold; // a fan beside a fold's count would read as a minus sign
    const hitTop = Math.min(b.slot0, b.y0), hitH = Math.max(b.slot1, b.y1) - hitTop;
    return (
      <g key={b.id} className="ub-sankey-node" role="button" tabIndex={b.id === tabId ? 0 : -1} data-box={b.id} data-tone={tone(b)} data-on={on.has(b.id) ? "" : undefined} data-dim={dim.has(b.id) ? "" : undefined}
        aria-label={`${kind ? `${kind}: ` : ""}${b.label}, ${money(b.value)}`} aria-expanded={b.openable ? b.opened : undefined} aria-current={b.id === selected ? "true" : undefined}>
        <rect className="ub-sankey-hit" x={b.x0 - m.nodeWidth * 0.3} y={hitTop} width={m.nodeWidth * 2.2} height={hitH} />
        {closed && <g className="ub-sankey-fan" fill={fanOf(b)}>{fanPaths(b, length, m.line).map((d, i) => <path key={i} d={d} />)}</g>}
        <rect className="ub-sankey-bar" x={b.x0} y={Math.min(b.y0, (b.y0 + b.y1 - 2 * least) / 2)} width={b.x1 - b.x0} height={Math.max(2 * least, b.y1 - b.y0)} style={paint("--node", b.fold ? undefined : b.color)} />
      </g>
    );
  });
  return (
    <>
      <defs>
        {[...fans.values()].map((f) => (
          <linearGradient key={f.id} id={f.id} x1={f.left ? 1 : 0} x2={f.left ? 0 : 1} y1={0} y2={0} style={paint("--fan", f.color)}>
            <stop offset={0} className="ub-sankey-fan-from" /><stop offset={1} className="ub-sankey-fan-to" />
          </linearGradient>
        ))}
      </defs>
      <g>
        {layout.flows.map((f) => <path key={f.id} className="ub-sankey-link" data-flow={f.id} data-tone={f.color == null || f.far.fold?.reason === "filter" ? "neutral" : undefined} data-on={on.has(f.near.id) && on.has(f.far.id) ? "" : undefined} data-dim={dim.has(f.far.id) ? "" : undefined} d={flowPath(f, least)} style={paint("--flow", f.color)} />)}
      </g>
      {/* thin rows last, so a small box's hit area is never under a big one's */}
      <g>{boxes}</g>
    </>
  );
});

const Labels = memo(function Labels({ labels, on, dim = EMPTY, selected }: { labels: Label[]; on: Set<string>; dim?: ReadonlySet<string>; selected: string | null }) {
  return (
    <g aria-hidden="true">
      {labels.map((l) => (
        <g key={l.id} className="ub-sankey-label" data-label={l.id} data-tone={tone(l.box)} data-on={on.has(l.id) ? "" : undefined} data-dim={dim.has(l.id) ? "" : undefined} data-selected={l.id === selected ? "" : undefined} transform={`translate(${Math.round(l.x * 10) / 10} ${Math.round(l.top * 10) / 10})`}>
          {l.lines.map((line, i) => (
            <text key={i} y={Math.round((line.y - l.top) * 10) / 10} dominantBaseline="central">
              {line.parts.map((p, j) => <tspan key={p.role} data-role={p.role} dx={j ? "0.45em" : undefined}>{p.text}</tspan>)}
            </text>
          ))}
        </g>
      ))}
    </g>
  );
});

/** What the hover card says about a box, or about the flow into it. */
function tipFor(tree: SankeyTree, box: Box, flow: boolean, money: (v: number) => string, selected: string | null): TipContent {
  const up = box.up, hub = tree.root, nouns = box.node?.nouns, n = box.node?.kids.length ?? 0;
  const facts = up ? [{ label: `Of ${hub.label}`, value: share(box.value, hub.value) }] : [];
  if (up && up.id !== hub.id) facts.push({ label: `Of ${up.label}`, value: share(box.value, up.value) });
  const hint = box.fold ? (box.fold.reason === "filter" ? "Left out by the filter. Press to show them." : "Put together to leave room for the rest. Press to show each one.")
    : !box.openable ? undefined
    : !box.opened ? `Press to open its ${n} ${nouns?.[n === 1 ? 0 : 1] ?? (n === 1 ? "part" : "parts")}.`
    : box.id === selected ? "Press again to close it." : undefined;
  const title = flow && up ? (box.side === "in" ? `${box.label} to ${up.label}` : `${up.label} to ${box.label}`) : box.label;
  return { title, figure: money(box.value), facts, hint };
}

// ---------- narrow screens: one parent and its children at a time ----------
function Steps({ tree, money, label, selected, metrics, measure, sides, side, setSide, width, go }: Shared & { sides: { in: string; out: string }; side: SankeySide; setSide: (side: SankeySide) => void; width: number; go: (id: string) => void }) {
  const here = (selected && tree.byId.get(selected)) || tree.root, isHub = here === tree.root;
  const has = (s: SankeySide) => tree.root.kids.some((k) => k.side === s);
  // a leaf shows among its siblings, so the last step is not a dead end
  const parent = here.kids.length || !here.up ? here : here.up;
  // the row the picture stands in takes what is left of the window. The picture fills it, and in larger type when that fits
  const room = useRef<HTMLDivElement>(null), free = useBox(room), across = free?.w ?? width, down = free?.h ?? 0;
  const from = parent === tree.root ? (isHub ? side : here.side) : parent.side;
  const { layout, large, least } = useMemo(() => {
    const type = (size: number): SankeyMetrics => { const line = (metrics.line * size) / metrics.textLabel; return { ...metrics, textLabel: size, line, slot: line * 2.5, gap: metrics.gap / 2 }; };
    const at = (size: number, tall: number) => layoutBranch(tree, parent.id, from, across, type(size), tall);
    const least = at(metrics.textLabel, 0).height, large = down > 0 && at(metrics.textRow, 0).height <= down;
    return { layout: at(large ? metrics.textRow : metrics.textLabel, down), large, least };
  }, [tree, parent, from, across, down, metrics]);
  const m = layout.metrics;
  const labels = useMemo(() => placeLabels({ ...layout, boxes: layout.boxes.slice(1) }, { format: money, measure, width: across - m.line * 1.6, height: layout.height, leads: false }), [layout, money, measure, across, m]);
  const on = useMemo(() => new Set(here === parent ? [] : [here.id]), [here, parent]);
  const press = (e: { target: EventTarget }) => { const id = (e.target as Element).closest<SVGElement>("[data-box]")?.dataset.box; if (id) go(id); return !!id; };
  const kids = layout.boxes.slice(1);
  return (
    <section className="ub-sankey-steps" aria-label={label}>
      {!isHub && <SankeyPath tree={tree} id={here.id} go={go} />}
      <div className="ub-sankey-step-head">
        <h3 className="ub-heading" data-size="sub">{here.label}</h3>
        <span className="ub-sankey-figure" data-size="sm">{money(here.value)}</span>
        {!isHub && <Meters tree={tree} node={here} />}
      </div>
      {isHub && has("in") && has("out") && (
        <ToggleGroup label="Direction" labelHidden className="ub-sankey-side" options={[{ value: "in", label: sides.in }, { value: "out", label: sides.out }]} value={side} onValueChange={(v) => setSide(v as SankeySide)} />
      )}
      <div ref={room} className="ub-sankey-room" data-live={free ? "" : undefined} style={free ? { minHeight: `${Math.ceil(least)}px` } : undefined}>
        <svg className="ub-sankey" data-type={large ? "large" : undefined} role="group" aria-label={here === parent ? `What ${parent.label} is made of` : `Beside the rest of ${parent.label}`} viewBox={`0 0 ${across} ${layout.height}`}
          onClick={press} onKeyDown={(e) => { if ((e.key === "Enter" || e.key === " ") && press(e)) e.preventDefault(); }}>
          <rect className="ub-sankey-bar ub-sankey-trunk" data-tone={tone({ col: parent === tree.root ? 0 : 1, color: parent.color })} style={paint("--node", parent.color)} x={layout.boxes[0]!.x0} y={layout.boxes[0]!.y0} width={m.nodeWidth} height={layout.boxes[0]!.y1 - layout.boxes[0]!.y0} />
          {layout.flows.map((f) => <path key={f.id} className="ub-sankey-link" data-tone={f.color == null ? "neutral" : undefined} data-on={on.has(f.id) ? "" : undefined} d={flowPath(f)} style={paint("--flow", f.color)} />)}
          {kids.map((b) => (
            <g key={b.id} className="ub-sankey-node" role="button" tabIndex={0} data-box={b.id} data-tone={tone(b)} aria-current={b.id === here.id ? "true" : undefined} aria-label={`${b.label}, ${money(b.value)}`}>
              <rect className="ub-sankey-hit" x={b.x0} y={b.slot0} width={across - b.x0 - 1} height={b.slot1 - b.slot0} />
              <rect className="ub-sankey-bar" x={b.x0} y={b.y0} width={m.nodeWidth} height={Math.max(2, b.y1 - b.y0)} style={paint("--node", b.color)} />
              {b.openable && <Icon name="chevron-right" x={across - m.line - 1} y={(b.slot0 + b.slot1 - m.line) / 2} width={m.line} height={m.line} />}
            </g>
          ))}
          <Labels labels={labels} on={on} selected={here.id} />
        </svg>
      </div>
      {here.description && <p className="ub-small">{here.description}</p>}
    </section>
  );
}

/** Where a box sits, from the hub down. Every step goes there. */
function SankeyPath({ tree, id, go }: { tree: SankeyTree; id: string; go: (id: string) => void }) {
  const steps = pathTo(tree, id);
  if (!steps.length) return null;
  return (
    <nav className="ub-sankey-path" aria-label="Where this sits">
      <ol className="ub-breadcrumb" data-sep="chevron">{steps.map((n) => <li key={n.id}><button type="button" onClick={() => go(n.id)}>{n.label}</button></li>)}</ol>
    </nav>
  );
}

/** Its share of the whole, and of the box it came from. */
export function Meters({ tree, node }: { tree: SankeyTree; node: TreeNode }) {
  const { root } = tree, up = node.up;
  return (
    <div className="ub-sankey-meters">
      {node !== root && <Meter label={`Of ${root.label}`} value={node.value} max={root.value} series={node.color} />}
      {up && up !== root && <Meter label={`Of ${up.label}`} value={node.value} max={up.value} series={node.color} />}
    </div>
  );
}

// ---------- measuring ----------
/** The element's size, once it has one. With no layout engine (server, tests) it stays null unless a width is given. */
export function useBox(ref: RefObject<HTMLElement | null>, width?: number): Size | null {
  const [size, setSize] = useState<Size | null>(width ? { w: width, h: 0 } : null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || width) return;
    const read = () => { const w = Math.round(el.clientWidth), h = Math.round(el.clientHeight); if (w > 0) setSize((s) => (s && s.w === w && s.h === h ? s : { w, h })); };
    read();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref, width]);
  return width ? { w: width, h: 0 } : size;
}

/** Sizes from the tokens, and real letter widths once the fonts are in; read again when look or mode changes. */
function useType(ref: RefObject<HTMLElement | null>): { metrics: SankeyMetrics; measure: Measure } {
  const [type, setType] = useState<{ metrics: SankeyMetrics; measure: Measure }>({ metrics: METRICS, measure: estimate });
  useEffect(() => {
    let live = true;
    const read = () => {
      const el = ref.current;
      if (!live || !el) return;
      const cs = getComputedStyle(el), rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
      const px = (name: string, or: number) => { const raw = cs.getPropertyValue(name).trim(), v = parseFloat(raw); return Number.isFinite(v) ? (raw.endsWith("rem") ? v * rem : v) : or; };
      const line = px("--chart-label-line", METRICS.line);
      // under a finger a row takes at least 24px, however thin its bar: more small ones are gathered up, and each can be hit
      const slot = finger?.matches ? Math.max(line, px("--space-6", 24)) : line;
      const metrics: SankeyMetrics = {
        nodeWidth: px("--chart-node-width", METRICS.nodeWidth), gap: px("--chart-node-gap", METRICS.gap), line, slot, colMin: px("--chart-col-min", METRICS.colMin), pitch: px("--chart-col-pitch", METRICS.pitch),
        textLabel: px("--text-xs", METRICS.textLabel), textLead: px("--text-lg", METRICS.textLead), textHub: px("--text-xl", METRICS.textHub), textRow: px("--text-base", METRICS.textRow),
      };
      const pen = typeof CanvasRenderingContext2D === "undefined" ? null : document.createElement("canvas").getContext("2d");
      const get = (name: string) => cs.getPropertyValue(name).trim(), cache = new Map<string, number>();
      const ui = get("--font-ui"), data = get("--font-data"), display = get("--font-display"), strong = get("--font-weight-figure") || "700";
      const measure: Measure = !pen || !ui ? estimate : (text, size, role) => {
        const key = `${role}|${size}|${text}`;
        let w = cache.get(key);
        if (w === undefined) { pen.font = role === "name" ? `600 ${size}px ${ui}` : role === "value" ? `400 ${size}px ${data}` : `${strong} ${size}px ${display}`; w = pen.measureText(text).width * 1.02; cache.set(key, w); }
        return w;
      };
      setType({ metrics, measure });
    };
    const finger = typeof matchMedia === "undefined" ? null : matchMedia("(pointer: coarse)");
    read();
    document.fonts?.ready.then(read);
    if (!finger) return () => { live = false; };
    finger.addEventListener?.("change", read); // a trackpad was clipped on, or taken off
    const off = onThemeChange(() => { read(); document.fonts?.ready.then(read); });
    return () => { live = false; off(); finger.removeEventListener?.("change", read); };
  }, [ref]);
  return type;
}

// ---------- zoom and pan ----------
interface Frame { layout: SankeyLayout; box: Size; min: number; across: number; tail: number }
/** The nearest view to the one asked for that leaves no empty side: what fits is centred, the rest stops at its edges. */
/** Zoom across for a zoom. Normally never smaller than what fits the width; when the columns need more room than that even fully zoomed out (a panel is open), the width is fitted on its own, so the height still fills. */
const zoomAcross = (s: number, across: number, min: number) => (across < min ? across * (s / min) : Math.max(s, across));
function settle(v: Omit<View, "sx">, { layout: l, box: b, min, across, tail }: Frame): View {
  const s = clamp(v.s, min, ZOOM_MAX), sx = zoomAcross(s, across, min);
  const w = (l.columns.at(-1)?.x ?? 0) * sx + tail + l.metrics.nodeWidth * Math.max(0, sx - 1), h = l.height * s;
  return { s, sx, tx: w <= b.w ? (b.w - w) / 2 : clamp(v.tx, b.w - w, 0), ty: h <= b.h ? (b.h - h) / 2 : clamp(v.ty, b.h - h, 0) };
}
/** Everything, as large as it goes. */
const ALL = { s: 0, tx: 0, ty: 0 };

function useZoom(svg: RefObject<SVGSVGElement | null>, layout: SankeyLayout, box: Size, tail: number, active: boolean, ready: boolean, anchor: RefObject<string | null>, selected: string | null, [state, setState]: State<View | null>) {
  // state is null while everything shows, which is how it starts, so that stays true at any size
  const [dragging, setDragging] = useState(false);
  const lastX = layout.columns.at(-1)?.x ?? 0;
  /** The zoom at which every column, and the last one's labels, just fit across. */
  const across = lastX > 0 ? Math.min(1, Math.max(0.1, (box.w - tail) / lastX)) : 1;
  const min = Math.min(1, box.h / layout.height);
  const frame: Frame = { layout, box, min, across, tail }, now = state ?? settle(ALL, frame);
  const live = useRef({ ...frame, view: now, active });
  live.current = { ...live.current, ...frame, active };
  const drag = useRef({ points: new Map<number, [number, number]>(), from: null as null | { x: number; y: number; view: View }, /** How far apart the fingers were and at what zoom, and the point of the chart between them. */ pinch: null as null | { d: number; s: number; x: number; y: number }, moved: false, over: 0, until: 0 });

  const set = useCallback((v: Omit<View, "sx">) => {
    const next = settle(v, live.current);
    live.current.view = next; setState(next.s <= live.current.min + 1e-6 ? null : next);
  }, [setState]);
  const to = useCallback((s: number, x = live.current.box.w / 2, y = live.current.box.h / 2) => {
    const v = live.current.view, next = clamp(s, live.current.min, ZOOM_MAX);
    set({ s: next, tx: x - (x - v.tx) * (zoomAcross(next, live.current.across, live.current.min) / v.sx), ty: y - (y - v.ty) * (next / v.s) });
  }, [set]);
  const pan = useCallback((dx: number, dy: number) => { const v = live.current.view; set({ ...v, tx: v.tx + dx, ty: v.ty + dy }); }, [set]);

  // the chart changed under the view: hold the box that was pressed where it was, then make room for what it opened
  const before = useRef<{ layout: SankeyLayout; active: boolean; selected: string | null; min: number; box: Size } | null>(null);
  useLayoutEffect(() => {
    if (!ready) return; // not measured yet
    const prev = before.current;
    before.current = { layout, active, selected, min, box };
    if (!active) { drag.current.points.clear(); return; }
    // back from the narrow view, or from another page: where it was
    if (!prev && state) return set(state);
    const old = live.current.view, resized = !!prev && (prev.box.w !== box.w || prev.box.h !== box.h);
    // where a box stood on the screen before the change, and whether it could be seen
    const place = (x: Box) => { const px = x.x0 * old.sx + old.tx, py = ((x.y0 + x.y1) / 2) * old.s + old.ty; return { px, py, seen: !!prev && px >= 0 && px <= prev.box.w && py >= 0 && py <= prev.box.h }; };
    const named = layout.boxes.find((x) => x.id === (anchor.current ?? selected)), was0 = prev && named && prev.layout.boxes.find((x) => x.id === named.id);
    // a turned tablet keeps what was in the middle, unless what is picked was in view
    const middle = () => { let best: Box | undefined, near = Infinity; for (const x of prev!.layout.boxes) { const p = place(x), d = Math.hypot(p.px - prev!.box.w / 2, p.py - prev!.box.h / 2); if (d < near) { near = d; best = x; } } return layout.boxes.find((x) => x.id === best?.id); };
    const b = (resized && !(was0 && place(was0).seen) ? middle() : named) ?? layout.boxes.find((x) => x.col === 0)!;
    anchor.current = null;
    // it opens on everything, and goes on showing everything through a resize, a panel or a new branch until the reader zooms in
    if (!prev?.active || live.current.view.s <= prev.min + 1e-6) return set(ALL);
    // the panel has closed on a view far from the hub, whose own columns are blank there: go back to where they are
    if (prev.selected && !selected) {
      const { s, sx, tx, ty } = live.current.view, y = ((b.y0 + b.y1) / 2) * s + ty;
      if (y < 0 || y > box.h || b.x0 * sx + tx < 0) return set({ s, tx: 0, ty: box.h / 2 - ((b.y0 + b.y1) / 2) * s });
    }
    const v = live.current.view, was = prev.layout.boxes.find((x) => x.id === b.id), sx = zoomAcross(v.s, across, min);
    let tx = v.tx + (was?.x0 ?? b.x0) * v.sx - b.x0 * sx;
    let ty = v.ty + ((was ? was.y0 + was.y1 : b.y0 + b.y1) - (b.y0 + b.y1)) * 0.5 * v.s;
    if (prev.layout !== layout && b.opened && b.col !== 0) {
      const edge = b.side === "in" ? (b.x0 - layout.step) * sx + tx : b.col + 1 === layout.columns.at(-1)!.col ? (b.x0 + layout.step) * sx + tail + tx : (b.x0 + 2 * layout.step) * sx + tx;
      if (b.side === "in" && edge < 0) tx += Math.min(-edge, box.w - (b.x0 + layout.step) * sx - tx);
      if (b.side === "out" && edge > box.w) tx -= Math.max(0, Math.min(edge - box.w, b.x0 * sx + tx));
    }
    if (resized && was && place(was).seen) {
      // still in sight when the room it was in has gone
      const pad = layout.metrics.line * 2;
      tx -= Math.max(0, b.x0 * sx + tx - Math.max(pad, box.w - layout.step * sx * 0.7));
      ty -= Math.max(0, ((b.y0 + b.y1) / 2) * v.s + ty - Math.max(pad, box.h - pad));
    }
    set({ s: v.s, tx, ty });
  }, [layout, active, ready, box.w, box.h, set]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const el = svg.current;
    if (!el || !active) return;
    // React listens for wheel passively, and this one has to stop the page from scrolling
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      const unit = e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? live.current.box.h : 1, dx = e.deltaX * unit, dy = e.deltaY * unit;
      const r = el.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      // a trackpad pinch arrives as ctrl+wheel; a mouse wheel moves in big whole steps; a two-finger scroll in small ones
      const mouse = e.deltaMode !== 0 || (!dx && Math.abs(dy) >= 50 && Number.isInteger(dy));
      if (e.ctrlKey || e.metaKey) to(live.current.view.s * Math.exp(-dy * 0.01), x, y);
      else if (mouse && !e.shiftKey) to(live.current.view.s * Math.exp(-dy * 0.0015), x, y);
      else if (e.shiftKey && !dx) pan(-dy, 0);
      else pan(-dx, -dy);
    };
    el.addEventListener("wheel", wheel, { passive: false });
    return () => el.removeEventListener("wheel", wheel);
  }, [svg, active, to, pan]);

  useEffect(() => {
    const el = svg.current;
    if (!el || !active) return;
    // two fingers are always the chart's; one is the page's while everything shows (touch-action in sankey.css)
    const two = (e: TouchEvent) => { if (e.touches.length > 1 && e.cancelable) e.preventDefault(); };
    el.addEventListener("touchstart", two, { passive: false });
    el.addEventListener("touchmove", two, { passive: false });
    return () => { el.removeEventListener("touchstart", two); el.removeEventListener("touchmove", two); };
  }, [svg, active]);

  const pair = (points: Map<number, [number, number]>) => { const [a, b] = [...points.values()]; const r = svg.current!.getBoundingClientRect(); return { d: Math.max(1, Math.hypot(a![0] - b![0], a![1] - b![1])), x: (a![0] + b![0]) / 2 - r.left, y: (a![1] + b![1]) / 2 - r.top }; };
  /** A finger came or went: what is left on the chart starts from here. */
  const regrip = () => {
    const d = drag.current, view = live.current.view, [p] = [...d.points.values()];
    if (d.points.size > 1) { const p = pair(d.points); d.pinch = { d: p.d, s: view.s, x: (p.x - view.tx) / view.sx, y: (p.y - view.ty) / view.s }; } else d.pinch = null;
    d.from = p ? { x: p[0], y: p[1], view } : null; d.over = 0;
  };
  const hold = (id: number) => { try { svg.current?.setPointerCapture(id); } catch { /* not every pointer can be captured */ } };
  const end = (id: number, clicks: boolean) => {
    const d = drag.current;
    if (!d.points.delete(id)) return;
    regrip();
    if (d.points.size) return;
    if (d.moved && clicks) d.until = Date.now() + 300;
    d.moved = false; setDragging(false);
  };
  return {
    view: active ? now : REST, min, dragging,
    by: (f: number) => to(live.current.view.s * f),
    all: () => set(ALL),
    /** Bring a box, and room for its label, into view. */
    ensure: (id: string) => {
      const b = layout.boxes.find((x) => x.id === id);
      if (!active || !b) return;
      const v = live.current.view, pad = layout.metrics.line * 2, x0 = b.x0 * v.sx + v.tx, x1 = b.col === layout.columns.at(-1)!.col ? b.x0 * v.sx + v.tx + tail : (b.x0 + layout.step * 0.7) * v.sx + v.tx, y = ((b.y0 + b.y1) / 2) * v.s + v.ty;
      pan(x0 < pad ? pad - x0 : x1 > box.w ? Math.max(pad - x0, box.w - x1) : 0, y < pad ? pad - y : y > box.h - pad ? box.h - pad - y : 0);
    },
    key: (e: KeyboardEvent): boolean => {
      const arrow = ({ ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] } as Record<string, [number, number]>)[e.key];
      if (e.key === "+" || e.key === "=") to(live.current.view.s * 1.25);
      else if (e.key === "-" || e.key === "_") to(live.current.view.s / 1.25);
      else if (e.key === "0") set(ALL);
      else if (e.shiftKey && arrow) pan(arrow[0] * box.w * 0.2, arrow[1] * box.h * 0.2);
      else return false;
      return true;
    },
    /** Everything is in view, so there is nothing to pan. */
    whole: now.s <= min + 1e-6,
    down: (e: PointerEvent) => {
      const d = drag.current;
      if (!active || (e.pointerType === "mouse" && e.button !== 0)) return;
      if (e.isPrimary) d.points.clear(); // the first finger down: any other still listed was lost
      d.points.set(e.pointerId, [e.clientX, e.clientY]);
      if (d.points.size === 1) d.moved = false;
      if (d.points.size === 2) { d.moved = true; for (const id of d.points.keys()) hold(id); }
      regrip();
    },
    /** True while it is dragging or pinching. */
    move: (e: PointerEvent): boolean => {
      const d = drag.current;
      if (!active || !d.points.has(e.pointerId)) return false;
      if (e.pointerType === "mouse" && !e.buttons) { end(e.pointerId, false); return false; } // let go outside the chart
      d.points.set(e.pointerId, [e.clientX, e.clientY]);
      if (d.pinch) {
        // that point stays between them, also when both travel
        const at = pair(d.points), l = live.current, s = clamp(d.pinch.s * (at.d / d.pinch.d), l.min, ZOOM_MAX);
        set({ s, tx: at.x - d.pinch.x * zoomAcross(s, l.across, l.min), ty: at.y - d.pinch.y * s });
        return true;
      }
      if (!d.from) return false;
      const touch = e.pointerType === "touch", dx = e.clientX - d.from.x, dy = e.clientY - d.from.y;
      // a fingertip rolls a little in a plain tap
      if (!d.moved && Math.hypot(dx, dy) > (touch ? 10 : 4)) { d.moved = true; setDragging(true); hold(e.pointerId); }
      if (!d.moved) return false;
      set({ ...d.from.view, tx: d.from.view.tx + dx, ty: d.from.view.ty + dy });
      // the chart can fill a phone: once it is at its top or foot, the rest of a finger's way moves the page
      if (touch && d.from.view.s > live.current.min + 1e-6) {
        const over = dy - (live.current.view.ty - d.from.view.ty);
        if (Math.abs(over - d.over) >= 1) { window.scrollBy({ top: d.over - over, behavior: "instant" }); d.over = over; }
      }
      return true;
    },
    up: (e: PointerEvent) => end(e.pointerId, e.type !== "pointercancel"),
    /** The click that ends a drag is not a click. */
    swallow: () => { const yes = Date.now() < drag.current.until; drag.current.until = 0; return yes; },
  };
}
