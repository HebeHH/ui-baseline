import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import "ui-baseline/css/chart.css";
import { series } from "../lib/chart-theme.js";
import { formatter } from "../lib/format.js";
import { cx } from "../lib/cx.js";
import { spark, sparkText } from "./spark.js";
/** The shape of a trend in a line of text, a card or a table cell. No axes, no hover: put the figure beside it. As wide as its box. */
export function Sparkline({ values, label, format, color = 0, height = 28, zero, end = true, className }) {
    const s = spark(values, { height, zero });
    return (_jsxs("svg", { className: cx("ub-sparkline ub-chart-svg", className), height: height, role: "img", "aria-label": sparkText(values, label, formatter(format)), children: [_jsx("svg", { className: "ub-chart-stretch", viewBox: s.viewBox, preserveAspectRatio: "none", children: _jsx("path", { className: "ub-series-line", d: s.d, style: { stroke: series(color) } }) }), end && s.end && _jsx("circle", { className: "ub-dot", cx: s.end.cx, cy: s.end.cy, r: 3, style: { fill: series(color) } })] }));
}
