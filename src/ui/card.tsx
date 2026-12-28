import "ui-baseline/css/card.css";
import type { HTMLAttributes, ReactNode } from "react";
import { cx } from "../lib/cx.js";
import { change as asChange, formatter, type FormatSpec } from "../lib/format.js";
import { Heading, Kicker, type HeadingTag } from "./text.js";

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
export function Card({ variant = "panel", pad = "normal", as: Tag = "article", title, titleAs, href, kicker, description, media, actions, footer, className, children, ...rest }: CardProps) {
  const hasTitles = title != null || kicker != null || description != null;
  return (
    <Tag className={cx("ub-card", className)} data-variant={variant} data-pad={pad === "normal" ? undefined : pad} {...(rest as object)}>
      {media && <div className="ub-card-media">{media}</div>}
      {(hasTitles || actions) && (
        <div className="ub-card-header">
          {hasTitles && (
            <div className="ub-card-titles">
              {kicker && <Kicker>{kicker}</Kicker>}
              {title != null && <Heading size="card" as={titleAs}>{href ? <a className="ub-card-link" href={href}>{title}</a> : title}</Heading>}
              {description && <p className="ub-card-description">{description}</p>}
            </div>
          )}
          {actions && <div className="ub-card-actions">{actions}</div>}
        </div>
      )}
      {children && <div className="ub-card-body">{children}</div>}
      {footer && <div className="ub-card-footer">{footer}</div>}
    </Tag>
  );
}

export interface DeltaProps {
  /** A ratio (0.042 is +4.2%), or words you have written yourself ("−S$0.3bn"). */
  value: number | string;
  /** Which way is good. Leave it out when neither is: more spending is not good or bad by itself. */
  good?: "up" | "down";
  digits?: number;
  className?: string;
}
/** A change with its sign, coloured only when `good` says which way is good. */
export function Delta({ value, good, digits = 1, className }: DeltaProps) {
  const text = typeof value === "number" ? asChange(value, digits) : value;
  const dir = /^\s*[+]/.test(text) ? "up" : /^\s*[−-]/.test(text) ? "down" : "flat";
  const sense = good && dir !== "flat" ? (dir === good ? "good" : "bad") : undefined;
  return <span className={cx("ub-delta", className)} data-dir={dir} data-sense={sense}>{text}</span>;
}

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
export function Stat({ label, value, format, unit, change, basis, good, note, size = "md", emphasis, className, children, ...rest }: StatProps) {
  return (
    <div className={cx("ub-stat", className)} data-size={size} data-emphasis={emphasis ? "" : undefined} {...rest}>
      <p className="ub-stat-label">{label}</p>
      <div className="ub-stat-figure">
        <p className="ub-stat-value">{typeof value === "number" ? formatter(format)(value) : value}{unit && <small>{unit}</small>}</p>
        {children && <div className="ub-stat-chart">{children}</div>}
      </div>
      {change !== undefined && <p className="ub-stat-change"><Delta value={change} good={good} />{basis && <> {basis}</>}</p>}
      {note && <p className="ub-stat-note">{note}</p>}
    </div>
  );
}

export interface StatRowProps extends HTMLAttributes<HTMLDivElement> {
  items?: Omit<StatProps, "size">[];
  /** The first figure is larger and the rest follow. On unless you turn it off. */
  lead?: boolean;
}
/** Figures in a ruled row, the first one leading. With children, give the lead Stat size="lg" yourself. */
export function StatRow({ items, lead = true, className, children, ...rest }: StatRowProps) {
  return (
    <div className={cx("ub-stat-row", className)} data-lead={lead ? "" : undefined} {...rest}>
      <div className="ub-stat-row-items">
        {items?.map((s, i) => <Stat key={i} {...s} size={lead && i === 0 ? "lg" : "md"} />)}{children}
      </div>
    </div>
  );
}
