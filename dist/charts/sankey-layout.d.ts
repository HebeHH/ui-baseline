/**
 * Where everything in a Sankey goes. Pure: no DOM, no React, same answer on
 * the server and in the browser, so it can be tested as arithmetic.
 *
 * The data is one tree with a hub (the budget). Branches on the "in" side sit
 * left of it, branches on the "out" side right of it, each level in its own
 * column. Because it is a tree, no two flows ever cross.
 *
 * What makes it readable:
 * - Bars are to scale, everywhere. A bar too thin for a line of text still
 *   gets a line's worth of room, so every box on screen has its label.
 * - The scale is as large as that rule allows. Only when a column can't hold
 *   its boxes at a decent scale are the smallest siblings folded into one
 *   "9 smaller programmes" box, which opens like any other.
 * - Parents sit level with their children, and slack becomes space between boxes.
 */
export type SankeySide = "in" | "out";
export type SankeyMode = "fit" | "zoom";
/** One row of the tree. All of it is data, so an .astro page can pass it. */
export interface SankeyNode {
    id: string;
    label: string;
    /** Leave it out to use the sum of the children. */
    value?: number;
    /** The row with no parent is the hub. */
    parent?: string | null;
    /** Which side of the hub. Only needed on the hub's own children; the rest follow their parent. */
    side?: SankeySide;
    /** Series slot, 0 to 7. Children take their parent's. None is the quiet neutral. */
    color?: number;
    /** "Ministry": said in the panel and the hover card when the name doesn't already say it. */
    kind?: string;
    /** What its children are called, one and many: ["ministry", "ministries"]. */
    nouns?: [string, string];
    description?: string;
    /** Extra words the search box should find it by. */
    keywords?: string[];
}
export interface TreeNode extends SankeyNode {
    value: number;
    /** Its share of the hub, in the hub's units, after rounding differences are evened out. Drawn heights use this. */
    flow: number;
    side: SankeySide;
    /** 0 for the hub. */
    depth: number;
    up: TreeNode | null;
    kids: TreeNode[];
}
export interface SankeyTree {
    root: TreeNode;
    byId: Map<string, TreeNode>;
}
export declare function buildTree(nodes: readonly SankeyNode[]): SankeyTree;
/** From the hub down to the node's parent. */
export declare function pathTo(tree: SankeyTree, id: string): TreeNode[];
export declare const MORE = "more:";
export declare const canOpen: (tree: SankeyTree, id: string) => boolean;
/** Closing a branch closes everything inside it, so opening it again starts tidy. */
export declare function closeBranch(tree: SankeyTree, open: readonly string[], id: string): string[];
export declare const openBranch: (open: readonly string[], ...ids: string[]) => string[];
export declare const toggleBranch: (tree: SankeyTree, open: readonly string[], id: string) => string[];
/** What has to be open for this node to be on the chart. */
export declare const reveal: (tree: SankeyTree, open: readonly string[], id: string) => string[];
/**
 * The closed boxes one level down from what shows: the shallowest closed level,
 * on both sides. Empty once every branch is open.
 */
