import "ui-baseline/css/text.css";
import type { ComponentPropsWithoutRef, HTMLAttributes, ReactNode } from "react";
import { cx } from "../lib/cx.js";

export type HeadingSize = "hero" | "page" | "section" | "sub" | "card";
export type HeadingTag = "h1" | "h2" | "h3" | "h4" | "h5" | "h6" | "p" | "span";
/** The tag each size gets when you don't say. Pass `as` to fit the page's outline. */
const headingTag: Record<HeadingSize, HeadingTag> = { hero: "h1", page: "h1", section: "h2", sub: "h3", card: "h3" };

export interface HeadingProps extends HTMLAttributes<HTMLHeadingElement> {
  /** The job it does, which sets its size: hero 32, page 26, section 21, sub 17, card 15. */
  size?: HeadingSize;
  as?: HeadingTag;
}
export function Heading({ size = "section", as, className, ...rest }: HeadingProps) {
  const Tag = as ?? headingTag[size];
  return <Tag className={cx("ub-heading", className)} data-size={size} {...rest} />;
}

type P = HTMLAttributes<HTMLParagraphElement>;
/** The topic a story belongs to, above its title. Leave it out if it would repeat the title. */
export function Kicker({ href, className, children, ...rest }: P & { href?: string }) {
  return <p className={cx("ub-kicker", className)} {...rest}>{href ? <a href={href}>{children}</a> : children}</p>;
}
/** One or two sentences under a title. */
export const Dek = ({ className, ...rest }: P) => <p className={cx("ub-dek", className)} {...rest} />;
/** The opening paragraph, a step larger than the text after it. */
export const Lede = ({ className, ...rest }: P) => <p className={cx("ub-lede", className)} {...rest} />;

export interface MetaProps extends HTMLAttributes<HTMLDivElement> { items?: ReactNode[] }
/** Date, author, length, with a dot between. Give `items`, or one element per child. */
export function Meta({ items, className, children, ...rest }: MetaProps) {
  return <div className={cx("ub-meta", className)} {...rest}>{items?.map((it, i) => <span key={i}>{it}</span>)}{children}</div>;
}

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
export function TitleBlock({ title, kicker, kickerHref, dek, meta, size = "page", as, className, children, ...rest }: TitleBlockProps) {
  return (
    <header className={cx("ub-title-block", className)} data-size={size} {...rest}>
      {kicker && <Kicker href={kickerHref}>{kicker}</Kicker>}
      <Heading size={size} as={as}>{title}</Heading>
      {dek && <Dek>{dek}</Dek>}
      {meta && <Meta items={meta} />}
      {children}
    </header>
  );
}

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
export function SectionLabel({ as: Tag = "h2", weight = "heavy", note, href, linkText, className, children, ...rest }: SectionLabelProps) {
  return (
    <div className={cx("ub-section-label", className)} data-weight={weight === "light" ? "light" : undefined} {...rest}>
      <Tag>{children}</Tag>
      {note && <span className="ub-section-label-note">{note}</span>}
      {href && <a className="ub-section-label-link" href={href}>{linkText}</a>}
    </div>
  );
}

export interface ProseProps extends HTMLAttributes<HTMLDivElement> { size?: "sm" | "md"; dropcap?: boolean }
/** Long reading text. Styles the plain HTML inside it (Markdown output, say) and leaves components alone. */
export function Prose({ size = "md", dropcap, className, ...rest }: ProseProps) {
  return <div className={cx("ub-prose", className)} data-size={size === "sm" ? "sm" : undefined} data-dropcap={dropcap ? "" : undefined} {...rest} />;
}

