import "ui-baseline/css/bars.css";
import type { CSSProperties, HTMLAttributes, ReactNode } from "react";
import { series as seriesColor } from "../lib/chart-theme.js";
import { cx } from "../lib/cx.js";
import { formatter, share, type FormatSpec } from "../lib/format.js";
import { useValue, type ValueProps } from "../state/index.js";

const pct = (part: number, whole: number) => `${whole > 0 ? Math.min(100, Math.max(0, (part / whole) * 100)) : 0}%`;

export interface MeterProps extends Omit<HTMLAttributes<HTMLDivElement>, "children"> {
  /** What the share is of: "Of ministry expenditure". */
  label: ReactNode;
  value: number;
  /** The whole. Leave it out when `value` is already a ratio. */
  max?: number;
  /** Words in place of the percentage. */
  valueText?: ReactNode;
  tone?: "ink" | "accent";
  /** Or a chart colour, counting from 0. */
  series?: number;
}
/** One share of a whole, with its words. The bar repeats the words, so screen readers get only those. */
export function Meter({ label, value, max = 1, valueText, tone = "ink", series, className, style, ...rest }: MeterProps) {
  return (
    <div className={cx("ub-meter", className)} data-tone={tone === "ink" ? undefined : tone} style={{ "--value": pct(value, max), "--meter-fill": series === undefined ? undefined : seriesColor(series), ...style } as CSSProperties} {...rest}>
      <span className="ub-meter-label">{label}</span><b>{valueText ?? share(value, max)}</b>
    </div>
  );
}

export interface BarItem {
  /** What `value` and `bind` hold when it is chosen. Default: the label. */
  id?: string;
  label: string;
  value: number;
  href?: string;
  /** A chart colour, counting from 0. */
  series?: number;
  color?: string;
}
export interface BarListProps extends ValueProps<string | null> {
  items: BarItem[];
  format?: FormatSpec;
  /** What a full bar stands for. Default: the largest value. */
  max?: number;
  /** Adds a column with each value's share of this. */
  total?: number;
  /** Rows without an href become buttons that choose one. On by itself when you pass `bind`, `defaultValue` or `onValueChange`. */
  selectable?: boolean;
  label?: string;
  className?: string;
}
/** Ranked items, each with a value and a bar. Rows can be links, choose one, or just be read. */
export function BarList({ items, format, max, total, selectable, label, className, ...value }: BarListProps) {
  const [chosen, choose] = useValue<string | null>(value, null);
  const pick = selectable ?? (value.bind !== undefined || value.defaultValue !== undefined || value.value !== undefined || value.onValueChange !== undefined);
  const full = max ?? Math.max(0, ...items.map((d) => d.value));
  const write = formatter(format);
  return (
    <ol className={cx("ub-bar-list", className)} role="list" aria-label={label} data-shares={total === undefined ? undefined : ""}>
      {items.map((d) => {
        const id = d.id ?? d.label;
        const style = { "--share": pct(d.value, full), "--swatch": d.color ?? (d.series === undefined ? undefined : seriesColor(d.series)) } as CSSProperties;
        const inner = <><span className="ub-bar-list-label">{d.label}</span><span className="ub-bar-list-value">{write(d.value)}</span>{total !== undefined && <span className="ub-bar-list-share">{share(d.value, total)}</span>}</>;
        return (
          <li key={id}>
            {d.href !== undefined ? <a href={d.href} style={style} aria-current={chosen === id || undefined}>{inner}</a>
              : pick ? <button type="button" style={style} aria-pressed={chosen === id} onClick={() => choose(chosen === id ? null : id)}>{inner}</button>
              : <span style={style}>{inner}</span>}
          </li>
        );
      })}
    </ol>
  );
}