export declare function nextLevel(tree: SankeyTree, open: readonly string[]): string[];
/** Everything that can be open, down to this many levels from the hub. */
export declare const openToDepth: (tree: SankeyTree, depth: number) => string[];
export interface FoldInfo {
    count: number;
    reason: "small" | "filter";
    members: string[];
}
/** A box as the layout sees it: a tree node, or a fold that stands for several. */
export interface Box {
    id: string;
    label: string;
    value: number;
    flow: number;
    side: SankeySide;
    /** Negative left of the hub, 0 for the hub, positive right. */
    col: number;
    color?: number;
    node: TreeNode | null;
    fold: FoldInfo | null;
    up: Box | null;
    kids: Box[];
    openable: boolean;
    opened: boolean;
    /** Bar, to scale. */
    x0: number;
    x1: number;
    y0: number;
    y1: number;
    /** The room it has, never less than a line of text. */
    slot0: number;
    slot1: number;
    /** Lines of text it is given room for: two when its name needs them and the column can spare them. */
    lines: number;
}
export interface Flow {
    id: string;
    /** The end nearer the hub, and the end further out. Money runs left to right either way. */
    near: Box;
    far: Box;
    value: number;
    side: SankeySide;
    color?: number;
    x0: number;
    x1: number;
    /** Top edges at the left and right ends, and its thickness: exactly to scale. */
    y0: number;
    y1: number;
    w: number;
}
export interface Column {
    col: number;
    x: number;
    width: number;
    title: string;
    total: number;
    count: number;
}
/** Sizes in px. The component reads them from the tokens; these stand in on the server, at the tokens' own values. */
export interface SankeyMetrics {
    nodeWidth: number;
    gap: number;
    line: number;
    colMin: number;
    pitch: number;
    /** Least height a box is given. A line of text, unless something bigger has to fit (a thumb, on phones). */
    slot: number;
    textLabel: number;
    textLead: number;
    textHub: number;
    /** Names in the narrow view, where the window has the room. */
    textRow: number;
}
export declare const METRICS: SankeyMetrics;
export interface Only {
    from: string[]; /** The ones picked. Empty means no filter. */
    show: string[];
}
export interface LayoutInput {
    width: number;
    /** Room for the boxes; column heads are drawn above it. */
    height: number;
    open: readonly string[];
    mode?: SankeyMode;
    /** The selected node. It and the boxes above it are never folded away. */
    keep?: string | null;
    only?: Only;
    /** First column to show when not all fit; left out, the deepest ones (or the selected one's) show. */
    start?: number | null;
    titles?: {
        in?: string[];
        hub?: string;
        out?: string[];
    };
    metrics?: SankeyMetrics;
    /** Real letter widths, once there are any. */
    measure?: Measure;
    /** How amounts are written. Zoom gives every box the lines its name and amount need at full size. */
    format?: (v: number) => string;
}
export interface SankeyLayout {
    boxes: Box[];
    flows: Flow[];
    columns: Column[];
    width: number;
    height: number;
    /** px per unit of value. */
    scale: number;
    /** Width of a column: of every one in zoom mode, on average in fit mode, where columns.width has each one's own. */
    step: number;
    /** Columns left out at each side because the width can't hold them. */
    moreLeft: number;
    moreRight: number;
    start: number;
    metrics: SankeyMetrics;
}
/** How far a closed box's fan reaches, in bar widths. */
export declare const FAN = 2.6;
export declare function layoutSankey(tree: SankeyTree, input: LayoutInput): SankeyLayout;
/**
 * One parent and its children, for a narrow screen. The parent is the first box; heights are as tall as the children
 * need, and at least `least`: the room left in the window. A few boxes are not blown up to fill it.
 */
export declare function layoutBranch(tree: SankeyTree, id: string, side: SankeySide, width: number, metrics?: SankeyMetrics, least?: number): SankeyLayout;
/** The filled shape of a flow: straight ends, same thickness all the way across. */
export declare function flowPath(f: Pick<Flow, "x0" | "x1" | "y0" | "y1" | "w">, least?: number): string;
/** The short fan of flows that shows a closed box has more inside, split the way its children are. */
export declare function fanPaths(b: Box, length: number, line: number): string[];
/** The boxes and flows on a node's own path: up to the hub, and everything open beneath it. */
export declare function trace(layout: SankeyLayout, id: string | null | undefined): Set<string>;
export type Measure = (text: string, size: number, role: LabelRole) => number;
export type LabelRole = "name" | "value" | "lead" | "hub";
export interface LabelPart {
    text: string;
    role: LabelRole;
}
export interface LabelLine {
    y: number;
    parts: LabelPart[];
}
export interface Label {
    id: string;
    box: Box;
    x: number;
    room: number;
    top: number;
    bottom: number;
    lines: LabelLine[];
}
/** Width of a run of text by its letters, a little generous, for when there is nothing to measure with. */
export declare const estimate: Measure;
/** The longest start of the text that fits, with an ellipsis; "" when not even three letters do. */
export declare function cut(text: string, room: number, width: (t: string) => number): string;
export interface LabelInput {
    format: (v: number) => string;
    measure?: Measure;
    /** Where the layout is on screen: zoom, zoom across where that differs, and how far it is moved. */
    view?: {
        s: number;
        sx?: number;
        tx: number;
        ty: number;
    };
    /** What can be seen, in screen px. */
    width: number;
    height: number;
    /** Set the biggest boxes' figures large, and let a name push its figure out. A plain list of rows wants neither. */
    leads?: boolean;
    /** A canvas that moves: a column that is partly past the right edge keeps its labels as they are and the edge cuts them off, as on a map. */
    canvas?: boolean;
}
/** Room the last column's labels want beside it, in px. The other columns have the next column to stop at; this one has the edge of the chart. */
export declare function tailRoom(layout: SankeyLayout, { format, measure, width }: Pick<LabelInput, "format" | "measure" | "width">): number;
/** Text for the boxes in view, at a constant size whatever the zoom. Biggest first; none ever covers another. */
export declare function placeLabels(layout: SankeyLayout, { format, measure, view, width, height, leads, canvas }: LabelInput): Label[];
/** The kind of thing it is, unless its name says so already ("Development spending" over "Development expenditure"). */
export declare function kindLine(kind: string | undefined, label: string): string;
