import "ui-baseline/css/datatip.css";
import "ui-baseline/css/card.css";
import { type RefObject } from "react";
export interface TipFact {
    label: string;
    value: string; /** A colour value, for a key beside the label. */
    color?: string;
    strong?: boolean;
}
/** What the card says. Plain text only, so a label in the data can't inject markup. */
export interface TipContent {
    kicker?: string;
    swatch?: string;
    title?: string;
    figure?: string;
    facts?: TipFact[];
    hint?: string;
}
export interface DatatipProps {
    /** Null hides it. */
    content: TipContent | null;
    /** The pointer, or the focused mark, in the positioned parent's own pixels. */
    x: number;
    y: number;
    /** Level with the point, to its right or left, instead of below it. */
    beside?: boolean;
    /** The point is under a finger: keep clear of it. */
    touch?: boolean;
    className?: string;
}
/**
 * A card opened by a tap has no "leave" to close it: the next tap outside `ref` does. It listens for the finger
 * coming up, which a swipe that scrolls the page never reports, so the card stays while the reader scrolls to see it.
 */
export declare function useTapAway(ref: RefObject<Element | null>, open: boolean, close: () => void): void;
/**
 * The hover card for a mark. Put it inside the chart's positioned box: it sits
 * below right of the point and flips to stay in that box; under a finger it goes above. It is a picture of what the
 * keyboard's announcement already says, so it is hidden from screen readers.
 */
export declare function Datatip({ content, x, y, beside, touch, className }: DatatipProps): import("react").JSX.Element;
/** The card's words as one sentence, for the live region. */
export declare const tipText: (c: TipContent) => string;