export interface ListProps extends HTMLAttributes<HTMLUListElement | HTMLOListElement> {
  items?: ReactNode[];
  ordered?: boolean;
  /** ruled: a hairline under each item. none: no marker. */
  marker?: "auto" | "none" | "ruled";
}
export function List({ items, ordered, marker = "auto", className, children, ...rest }: ListProps) {
  const Tag = ordered ? "ol" : "ul";
  return (
    // list-style: none takes the list role away in Safari, so say it
    <Tag className={cx("ub-list", className)} data-marker={marker === "auto" ? undefined : marker} role={marker === "auto" ? undefined : "list"} {...(rest as object)}>
      {items?.map((it, i) => <li key={i}>{it}</li>)}{children}
    </Tag>
  );
}

export interface Topic { title: ReactNode; meta?: ReactNode; href?: string }
/** Numbered themes: "Five things to know", or the latest stories in a rail. */
export function TopicList({ items, className, ...rest }: Omit<ComponentPropsWithoutRef<"ol">, "children"> & { items: Topic[] }) {
  return (
    <ol className={cx("ub-topic-list", className)} role="list" {...rest}>
      {items.map((t, i) => (
        <li key={i}><div>
          {t.href ? <a className="ub-topic-title" href={t.href}>{t.title}</a> : <span className="ub-topic-title">{t.title}</span>}
          {t.meta && <span className="ub-topic-meta">{t.meta}</span>}
        </div></li>
      ))}
    </ol>
  );
}

/** A run of items inside a sentence: "a, b and c". The commas are drawn in CSS. Spans, because a <ul> would end the paragraph it is in. */
export function InlineList({ items, className }: { items: ReactNode[]; className?: string }) {
  return <span className={cx("ub-inline-list", className)} role="list">{items.map((it, i) => <span key={i} role="listitem">{it}</span>)}</span>;
}

export interface Fact { label: ReactNode; value: ReactNode; note?: ReactNode }
export interface FactsProps extends Omit<HTMLAttributes<HTMLDListElement>, "children"> { items: Fact[]; columns?: 1 | 2; weight?: "heavy" | "light" }
/** Label on the left, value on the right, a line each. */
export function Facts({ items, columns = 1, weight = "heavy", className, ...rest }: FactsProps) {
  return (
    <dl className={cx("ub-facts", className)} data-columns={columns === 2 ? 2 : undefined} data-weight={weight === "light" ? "light" : undefined} {...rest}>
      {items.map((f, i) => <div key={i}><dt>{f.label}</dt><dd>{f.value}</dd>{f.note && <dd className="ub-facts-note">{f.note}</dd>}</div>)}
    </dl>
  );
}

export interface SeparatorProps extends HTMLAttributes<HTMLHRElement> {
  weight?: "hair" | "heavy" | "emphasis";
  space?: "none" | "sm" | "md";
  orientation?: "horizontal" | "vertical";
  /** It only decorates: hide it from screen readers. */
  decorative?: boolean;
}
export function Separator({ weight = "hair", space = "md", orientation = "horizontal", decorative, className, ...rest }: SeparatorProps) {
  const vertical = orientation === "vertical";
  return <hr className={cx("ub-rule", className)} data-weight={weight === "hair" ? undefined : weight} data-space={space === "md" ? undefined : space}
    data-orientation={vertical ? "vertical" : undefined} aria-orientation={vertical && !decorative ? "vertical" : undefined} aria-hidden={decorative || undefined} {...rest} />;
}
/** A change of subject inside reading text: a short ink rule. */
export const SectionBreak = ({ className }: { className?: string }) => <hr className={cx("ub-section-break", className)} />;

export interface KbdProps extends HTMLAttributes<HTMLElement> { /** Keys pressed together: ["Ctrl", "K"]. */ keys?: string[] }
export function Kbd({ keys, className, children, ...rest }: KbdProps) {
  if (!keys) return <kbd className={cx("ub-kbd", className)} {...rest}>{children}</kbd>;
  return <kbd className={cx("ub-keys", className)} {...rest}>{keys.map((k) => <kbd key={k} className="ub-kbd">{k}</kbd>)}</kbd>;
}
