import "ui-baseline/css/item.css";
import type { HTMLAttributes, ReactNode } from "react";
import { cx } from "../lib/cx.js";

export interface ItemProps extends Omit<HTMLAttributes<HTMLElement>, "title"> {
  title: ReactNode;
  description?: ReactNode;
  /** Left: an icon, an avatar, a swatch, a thumbnail. */
  media?: ReactNode;
  /** Right, in figures: an amount, a date, a size. Drops under the text when the row is narrow. */
  meta?: ReactNode;
  /** Far right: buttons. */
  actions?: ReactNode;
  /** Makes the whole row a link, named by its title. */
  href?: string;
  /** The one you are on. */
  current?: boolean;
  size?: "sm" | "md";
  variant?: "plain" | "boxed";
  /** li inside an ItemGroup, div on its own. */
  as?: "li" | "div";
}
/** One row that stands for one thing: a ministry, a file, a source. */
export function Item({ title, description, media, meta, actions, href, current, size = "md", variant = "plain", as: Tag = "li", className, children, ...rest }: ItemProps) {
  return (
    <Tag className={cx("ub-item", className)} data-size={size === "sm" ? "sm" : undefined} data-variant={variant === "boxed" ? "boxed" : undefined} data-current={current ? "" : undefined} {...(rest as object)}>
      {media && <div className="ub-item-media">{media}</div>}
      <div className="ub-item-main">
        <div className="ub-item-body">
          <div className="ub-item-title">{href ? <a className="ub-item-link" href={href} aria-current={current || undefined}>{title}</a> : title}</div>
          {description && <div className="ub-item-description">{description}</div>}
          {children}
        </div>
        {meta && <div className="ub-item-meta">{meta}</div>}
      </div>
      {actions && <div className="ub-item-actions">{actions}</div>}
    </Tag>
  );
}

export interface ItemGroupProps extends HTMLAttributes<HTMLUListElement> {
  items?: Omit<ItemProps, "as">[];
  /** No line above the first row, for a group straight under a SectionLabel. */
  flush?: boolean;
}
export function ItemGroup({ items, flush, className, children, ...rest }: ItemGroupProps) {
  return <ul className={cx("ub-item-group", className)} role="list" data-flush={flush ? "" : undefined} {...rest}>{items?.map((it, i) => <Item key={i} {...it} />)}{children}</ul>;
}
