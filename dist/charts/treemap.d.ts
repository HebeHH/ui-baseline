import { type LabelLine } from "./axis.js";
import { type ChartProps } from "./plot.js";
export interface TreemapProps extends Omit<ChartProps, "bind" | "hidden" | "bindHidden" | "selectable"> {
    /**
     * Fields of each row. Default "id", "parent", "label" and "value". A row with no parent is the whole, and a row
     * with no value is the sum of its parts.
     */
    id?: string;
    parent?: string;
    label?: string;
    value?: string;
    /** Field with a shorter name ("MSF") for tiles the full one doesn't fit. Default "short"; rows without one get cut names. */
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
export interface Node {
    id: string;
    name: string;
    short?: string;
    v: number;
    group: string;
    kids: Node[];
    up: Node | null;
}
/** Parts of a whole by area. Good for "a few big, many small"; for close comparisons use bars. */
export declare function Treemap(props: TreemapProps): import("react").JSX.Element;
export interface TileLabel {
    lines: LabelLine[]; /** Set in the small size. */
    small?: boolean; /** One line across the middle: too low for the usual inset. */
    flat?: boolean;
    pad: number;
}
/**
 * What a tile says. Every tile that can hold some text gets some, in this order: the name whole (then its short
 * form), at the usual size and then smaller; the name cut short; the figure alone. Only slivers under about
 * 24 by 14 px stay blank. The hover card and the table have the full names.
 */
export declare function tileLines({ name, short, v }: Pick<Node, "name" | "short" | "v">, w: number, h: number, fmt: (v: number) => string): TileLabel | null;
