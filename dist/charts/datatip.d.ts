import "ui-baseline/css/datatip.css";
import "ui-baseline/css/card.css";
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
    className?: string;
}
/**
 * The hover card for a mark. Put it inside the chart's positioned box: it sits
 * below right of the point and flips to stay in that box. It is a picture of what the
 * keyboard's announcement already says, so it is hidden from screen readers.
 */
export declare function Datatip({ content, x, y, beside, className }: DatatipProps): import("react").JSX.Element;
/** The card's words as one sentence, for the live region. */
export declare const tipText: (c: TipContent) => string;
