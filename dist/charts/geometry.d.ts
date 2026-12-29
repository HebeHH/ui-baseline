/**
 * Plain functions the charts share: text widths, wrapping, tiers, ticks and
 * label placement. No React and no DOM, so everything here gives the same
 * answer on the server, in the browser and in a test.
 *
 * How one chart stays readable at every width, with and without JavaScript
 * ------------------------------------------------------------------------
 * 1. Across, positions are percentages of the plot; down, they are pixels.
 *    The SVG has no viewBox, so nothing in it is ever scaled: a mark at 34%
 *    is right at any width and text is always the token's size.
 *    (Lines and areas need a path, which can't take percentages. They sit in a
 *    nested <svg viewBox="0 0 1000 H" preserveAspectRatio="none"> and their
 *    strokes don't scale.)
 * 2. What does depend on width (which ticks and labels fit) is a `plan`: a
 *    function of the plot's width in pixels. The server doesn't know the width,
 *    so it runs the plan at the narrowest width of each tier below, draws each
 *    different answer once, and container queries in chart.css show the one that
 *    applies. Nothing can overlap, because the plan was made for the tightest case.
 * 3. After hydration the chart knows its width, so it runs the plan once, for
 *    that width. Heights, margins and scales don't depend on width beyond the
 *    same breakpoints, so all that can change is that a few more labels appear.
 */
/** Container widths where the static chart may change its labels. The first is a card on a 360px phone. */
export declare const TIERS: readonly [280, 480, 640, 980];
export declare const tierOf: (width: number) => number;
/** Text sizes in px at the default root size: --text-2xs, --text-xs, --chart-label-line. */
export declare const TICK = 11, TEXT = 12, LINE = 15;
export interface TextStyle {
    size?: number; /** data: the figures' face. */
    face?: "ui" | "data";
    bold?: boolean;
}
/** How wide a line of text will be, in px. Errs on the wide side. */
export declare function textWidth(text: string, { size, face, bold }?: TextStyle): number;
/** Breaks text into at most `max` lines of `width` px, or null when it can't without cutting a word. */
export declare function wrap(text: string, width: number, max?: number, style?: TextStyle): string[] | null;
/** The same, but always answers: what doesn't fit ends in "…". For labels that must be there; the full name is in the hover card and the table. */
export declare function clip(text: string, width: number, max?: number, style?: TextStyle): string[];
/** 0.34 → "34%", with few enough decimals to keep the markup small. */
export declare const pct: (f: number) => string;
export declare const px: (n: number) => number;
/** Axis labels as short as they can all be: "S$20bn", not "S$20.0bn", when every tick allows it. */
export declare function tickLabels(ticks: number[], format: (v: number) => string): string[];
export interface Tick {
    f: number;
    label: string;
}
/** Which ticks to label at this width: every one, every 2nd, every 4th… counted from the end, so the latest always shows. */
export declare function thin(ticks: Tick[], width: number, gap?: number): number[];
/** Slides labels apart up and down so none overlap; the lowest ranked go first when there isn't room. Returns centres, null for dropped. */
export declare function declutter(items: {
    y: number;
    h: number;
    rank: number;
}[], min: number, max: number): (number | null)[];
export interface Box {
    x0: number;
    y0: number;
    x1: number;
    y1: number;
}
export declare const overlaps: (a: Box, b: Box) => boolean;
/**
 * Picks a spot for each label from its own list of candidates, in order. A label
 * never sits on another one or outside `bounds`; where there is a choice it takes the spot
 * covering the fewest marks. Returns the candidate's index, or -1 when none is free.
 */
export declare function placeLabels(items: Box[][], marks: {
    x: number;
    y: number;
    r: number;
}[], bounds: Box, taken?: Box[], maxCover?: number): number[];
/** What of the positioned box's surroundings can be seen, in that box's own px. */
export interface Room {
    x0: number;
    y0: number;
    x1: number;
    y1: number;
}
/**
 * Where a hover card goes: below right of the point, flipped to the other side when it would leave the box.
 * `beside` keeps it level with the point instead, for charts with a crosshair: below it would cover the dots.
 * `touch` is for a finger, which hides what is under and below it: the card goes above, or beside where that has
 * no room, and may reach past the top or the foot of a low chart. It never leaves the `room` that shows.
 */
export declare function placeTip(x: number, y: number, w: number, h: number, boxW: number, boxH: number, { gap, edge, beside, touch, room }?: {
    gap?: number;
    edge?: number;
    beside?: boolean;
    touch?: boolean;
    room?: Room;
}): [number, number];
/** Straight-line fit by least squares: y = a + bx. */
export declare function fitLine(points: [number, number][]): {
    a: number;
    b: number;
} | null;
/** One row of data: a plain object. Charts are told which fields to read. */
export type Row = Record<string, unknown>;
export declare const num: (v: unknown) => number | null;
export declare const str: (v: unknown) => string;
/** The different values of a field, in the order they first appear. That order fixes the colours. */
export declare const distinct: (rows: Row[], field: string | undefined, fallback?: string) => string[];
