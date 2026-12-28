import "ui-baseline/css/figure.css";
import "ui-baseline/css/surface.css";
import type { HTMLAttributes, ReactNode } from "react";
export interface FigureProps extends HTMLAttributes<HTMLElement> {
    src?: string;
    /** What the picture shows. "" only if the caption already says it. */
    alt?: string;
    width?: number;
    height?: number;
    caption?: ReactNode;
    /** Who made it, or where it is from. */
    credit?: ReactNode;
    framed?: boolean;
}
/** A picture, print or stage with a caption and credit. Give `src`, or put anything inside. For charts, use the chart frame. */
export declare function Figure({ src, alt, width, height, caption, credit, framed, className, children, ...rest }: FigureProps): import("react").JSX.Element;
/** One big number and the sentence that explains it. */
export declare function PullFigure({ value, className, children, ...rest }: HTMLAttributes<HTMLDivElement> & {
    value: ReactNode;
}): import("react").JSX.Element;
/** Keeps its shape while the picture, map or frame inside it loads. */
export declare function AspectRatio({ ratio, fit, className, style, ...rest }: HTMLAttributes<HTMLDivElement> & {
    ratio?: string | number;
    fit?: "cover" | "contain";
}): import("react").JSX.Element;
