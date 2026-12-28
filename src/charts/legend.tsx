import "ui-baseline/css/legend.css";
import "ui-baseline/css/card.css";
import type { CSSProperties } from "react";
import { cx } from "../lib/cx.js";
import { formatter, type FormatSpec } from "../lib/format.js";
import { useValue, type Persist } from "../state/index.js";
import { Icon } from "../ui/icon.js";
import { useMounted } from "./use-size.js";

export interface LegendItem {
  id: string;
  label?: string;
  /** A colour value: series(i) or fill(i) from lib/chart-theme. */
  color: string;
  /** Number shown at the end of the row in the list and overlay layouts. */
  value?: number;
  /** box for areas and bars, line for lines, dot for points, ring for the hollow end of a range. */
  shape?: "box" | "line" | "dot" | "ring";
}
export interface LegendProps {
  items: LegendItem[];
  /** row: a wrapping line above a simple chart. list: one per line beside it, with values. overlay: a folding card over the plot's corner, for 7 or more. */
  layout?: "row" | "list" | "overlay";
  title?: string;
  format?: FormatSpec;
  /**
   * What pressing an item does. "hide" keeps a list of hidden ids, "highlight" keeps one id or null.
   * With `bind`, a chart that names the same store (`bindHidden` or `bind`) follows. Default: hide when bound, else nothing.
   */
  action?: "hide" | "highlight" | "none";
  value?: string[] | string | null;
  defaultValue?: string[] | string | null;
  onValueChange?: (value: string[] | string | null) => void;
  bind?: string;
  persist?: Persist;
  /** Overlay only: start open. Default true. */
  open?: boolean;
  className?: string;
}

/** One legend for every chart. Without JavaScript the items are plain text; with it they can be pressed. */
export function Legend({ items, layout = "row", title, format, action, value, defaultValue, onValueChange, bind, persist, open = true, className }: LegendProps) {
  const mounted = useMounted();
  const does = action ?? (bind || onValueChange ? "hide" : "none");
  const [current, set] = useValue<string[] | string | null>({ value, defaultValue, onValueChange, bind, persist }, does === "hide" ? [] : null);
  const list = Array.isArray(current) ? current : current ? [current] : [];
  const fmt = formatter(format);
  const press = (id: string) => {
    if (does === "highlight") return set(list.includes(id) ? null : id);
    const next = list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
    // hiding the last one would leave an empty chart, so it brings them all back
    set(items.every((it) => next.includes(it.id)) ? [] : next);
  };
  const rows = items.map((it) => {
    const inner = (
      <>
        <span className="ub-swatch" data-shape={it.shape === "box" ? undefined : it.shape} style={{ "--swatch": it.color } as CSSProperties} />
        <span className="ub-legend-label">{it.label ?? it.id}</span>
        {it.value !== undefined && <span className="ub-legend-value">{fmt(it.value)}</span>}
      </>
    );
    if (does === "none" || !mounted) return <li key={it.id}><span className="ub-legend-item">{inner}</span></li>;
    const on = list.includes(it.id);
    return <li key={it.id}><button type="button" className="ub-legend-item" aria-pressed={does === "hide" ? !on : on} title={does === "hide" ? (on ? "Show" : "Hide") : undefined} onClick={() => press(it.id)}>{inner}</button></li>;
  });
  const attrs = { "data-layout": layout, "data-action": does === "none" ? undefined : does };
  if (layout === "overlay") {
    return (
      <details className={cx("ub-legend", className)} {...attrs} open={open}>
        <summary>{title ?? "Key"}<Icon name="chevron-down" size="sm" /></summary>
        <ul className="ub-legend-items">{rows}</ul>
      </details>
    );
  }
  return (
    <div className={cx("ub-legend", className)} {...attrs}>
      {title && <span className="ub-legend-title">{title}</span>}
      <ul className="ub-legend-items" aria-label={title ?? "Key"}>{rows}</ul>
    </div>
  );
}
