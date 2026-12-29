import { type LabelLine } from "./axis.js";
import { type TextStyle } from "./geometry.js";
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
    /** Field with a shorter name ("MSF") for tiles the full one doesn't fit. Default "short"; without one a long name is cut, but never to a stub. */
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
interface Tile {
    node: Node;
    top: Node;
    x0: number;
    x1: number;
    y0: number;
    y1: number; /** Px taken off the left and right, for the gap between groups. */
    l: number;
    r: number; /** A group's name: where its room ends across, its middle down, and how many lines it may take. */
    head?: {
        x1: number;
        y: number;
        rows: number;
    };
}
interface Pack {
    node: Node;
    kids: Pack[];
}
type Write = (v: number) => string;
/**
 * Every tile and group, across as a share of the width and down in px. When the last and smallest group would be a
 * column too thin for its own name, it lies along the bottom instead: named above its tiles, or, where those are
 * lower than a line of text, beside them. Its tiles keep the same scale as all the others either way.
 */
export declare function layTiles(pack: Pack, w: number, h: number, fmt?: Write): {
    tiles: Tile[];
    heads: Tile[];
};
/** Parts of a whole by area. Good for "a few big, many small"; for close comparisons use bars. */
export declare function Treemap(props: TreemapProps): import("react").JSX.Element;
export interface TileLabel {
    lines: LabelLine[]; /** Set in the small size. */
    small?: boolean; /** One line across the middle: too low for the usual inset. */
    flat?: boolean;
    pad: number;
}
/** A name cut to fit, or null when what is left says nothing: fewer than five letters of a word, or of a name. */
export declare function cutName(name: string, width: number, max: number, style?: TextStyle): string[] | null;
/**
 * What a tile says, the first of these that fits: the name whole, at the usual size and then smaller; its short form,
 * the same way; either of them closer to the edges; the name cut, never to a stub like "Env…"; the figure alone.
 * A tile with room for none of them stays blank. The hover card and the table have the full names.
 */
export declare function tileLines({ name, short, v }: Pick<Node, "name" | "short" | "v">, w: number, h: number, fmt: (v: number) => string): TileLabel | null;
/**
 * What a group's strip says, the first that fits: its name with its figure; its short form with the figure, where the
 * name would take more than a line and leave the figure out; the name alone; its short form; the name cut.
 */
export declare function headLines({ name, short, v }: Pick<Node, "name" | "short" | "v">, width: number, rows: number, fmt: Write): LabelLine[] | null;
export {};
