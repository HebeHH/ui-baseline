import "ui-baseline/css/resizable.css";
import "ui-baseline/css/scroll.css";
import { type ReactNode } from "react";
import { type ValueProps } from "../state/index.js";
/** Its value is the first pane's share, 0 to 100. */
export interface ResizableProps extends ValueProps<number> {
    /** The first pane. In .astro: <div slot="start">. */
    start?: ReactNode;
    /** The second pane. In .astro: <div slot="end">. */
    end?: ReactNode;
    /** What the bar changes, for screen readers: "Width of the table". */
    label: string;
    direction?: "horizontal" | "vertical";
    min?: number;
    max?: number;
    /** A set height. Without one it fills what it is in. */
    size?: "md" | "lg";
    className?: string;
}
/**
 * Two panes that share a space, with a bar between them. Drag it; or focus it
 * and use the arrow keys (Shift for bigger steps), Home and End. Double-click or
 * Enter puts it back. Side by side, the panes stack on phones.
 */
export declare function Resizable({ start, end, label, direction, min, max, size, className, ...value }: ResizableProps): import("react").JSX.Element;
