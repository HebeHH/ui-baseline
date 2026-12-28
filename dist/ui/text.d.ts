import "ui-baseline/css/text.css";
import type { ComponentPropsWithoutRef, HTMLAttributes, ReactNode } from "react";
export type HeadingSize = "hero" | "page" | "section" | "sub" | "card";
export type HeadingTag = "h1" | "h2" | "h3" | "h4" | "h5" | "h6" | "p" | "span";
export interface HeadingProps extends HTMLAttributes<HTMLHeadingElement> {
    /** The job it does, which sets its size: hero 32, page 26, section 21, sub 17, card 15. */
    size?: HeadingSize;
    as?: HeadingTag;
}
export declare function Heading({ size, as, className, ...rest }: HeadingProps): import("react").JSX.Element;
type P = HTMLAttributes<HTMLParagraphElement>;
/** The topic a story belongs to, above its title. Leave it out if it would repeat the title. */
export declare function Kicker({ href, className, children, ...rest }: P & {
    href?: string;
}): import("react").JSX.Element;
/** One or two sentences under a title. */
export declare const Dek: ({ className, ...rest }: P) => import("react").JSX.Element;
/** The opening paragraph, a step larger than the text after it. */
export declare const Lede: ({ className, ...rest }: P) => import("react").JSX.Element;
export interface MetaProps extends HTMLAttributes<HTMLDivElement> {
    items?: ReactNode[];
}
/** Date, author, length, with a dot between. Give `items`, or one element per child. */
export declare function Meta({ items, className, children, ...rest }: MetaProps): import("react").JSX.Element;
export interface TitleBlockProps extends Omit<HTMLAttributes<HTMLElement>, "title"> {
    title: ReactNode;
    kicker?: ReactNode;
    kickerHref?: string;
    dek?: ReactNode;
    meta?: ReactNode[];
    size?: HeadingSize;
    /** The title's tag. */
    as?: HeadingTag;
}
/** Kicker, title, deck and meta, in that order. Children (buttons, tags) go last. */
export declare function TitleBlock({ title, kicker, kickerHref, dek, meta, size, as, className, children, ...rest }: TitleBlockProps): import("react").JSX.Element;
export interface SectionLabelProps extends HTMLAttributes<HTMLDivElement> {
    as?: HeadingTag;
    /** heavy: over a column. light: inside a panel. */
    weight?: "heavy" | "light";
    /** A few words on the right: a count, a unit. */
    note?: ReactNode;
    /** Or a link on the right. Its words come from `linkText`. */
    href?: string;
    linkText?: ReactNode;
}
/** The ruled heading over a column or panel. */
export declare function SectionLabel({ as: Tag, weight, note, href, linkText, className, children, ...rest }: SectionLabelProps): import("react").JSX.Element;
export interface ProseProps extends HTMLAttributes<HTMLDivElement> {
    size?: "sm" | "md";
    dropcap?: boolean;
}
/** Long reading text. Styles the plain HTML inside it (Markdown output, say) and leaves components alone. */
export declare function Prose({ size, dropcap, className, ...rest }: ProseProps): import("react").JSX.Element;
export interface ListProps extends HTMLAttributes<HTMLUListElement | HTMLOListElement> {
    items?: ReactNode[];
    ordered?: boolean;
    /** ruled: a hairline under each item. none: no marker. */
    marker?: "auto" | "none" | "ruled";
}
export declare function List({ items, ordered, marker, className, children, ...rest }: ListProps): import("react").JSX.Element;
export interface Topic {
    title: ReactNode;
    meta?: ReactNode;
    href?: string;
}
/** Numbered themes: "Five things to know", or the latest stories in a rail. */
export declare function TopicList({ items, className, ...rest }: Omit<ComponentPropsWithoutRef<"ol">, "children"> & {
    items: Topic[];
}): import("react").JSX.Element;
/** A run of items inside a sentence: "a, b and c". The commas are drawn in CSS. Spans, because a <ul> would end the paragraph it is in. */
export declare function InlineList({ items, className }: {
    items: ReactNode[];
    className?: string;
}): import("react").JSX.Element;
export interface Fact {
    label: ReactNode;
    value: ReactNode;
    note?: ReactNode;
}
export interface FactsProps extends Omit<HTMLAttributes<HTMLDListElement>, "children"> {
    items: Fact[];
    columns?: 1 | 2;
    weight?: "heavy" | "light";
}
/** Label on the left, value on the right, a line each. */
export declare function Facts({ items, columns, weight, className, ...rest }: FactsProps): import("react").JSX.Element;
export interface SeparatorProps extends HTMLAttributes<HTMLHRElement> {
    weight?: "hair" | "heavy" | "emphasis";
    space?: "none" | "sm" | "md";
    orientation?: "horizontal" | "vertical";
    /** It only decorates: hide it from screen readers. */
    decorative?: boolean;
}
export declare function Separator({ weight, space, orientation, decorative, className, ...rest }: SeparatorProps): import("react").JSX.Element;
/** A change of subject inside reading text: a short ink rule. */
export declare const SectionBreak: ({ className }: {
    className?: string;
}) => import("react").JSX.Element;
export interface KbdProps extends HTMLAttributes<HTMLElement> {
    keys?: string[];
}
export declare function Kbd({ keys, className, children, ...rest }: KbdProps): import("react").JSX.Element;
export {};
