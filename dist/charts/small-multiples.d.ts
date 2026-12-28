import { type ChartProps } from "./plot.js";
import type { FormatSpec } from "../lib/format.js";
export interface SmallMultiplesProps extends Omit<ChartProps, "legend" | "hidden" | "bindHidden" | "show" | "bindShow"> {
    /** Field that makes the panels: one per value, in the data's order. */
    facet: string;
    kind?: "line" | "area" | "bar";
    /** Field across (line, area) or the bars' names (bar). */
    x: string;
    y: string;
    /** Field that splits a panel into lines or bands. */
    series?: string;
    xFormat?: FormatSpec;
    /** Order the panels by their last (line, area) or total (bar) figure. */
    sort?: "data" | "desc";
    /** Every panel on one scale, so they can be compared. Default true. */
    shared?: boolean;
    /** Line only, without `series`: the other panels' lines in grey behind each one. */
    context?: boolean;
    zero?: boolean;
    /** Height of one panel. */
    height?: number;
}
/** Panels in a row for `n` of them: full rows where possible, else a last row at least half full. Never one left over if that can be helped. */
export declare function across(n: number, width: number): number;
/** The same small chart once per group, on one scale. Better than one chart with more than about five lines. */
export declare function SmallMultiples(props: SmallMultiplesProps): import("react").JSX.Element;
