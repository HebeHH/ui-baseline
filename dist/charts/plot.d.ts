/**
 * What every chart is built from: the measured box, the drawing area with its
 * hover, keyboard and announcements, and the state a chart can share.
 * See geometry.ts for how one drawing stays readable at every width.
 */
import "ui-baseline/css/chart.css";
import { type ReactNode } from "react";
import type { FormatSpec } from "../lib/format.js";
import { type TipContent } from "./datatip.js";
import { type ChartFrameProps, type ChartTableData } from "./frame.js";
import { type Row } from "./geometry.js";
import { type LegendItem } from "./legend.js";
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
export interface Selection {
    /** Nothing is picked out, or this is. */
    on: (...names: string[]) => boolean;
    any: boolean;
    list: string[];
    toggle?: (name: string) => void;
}
export declare function useSelection({ highlight, onHighlightChange, bind, selectable }: ChartStateProps, known: string[]): Selection;
/** Which names are drawn, after the legend and any filter island have had their say. */
export declare function useShown({ hidden, bindHidden, show, bindShow }: ChartStateProps, all: string[]): {
    shown: string[];
    hidden: string[];
    setHidden: (ids: string[]) => void;
};
/**
 * The colour of a name: its place in the data, or `colors`. It never depends on what is
 * hidden. Past eight names there are no more distinct colours, so the rest are
 * drawn as context until one is picked out.
 */
export declare function painter(all: string[], colors: Record<string, number> | undefined, kind: "series" | "fill", picked?: string[]): (name: string) => string;
export declare const CONTEXT = "var(--color-chart-context)";
/** Measures itself. Everything width-dependent below it reads that width, or draws for every tier until there is one. */
export declare function ChartBox({ moveOn, children, className }: {
    moveOn: readonly unknown[];
    children: ReactNode;
    className?: string;
}): import("react").JSX.Element;
/**
 * For charts whose layout changes with width (names above the bars on a phone,
 * beside them elsewhere). The server draws both and CSS shows one; after that only
 * the right one is drawn. Both use the same breakpoint, so the height never jumps.
 */
export declare function Variants({ children }: {
    children: (kind: "narrow" | "wide") => ReactNode;
}): import("react").JSX.Element;
export interface Nav {
    /** Points the keyboard steps through. */
    count: number;
    /** Where a point is (share of the plot's width, px down) and what its card says. */
    at: (i: number) => {
        f: number;
        y: number;
        tip: TipContent;
    };
    /** The point under the pointer, if any. A finger may land further from a small mark. */
    locate: (f: number, y: number, width: number, touch?: boolean) => number | null;
    /** Points stand on a crosshair: the card keeps to one side of that line, so it never covers the dots it is about. */
    crosshair?: boolean;
    /** Click (with where, in px down) or Enter. "gone": the marks are now others, so the card about this one closes. */
    select?: (i: number, y?: number) => void | "gone";
}
interface PlotInfo {
    width: number | null;
    tiers: readonly number[];
    ml: number;
    mr: number;
    height: number;
}
export declare const PlotContext: import("react").Context<PlotInfo>;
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
export declare function Canvas({ name, summary, height, ml, mr, nav, children }: CanvasProps): import("react").JSX.Element;
/** Runs a width-dependent decision: once when the width is known, else once per tier, drawing each different answer for the tiers it holds in. */
export declare function Tiers<T>({ plan, children }: {
    plan: (width: number) => T;
    children: (value: T) => ReactNode;
}): import("react").JSX.Element;
export interface FrameParts {
    /** Items, when the chart's kind can have a legend; `needed` is what "auto" goes by. */
    items: LegendItem[];
    needed: boolean;
    table: ChartTableData;
    hidden?: string[];
    onHidden?: (ids: string[]) => void;
}
/** Wraps a plot in a ChartFrame when it has a title; otherwise hands it back with only its legend. */
export declare function Framed({ props, parts, onTall, children }: {
    props: ChartProps & {
        fill?: boolean;
    };
    parts: FrameParts; /** From useTall, for a chart whose own height goes into its drawing. */
    onTall?: (height: number | null) => void;
    children: ReactNode;
}): import("react").JSX.Element;
export declare const chartName: (p: ChartProps, fallback: string) => string;
/** "Health, Education and Defence" */
export declare const listed: (names: string[]) => string;
export {};
