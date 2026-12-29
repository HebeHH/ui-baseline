import "ui-baseline/css/chart.css";
import "ui-baseline/css/nav.css";
import "ui-baseline/css/text.css";
import "ui-baseline/css/sankey.css";
import type { RefObject } from "react";
import { type FormatSpec } from "../lib/format.js";
import { type Persist } from "../state/index.js";
import { type Only, type SankeyMode, type SankeyNode, type SankeyTree, type TreeNode } from "./sankey-layout.js";
export type { Only, SankeyMode, SankeyNode, SankeySide } from "./sankey-layout.js";
export { nextLevel, openToDepth } from "./sankey-layout.js";
export interface SankeyProps {
    /** What the chart shows, read aloud: "Singapore Budget 2026, from revenue to programmes". */
    label: string;
    /** One tree. The row with no parent is the hub; its children say which side they are on. */
    nodes: SankeyNode[];
    format?: FormatSpec;
    /** Column heads: `in` counts outward to the left of the hub, `out` to the right. */
    titles?: {
        in?: string[];
        hub?: string;
        out?: string[];
    };
    /** The two directions in words, for the narrow view. */
    sides?: {
        in: string;
        out: string;
    };
    /** Boxes whose branch is open. */
    open?: string[];
    defaultOpen?: string[];
    onOpenChange?: (open: string[]) => void;
    bindOpen?: string;
    selected?: string | null;
    defaultSelected?: string | null;
    onSelectedChange?: (id: string | null) => void;
    bindSelected?: string;
    /** fit: everything inside the box. zoom: every box at full size on a canvas you move around. */
    mode?: SankeyMode;
    defaultMode?: SankeyMode;
    onModeChange?: (mode: SankeyMode) => void;
    bindMode?: string;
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
type Size = {
    w: number;
    h: number;
};
/** One parent at a time. The same line as the container query in sankey.css, which decides before there is a measurement. */
export declare const isNarrow: (size: Size) => boolean;
/** A flow diagram of one budget: money in on the left, through the hub, out to the right, each box opening into its parts. */
export declare function Sankey(props: SankeyProps): import("react").JSX.Element;
/** Its share of the whole, and of the box it came from. */
export declare function Meters({ tree, node }: {
    tree: SankeyTree;
    node: TreeNode;
}): import("react").JSX.Element;
/** The element's size, once it has one. With no layout engine (server, tests) it stays null unless a width is given. */
export declare function useBox(ref: RefObject<HTMLElement | null>, width?: number): Size | null;
