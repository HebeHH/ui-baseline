/**
 * What every chart is built from: the measured box, the drawing area with its
 * hover, keyboard and announcements, and the state a chart can share.
 * See geometry.ts for how one drawing stays readable at every width.
 */
import "ui-baseline/css/chart.css";
import { createContext, useContext, useId, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { fill, series, SERIES_COUNT } from "../lib/chart-theme.js";
import type { FormatSpec } from "../lib/format.js";
import { useMaybeShared, useValue } from "../state/index.js";
import { Datatip, tipText, type TipContent } from "./datatip.js";
import { ChartFrame, type ChartFrameProps, type ChartTableData } from "./frame.js";
import { TIERS, type Row } from "./geometry.js";
import { Legend, type LegendItem } from "./legend.js";
import { useMounted, useMoving, useSize } from "./use-size.js";

/* ---------- props every chart takes ---------- */

export interface ChartStateProps {
  /** The one or more names to pick out; the rest go grey. The starting value when `bind` is set. */
  highlight?: string | string[] | null;
  onHighlightChange?: (value: string | string[] | null) => void;
  /** Share the highlight under this name: a click here sets it, and any other island can. */
  bind?: string;
  /** Let a click pick a mark out. On by default with `bind` or `onHighlightChange`. */
  selectable?: boolean;
  /** Names to leave out at first. The legend's buttons change this. */
  hidden?: string[];
  /** Share the hidden list, as a separate Legend does. */
  bindHidden?: string;
  /** Show only these; empty means all. */
  show?: string[];
  /** The same from a shared name: point a MultiSelect at it. */
  bindShow?: string;
}
export interface ChartProps extends ChartStateProps {
  /** Plain objects, one per mark. */
  data: Row[];
  /** How figures read, e.g. { kind: "money", symbol: "S$" }. */
  format?: FormatSpec;
  /** Fixes a name to a colour slot (0 to 7), so it keeps its colour from one chart to the next. */
  colors?: Record<string, number>;
  /** Set a title and the chart brings its own ChartFrame, with a legend when it needs one and a table of its figures. */
  title?: string;
  subtitle?: string;
  source?: string;
  note?: string;
  /** Chart and table switch. Default true with a title. */
  table?: boolean;
  /** Full screen button. Default false. */
  expand?: boolean;
  bare?: boolean;
  state?: ChartFrameProps["state"];
  /** auto shows one only when the marks aren't named directly. */
  legend?: "auto" | "none" | "row" | "side" | "overlay";
  /** What the chart is, read aloud. Default: the title and subtitle. */
  name?: string;
  /** What it shows, in a sentence, read aloud. Default: written from the data. */
  summary?: string;
  className?: string;
}

/* ---------- state and colour ---------- */

export interface Selection {
  /** Nothing is picked out, or this is. */
  on: (...names: string[]) => boolean;
  any: boolean;
  list: string[];
  toggle?: (name: string) => void;
}
export function useSelection({ highlight, onHighlightChange, bind, selectable }: ChartStateProps, known: string[]): Selection {
  const own = selectable && !bind && !onHighlightChange;
  const [value, set] = useValue<string | string[] | null>({ value: bind || own ? undefined : highlight, defaultValue: highlight ?? null, onValueChange: onHighlightChange, bind }, null);
  // a name that isn't in this chart (another chart's ministry) picks nothing out here, instead of greying everything
  const list = (Array.isArray(value) ? value : value ? [value] : []).filter((n) => known.includes(n));
  const can = selectable ?? !!(bind || onHighlightChange);
  return { list, any: list.length > 0, on: (...names) => !list.length || names.some((n) => list.includes(n)), toggle: can ? (n) => set(list.includes(n) && list.length === 1 ? null : n) : undefined };
}
/** Which names are drawn, after the legend and any filter island have had their say. */
export function useShown({ hidden, bindHidden, show, bindShow }: ChartStateProps, all: string[]): { shown: string[]; hidden: string[]; setHidden: (ids: string[]) => void } {
  const [off, setHidden] = useValue<string[]>({ defaultValue: hidden, bind: bindHidden }, []);
  const [only] = useMaybeShared<string[]>(bindShow, { initial: show });
  const pick = (bindShow ? only : show) ?? [];
  const shown = all.filter((s) => !off.includes(s) && (!pick.length || pick.includes(s)));
  return { shown, hidden: off, setHidden };
}
/**
 * The colour of a name: its place in the data, or `colors`. It never depends on what is
 * hidden. Past eight names there are no more distinct colours, so the rest are
 * drawn as context until one is picked out.
 */
export function painter(all: string[], colors: Record<string, number> | undefined, kind: "series" | "fill", picked: string[] = []) {
  const slot = kind === "series" ? series : fill;
  return (name: string): string => {
    const i = colors?.[name] ?? all.indexOf(name);
    if (i < SERIES_COUNT || colors?.[name] !== undefined) return slot(Math.max(0, i));
    return picked.includes(name) ? slot(picked.indexOf(name)) : CONTEXT;
  };
}
export const CONTEXT = "var(--color-chart-context)";

/* ---------- the box ---------- */

interface BoxInfo { width: number | null; tiers: readonly number[] }
const BoxContext = createContext<BoxInfo>({ width: null, tiers: [0, 1, 2, 3] });

/** Measures itself. Everything width-dependent below it reads that width, or draws for every tier until there is one. */
export function ChartBox({ moveOn, children, className }: { /** The inputs that move marks when they change. */ moveOn: readonly unknown[]; children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const width = useSize(ref);
  const moving = useMoving(moveOn);
  return (
    <div ref={ref} className={className ? `ub-chart ${className}` : "ub-chart"} data-moving={moving ? "" : undefined}>
      <BoxContext.Provider value={{ width, tiers: [0, 1, 2, 3] }}>{children}</BoxContext.Provider>
    </div>
  );
}

/**
 * For charts whose layout changes with width (names above the bars on a phone,
 * beside them elsewhere). The server draws both and CSS shows one; after that only
 * the right one is drawn. Both use the same breakpoint, so the height never jumps.
 */
export function Variants({ children }: { children: (kind: "narrow" | "wide") => ReactNode }) {
  const { width } = useContext(BoxContext);
  if (width !== null) return <>{children(width >= TIERS[1] ? "wide" : "narrow")}</>;
  return (
    <>
      <BoxContext.Provider value={{ width, tiers: [0] }}><div data-tiers="0">{children("narrow")}</div></BoxContext.Provider>
      <BoxContext.Provider value={{ width, tiers: [1, 2, 3] }}><div data-tiers="1 2 3">{children("wide")}</div></BoxContext.Provider>
    </>
  );
}

/* ---------- the drawing area ---------- */

export interface Nav {
  /** Points the keyboard steps through. */
  count: number;
  /** Where a point is (share of the plot's width, px down) and what its card says. */
  at: (i: number) => { f: number; y: number; tip: TipContent };
  /** The point under the pointer, if any. */
  locate: (f: number, y: number, width: number) => number | null;
  /** Points stand on a crosshair: the card keeps to one side of that line, so it never covers the dots it is about. */
  crosshair?: boolean;
  /** Click (with where, in px down) or Enter. */
  select?: (i: number, y?: number) => void;
}
interface PlotInfo { /** Plot width in px, or null before it is measured. */ width: number | null; tiers: readonly number[]; ml: number; mr: number; height: number }
export const PlotContext = createContext<PlotInfo>({ width: null, tiers: [0], ml: 0, mr: 0, height: 0 });

export interface CanvasProps {
  name: string;
  summary: string;
  height: number;
  /** Room left and right of the plot for labels, in px. */
  ml: number;
  mr: number;
  nav: Nav;
  children: (active: number | null) => ReactNode;
}
/** The SVG and what sits on it. Static: an image with a name and a summary. Hydrated: one tab stop, arrow keys, a hover card. */
export function Canvas({ name, summary, height, ml, mr, nav, children }: CanvasProps) {
  const box = useContext(BoxContext);
  const live = useMounted() && box.width !== null && nav.count > 0;
  const width = box.width === null ? null : Math.max(1, box.width - ml - mr);
  const id = useId();
  const [hit, setHit] = useState<{ i: number; x: number; y: number } | null>(null);
  const [said, say] = useState("");
  const active = hit && hit.i < nav.count ? hit.i : null;

  const byPointer = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    const i = nav.locate((x - ml) / width!, y, width!);
    setHit(i === null ? null : { i, x, y });
    return i;
  };
  const byKey = (e: KeyboardEvent) => {
    const go = (i: number) => {
      e.preventDefault();
      const p = nav.at(i);
      setHit({ i, x: ml + p.f * width!, y: p.y });
      say(tipText(p.tip));
    };
    const last = nav.count - 1;
    switch (e.key) {
      case "ArrowRight": case "ArrowDown": return go(active === null ? 0 : Math.min(last, active + 1));
      case "ArrowLeft": case "ArrowUp": return go(active === null ? last : Math.max(0, active - 1));
      case "Home": return go(0);
      case "End": return go(last);
      case "Enter": case " ": if (active !== null && nav.select) { e.preventDefault(); nav.select(active); } return;
      case "Escape": if (active !== null) { e.stopPropagation(); setHit(null); } return;
    }
  };
  const interactive = live ? {
    tabIndex: 0, role: "application", "aria-roledescription": "chart", "aria-label": name, "aria-describedby": id,
    "data-selectable": nav.select ? "" : undefined,
    onPointerMove: byPointer,
    // a finger lifts straight away: keep the card until the next tap or until focus moves on
    onPointerLeave: (e: PointerEvent) => { if (e.pointerType !== "touch") setHit(null); },
    onBlur: () => setHit(null),
    onKeyDown: byKey,
    onClick: (e: React.MouseEvent<HTMLDivElement>) => { const i = byPointer(e as unknown as PointerEvent<HTMLDivElement>); if (i !== null) nav.select?.(i, e.clientY - e.currentTarget.getBoundingClientRect().top); },
  } : {};
  return (
    <div className="ub-chart-canvas" style={{ height }} {...interactive}>
      <svg className="ub-chart-svg" height={height} style={{ marginLeft: ml, width: `calc(100% - ${ml + mr}px)` }}
        {...(live ? { "aria-hidden": true } : { role: "img", "aria-label": name, "aria-describedby": id })}>
        <PlotContext.Provider value={{ width, tiers: box.tiers, ml, mr, height }}>{children(active)}</PlotContext.Provider>
      </svg>
      <p id={id} className="ub-sr-only">{summary}{live && " Use the arrow keys to read each point."}</p>
      {live && <Datatip content={active === null ? null : nav.at(active).tip} x={active !== null && nav.crosshair ? ml + nav.at(active).f * width! : hit?.x ?? 0} y={hit?.y ?? 0} beside={nav.crosshair} />}
      {live && <span className="ub-sr-only" role="status">{said}</span>}
    </div>
  );
}

/** Runs a width-dependent decision: once when the width is known, else once per tier, drawing each different answer for the tiers it holds in. */
export function Tiers<T>({ plan, children }: { plan: (width: number) => T; children: (value: T) => ReactNode }) {
  const { width, tiers, ml, mr } = useContext(PlotContext);
  if (width !== null) return <>{children(plan(width))}</>;
  const groups = new Map<string, { value: T; tiers: number[] }>();
  for (const t of tiers) {
    const value = plan(TIERS[t]! - ml - mr), key = JSON.stringify(value);
    const g = groups.get(key);
    if (g) g.tiers.push(t); else groups.set(key, { value, tiers: [t] });
  }
  return <>{[...groups.values()].map((g) => <g key={g.tiers[0]} data-tiers={g.tiers.length === 4 ? undefined : g.tiers.join(" ")}>{children(g.value)}</g>)}</>;
}

/* ---------- the frame around it ---------- */

export interface FrameParts {
  /** Items, when the chart's kind can have a legend; `needed` is what "auto" goes by. */
  items: LegendItem[];
  needed: boolean;
  table: ChartTableData;
  hidden?: string[];
  onHidden?: (ids: string[]) => void;
}
/** Wraps a plot in a ChartFrame when it has a title; otherwise hands it back with only its legend. */
export function Framed({ props, parts, children }: { props: ChartProps & { fill?: boolean }; parts: FrameParts; children: ReactNode }) {
  const { legend = "auto", title, subtitle, source, note, table = true, expand, bare, state, format, className } = props;
  const where = legend === "auto" ? (parts.needed ? "row" : "none") : legend;
  const key = where === "none" || !parts.items.length ? null : (
    <Legend items={where === "row" ? parts.items.map(({ value: _value, ...it }) => it) : parts.items} format={format} layout={where === "side" ? "list" : where === "overlay" ? "overlay" : "row"}
      action={parts.onHidden && parts.items.length > 1 ? "hide" : "none"} value={parts.hidden ?? []} onValueChange={(v) => parts.onHidden?.(v as string[])} />
  );
  if (!title) return key ? <div className="ub-chart-bare">{key}{children}</div> : <>{children}</>;
  return (
    <ChartFrame title={title} subtitle={subtitle} source={source} note={note} bare={bare} state={state} expand={expand} fill={props.fill} className={className}
      table={table ? parts.table : undefined} legend={key} legendPlacement={where === "side" || where === "overlay" ? where : "row"}>
      {children}
    </ChartFrame>
  );
}
export const chartName = (p: ChartProps, fallback: string): string => p.name ?? ([p.title, p.subtitle].filter(Boolean).join(", ") || fallback);
/** "Health, Education and Defence" */
export const listed = (names: string[]): string => (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`);
