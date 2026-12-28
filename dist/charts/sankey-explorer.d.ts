import "ui-baseline/css/toolbar.css";
import "ui-baseline/css/overlay.css";
import "ui-baseline/css/sankey.css";
import { type SankeyProps } from "./sankey.js";
import { type SankeyMode } from "./sankey-layout.js";
export interface SankeyFilter {
    /** "Ministries" */
    label: string;
    /** "ministries", for "All ministries". */
    noun: string;
    /** One option can stand for several boxes (a ministry split across sectors). */
    options: {
        value: string;
        label: string;
        ids: string[];
        hint?: string;
    }[];
}
export interface SankeyExplorerProps extends Pick<SankeyProps, "label" | "nodes" | "format" | "titles" | "sides" | "defaultOpen" | "persist" | "className"> {
    /** Share everything under this name: `budget` makes budget.open, budget.selected, budget.mode and budget.filter. */
    bind?: string;
    defaultSelected?: string | null;
    defaultMode?: SankeyMode;
    filter?: SankeyFilter;
    /** What the find box says while empty. */
    find?: string;
    /** "fill" takes its parent's height, "screen" the window's, a number is px. Toolbar included. */
    height?: "fill" | "screen" | number;
}
/** The whole thing in one island: find, filter, fit or zoom, the chart, and a panel about the box you picked. */
export declare function SankeyExplorer({ bind, nodes, label, format, titles, sides, filter, find, defaultOpen, defaultSelected, defaultMode, height, persist, className }: SankeyExplorerProps): import("react").JSX.Element;
