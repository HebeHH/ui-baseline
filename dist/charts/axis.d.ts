import { type ReactNode } from "react";
import { type FormatSpec } from "../lib/format.js";
import { type TextStyle, type Tick } from "./geometry.js";
/** One line of a label: a name, a figure, or both on one line. */
export type LabelLine = string | {
    text?: string;
    value: string;
};
export declare const lineWidth: (l: LabelLine, style?: TextStyle) => number;
export interface LabelProps {
    /** Across: share of the plot's width. */
    f: number;
    /** Down: px. */
    y: number;
    dx?: number;
    lines: LabelLine[];
    anchor?: "start" | "middle" | "end";
    /** Which part of the block sits at y. */
    at?: "middle" | "top" | "bottom";
    className?: string;
    size?: number;
    /** Outlined in the ground colour, so it reads over marks. */
    halo?: boolean;
    /** On a filled mark: uses the ink made for that. */
    onFill?: boolean;
    quiet?: boolean;
}
/**
 * Text at a point. Before the width is known it is placed by percentage; after, by
 * a transform, which can glide when the data changes (an SVG x attribute can't).
 */
export declare function Label({ f, y, dx, lines, anchor, at, className, size, halo, onFill, quiet }: LabelProps): import("react").JSX.Element;
/** Room for paths: 1000 units across, stretched to the plot; px down. Strokes keep their width (chart.css). */
export declare function Stretch({ children, height }: {
    children: ReactNode;
    height: number;
}): import("react").JSX.Element;
/** An origin at a share of the width, with px coordinates inside. */
export declare const At: ({ f, children }: {
    f: number;
    children: ReactNode;
}) => import("react").JSX.Element;
/** A tick's text, plus the format it came from. */
export declare const ticksFor: (ticks: number[], format: FormatSpec | undefined) => string[];
/** Room the y axis needs left of the plot. */
export declare const yAxisRoom: (labels: string[]) => number;
/** Horizontal gridlines with their values to the left. The zero line is an axis, the rest are grid. */
export declare function YAxis({ ticks, labels, y }: {
    ticks: number[];
    labels: string[];
    y: (v: number) => number;
}): import("react").JSX.Element;
/** Labels under the plot, as many as fit; a short mark for each point that has one. */
export declare function XTicks({ ticks, y, at, marks }: {
    ticks: Tick[];
    y: number; /** Show only these, whatever fits. */
    at?: number[];
    marks?: boolean;
}): import("react").JSX.Element;
export interface EndLabel {
    id: string;
    text: string;
    value?: string; /** Where the mark ends, px down. */
    y: number; /** Higher stays when there isn't room for all. */
    rank: number;
    color: string;
    quiet?: boolean;
}
export interface PlacedEnd extends EndLabel {
    lines: LabelLine[]; /** Where the label's middle goes, px down. */
    at: number;
}
/** Wraps end labels, slides them apart and works out the right margin they need. Labels that don't fit come back in `dropped`. */
export declare function layoutEnds(items: EndLabel[], top: number, bottom: number, maxText: number, most?: number): {
    placed: PlacedEnd[];
    dropped: string[];
    room: number;
};
/** Names at the right hand end of lines and areas, each tied to its mark by a short line in the mark's colour. */
export declare function EndLabels({ placed }: {
    placed: PlacedEnd[];
}): import("react").JSX.Element;
