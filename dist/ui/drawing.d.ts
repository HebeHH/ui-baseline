import "ui-baseline/css/drawing.css";
import { type ReactNode, type SVGProps } from "react";
export interface DrawingProps extends Omit<SVGProps<SVGSVGElement>, "viewBox" | "width" | "height" | "children"> {
    /** Height over width: 0.4 for a wide scene, 1 for a board. It is less tall than that where the screen is short. */
    ratio?: number;
    /** What the drawing shows now, in words. Leave it out only if the answer already says it. */
    label?: string;
    /** Draws it for a box this big, in pixels. Work out every position from w and h, and draw fewer, bigger things when w is small. */
    children: (w: number, h: number) => ReactNode;
}
/** The frame for anything drawn: a cup, a building, a coast. One unit is one pixel. Give its shapes data-ink (drawing.css lists the seven). */
export declare function Drawing({ ratio, label, className, style, children, ...rest }: DrawingProps): import("react").JSX.Element;
/** One pull of the gouge: a sliver that starts at a point, widens and closes again. */
export declare const gouge: (x1: number, y1: number, x2: number, y2: number, width: number, bend?: number) => string;
export interface CutProps {
    /** The patch to cut, in the drawing's units. Keep it inside the shape, on its right or lower side: the light comes from the top left. */
    x: number;
    y: number;
    width: number;
    height: number;
    /** What it is cut into, which picks the colour that shows. */
    on?: "solid" | "object" | "yours";
    /** Which way the cuts run. */
    run?: "down" | "across";
    /** Marks across the patch. Default: one every 9 units. */
    count?: number;
}
/** The one texture on the site: gouges in Linocut, dots in Halftone. One patch on each main object, none on small ones. */
export declare function Cut({ x, y, width, height, on, run, count }: CutProps): import("react").JSX.Element;
/** Feet at 0,0, one unit tall, facing right: [torso, limbs, head x, head y]. */
declare const POSES: {
    readonly stand: readonly ["M0 -.68V-.42", "M-.05 -.42L-.06 -.05M.05 -.42L.06 -.05M-.1 -.66L-.15 -.42M.1 -.66L.15 -.42", 0, -0.89];
    readonly walk: readonly ["M.03 -.68L0 -.42", "M0 -.4L.12 -.24L.13 -.05M0 -.4L-.06 -.22L-.2 -.07M.05 -.66L.18 -.5M0 -.66L-.13 -.5", 0.05, -0.89];
    readonly wave: readonly ["M0 -.68V-.42", "M-.05 -.42L-.06 -.05M.05 -.42L.06 -.05M-.1 -.66L-.15 -.42M.1 -.66L.2 -.8L.2 -.98", 0, -0.89];
    readonly sit: readonly ["M0 -.52V-.3", "M.02 -.28H.22V-.05M.06 -.5L.2 -.38", 0, -0.73];
    readonly asleep: readonly ["M-.2 -.1H.1", "M.1 -.07H.46", -0.4, -0.12];
};
export interface PersonProps {
    /** Where the feet are. */
    x: number;
    y: number;
    /** Head to foot, in the drawing's units. Under 14 a person turns into a smudge: draw fewer, bigger people. */
    height?: number;
    pose?: keyof typeof POSES;
    /** The reader, or whoever they are following: an accent coat. */
    yours?: boolean;
    /** In the background, or done. */
    behind?: boolean;
    flip?: boolean;
}
/** The one way to draw a person. A thin edge of paper keeps them clear of whatever they stand in front of. */
export declare function Person({ x, y, height, pose, yours, behind, flip }: PersonProps): import("react").JSX.Element;
export {};
