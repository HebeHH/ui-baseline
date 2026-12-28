import "ui-baseline/css/table.css";
import { Fragment, type ReactNode } from "react";
import { cx } from "../lib/cx.js";
import { useValue, type ValueProps } from "../state/index.js";
import { Icon } from "./icon.js";

/** Which numbers to show: always the same count, so Next doesn't move as you click through. null is a gap. */
export function pageItems(page: number, count: number): Array<number | null> {
  if (count <= 7) return Array.from({ length: count }, (_, i) => i + 1);
  if (page <= 4) return [1, 2, 3, 4, 5, null, count];
  if (page >= count - 3) return [1, null, count - 4, count - 3, count - 2, count - 1, count];
  return [1, null, page - 1, page, page + 1, null, count];
}

export interface PaginationProps extends ValueProps<number> {
  /** How many pages there are. */
  count: number;
  /** Real links instead of buttons: "/budget/page/{value}/". */
  href?: string;
  /** What is being paged, for screen readers. */
  label?: string;
  className?: string;
}

/** Page numbers with Previous and Next. For pages built ahead of time, use astro/Pagination.astro. */
export function Pagination(props: PaginationProps) {
  const { count, href, label = "Pages", className } = props;
  const [value, set] = useValue(props, 1);
  const page = Math.max(1, Math.min(count, value));
  const to = (n: number, name: string, inner: ReactNode) => {
    const off = n < 1 || n > count;
    const shared = { "aria-label": name, "aria-current": n === page ? ("page" as const) : undefined, "aria-disabled": off || undefined };
    return href && !off
      ? <a {...shared} href={href.replaceAll("{value}", String(n))} onClick={(e) => { if (props.onValueChange) e.preventDefault(); set(n); }}>{inner}</a>
      : <button type="button" {...shared} onClick={() => { if (!off) set(n); }}>{inner}</button>;
  };
  if (count < 2) return null;
  return (
    <nav className={cx("ub-pages", className)} aria-label={label}>
      {to(page - 1, "Previous page", <Icon name="chevron-left" />)}
      {pageItems(page, count).map((n, i) => (n === null ? <span key={`gap${i}`} data-gap="" aria-hidden="true">…</span> : <Fragment key={n}>{to(n, `Page ${n}`, n)}</Fragment>))}
      {to(page + 1, "Next page", <Icon name="chevron-right" />)}
    </nav>
  );
}
