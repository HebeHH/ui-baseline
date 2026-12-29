import "ui-baseline/css/chart.css";
import "ui-baseline/css/button.css";
import "ui-baseline/css/table.css";
import "ui-baseline/css/scroll.css";
import { type ReactNode } from "react";
import { type FormatSpec } from "../lib/format.js";
export interface TableColumn {
    key: string;
    label: string; /** Set for figures: aligns right and formats. */
    format?: FormatSpec;
}
/** The chart's figures as rows of plain objects, so the table view needs nothing else. */
export interface ChartTableData {
    columns: TableColumn[];
    rows: Record<string, string | number | null | undefined>[];
    caption?: string;
}
export interface ChartFrameProps {
    title?: ReactNode;
    /** What is measured and in what unit: "S$ billion, 2026/27". Don't repeat the title. */
    subtitle?: ReactNode;
    /** Goes under the plot, after "Source: ". */
    source?: ReactNode;
    note?: ReactNode;
    /** Controls for this figure, at the top right. */
    tools?: ReactNode;
    legend?: ReactNode;
    /** row: between title and plot. side: beside the plot. overlay: over the plot's corner. */
    legendPlacement?: "row" | "side" | "overlay";
    /** Adds the chart and table switch. It is a pair of radio buttons and CSS, so it works with no JavaScript. */
    table?: ChartTableData;
    /** Adds a full screen button (shown only where the browser can do it). */
    expand?: boolean;
    /** Told the height the chart should take while the frame fills the screen, and null after. */
    onTall?: (height: number | null) => void;
    /** loading keeps what is drawn and fades it; empty swaps it for a message. */
    state?: "ready" | "loading" | "empty";
    /** The message for an empty chart. */
    emptyText?: ReactNode;
    /** No box: for a chart inside an article or a card. */
    bare?: boolean;
    /** Take the height of the parent, for stage layouts. */
    fill?: boolean;
    className?: string;
    children?: ReactNode;
}
/** The height a chart should take while its frame fills the screen, else null. Only used inside one island. */
export declare const ExpandedHeight: import("react").Context<number | null>;
/** The same for a chart that draws its own frame, and so stands outside it: give `onTall` to Framed. */
export declare function useTall(): [number | null, (height: number | null) => void];
/** The frame every chart sits in. Order is fixed: title, legend, plot, foot. */
export declare function ChartFrame({ title, subtitle, source, note, tools, legend, legendPlacement, table, expand, onTall, state, emptyText, bare, fill, className, children }: ChartFrameProps): import("react").JSX.Element;
