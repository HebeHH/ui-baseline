import "ui-baseline/css/chart.css";
import { series } from "../lib/chart-theme.js";
import { formatter, type FormatSpec } from "../lib/format.js";
import { cx } from "../lib/cx.js";
import { spark, sparkText } from "./spark.js";

export interface SparklineProps {
  values: (number | null)[];
  /** What it shows: "Health spending, 2018 to 2026". Read aloud with the first and last figure. */
  label: string;
  format?: FormatSpec;
  /** Colour slot, 0 to 7. */
  color?: number;
  height?: number;
  zero?: boolean;
  /** A dot on the latest figure. Default true. */
  end?: boolean;
  className?: string;
}
/** The shape of a trend in a line of text, a card or a table cell. No axes, no hover: put the figure beside it. As wide as its box. */
export function Sparkline({ values, label, format, color = 0, height = 28, zero, end = true, className }: SparklineProps) {
  const s = spark(values, { height, zero });
  return (
    <svg className={cx("ub-sparkline ub-chart-svg", className)} height={height} role="img" aria-label={sparkText(values, label, formatter(format))}>
      <svg className="ub-chart-stretch" viewBox={s.viewBox} preserveAspectRatio="none"><path className="ub-series-line" d={s.d} style={{ stroke: series(color) }} /></svg>
      {end && s.end && <circle className="ub-dot" cx={s.end.cx} cy={s.end.cy} r={3} style={{ fill: series(color) }} />}
    </svg>
  );
}
