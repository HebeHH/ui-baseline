import "ui-baseline/css/card.css";
import type { HTMLAttributes, ReactNode } from "react";
import { type FormatSpec } from "../lib/format.js";
import { type HeadingTag } from "./text.js";
export interface CardProps extends Omit<HTMLAttributes<HTMLElement>, "title"> {
    /** panel: a box. story: no box, a heavy rule on top. quiet: sunk, no border. */
    variant?: "panel" | "story" | "quiet";
    /** none: the body runs to the edges (a table, a map); the header keeps its inset. */
    pad?: "none" | "tight" | "normal" | "roomy";
    /** The card's own tag. */
    as?: "article" | "section" | "div" | "li";
    title?: ReactNode;
    titleAs?: HeadingTag;
    /** Makes the whole card a link, named by its title. */
    href?: string;
    kicker?: ReactNode;
    description?: ReactNode;
    /** Top, edge to edge: a picture, a print, a small chart. */
    media?: ReactNode;
    /** Top right: icon buttons, a tag. */
    actions?: ReactNode;
    footer?: ReactNode;
}
export declare function Card({ variant, pad, as: Tag, title, titleAs, href, kicker, description, media, actions, footer, className, children, ...rest }: CardProps): import("react").JSX.Element;
export interface DeltaProps {
    /** A ratio (0.042 is +4.2%), or words you have written yourself ("−S$0.3bn"). */
    value: number | string;
    /** Which way is good. Leave it out when neither is: more spending is not good or bad by itself. */
    good?: "up" | "down";
    digits?: number;
    className?: string;
}
/** A change with its sign, coloured only when `good` says which way is good. */
export declare function Delta({ value, good, digits, className }: DeltaProps): import("react").JSX.Element;
export interface StatProps extends Omit<HTMLAttributes<HTMLDivElement>, "children"> {
    label: ReactNode;
    value: number | string;
    /** How to write a number: { kind: "money", symbol: "S$" }. */
    format?: FormatSpec;
    /** Small words after the figure: "of 17", "in 4 sectors". For money use `format`, so the unit is written one way everywhere. */
    unit?: ReactNode;
    change?: number | string;
    /** What the change is measured against. Always say it: "on FY2025". */
    basis?: ReactNode;
    good?: "up" | "down";
    note?: ReactNode;
    size?: "sm" | "md" | "lg" | "hero";
    /** Sets the figure on the accent. One per view at most. */
    emphasis?: boolean;
    /** A sparkline or other small chart, right of the figure. */
    children?: ReactNode;
}
/** A key figure: label, figure, unit, and its change with the period it covers. */
export declare function Stat({ label, value, format, unit, change, basis, good, note, size, emphasis, className, children, ...rest }: StatProps): import("react").JSX.Element;
export interface StatRowProps extends HTMLAttributes<HTMLDivElement> {
    items?: Omit<StatProps, "size">[];
    /** The first figure is larger and the rest follow. On unless you turn it off. */
    lead?: boolean;
}
/** Figures in a ruled row, the first one leading. With children, give the lead Stat size="lg" yourself. */
export declare function StatRow({ items, lead, className, children, ...rest }: StatRowProps): import("react").JSX.Element;
