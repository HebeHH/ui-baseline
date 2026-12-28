import "ui-baseline/css/carousel.css";
import { type ReactNode } from "react";
export interface CarouselProps {
    /** Names the row for screen readers, and is its heading when `showLabel` is set. */
    label: string;
    showLabel?: boolean;
    /** How many fit across on a wide screen. Phones show one. */
    per?: 1 | 2 | 3 | 4;
    /** Each child is one item. */
    children?: ReactNode;
    className?: string;
}
/**
 * A row of like things to move through sideways: charts in a series, pages of a
 * document. The browser does the scrolling. Not for hiding content that matters;
 * use a grid when it all fits.
 */
export declare function Carousel({ label, showLabel, per, children, className }: CarouselProps): import("react").JSX.Element;
