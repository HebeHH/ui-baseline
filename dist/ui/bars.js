import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import "ui-baseline/css/bars.css";
import { series as seriesColor } from "../lib/chart-theme.js";
import { cx } from "../lib/cx.js";
import { formatter, share } from "../lib/format.js";
import { useValue } from "../state/index.js";
const pct = (part, whole) => `${whole > 0 ? Math.min(100, Math.max(0, (part / whole) * 100)) : 0}%`;
/** One share of a whole, with its words. The bar repeats the words, so screen readers get only those. */
export function Meter({ label, value, max = 1, valueText, tone = "ink", series, className, style, ...rest }) {
    return (_jsxs("div", { className: cx("ub-meter", className), "data-tone": tone === "ink" ? undefined : tone, style: { "--value": pct(value, max), "--meter-fill": series === undefined ? undefined : seriesColor(series), ...style }, ...rest, children: [_jsx("span", { className: "ub-meter-label", children: label }), _jsx("b", { children: valueText ?? share(value, max) })] }));
}
/** Ranked items, each with a value and a bar. Rows can be links, choose one, or just be read. */
export function BarList({ items, format, max, total, selectable, label, className, ...value }) {
    const [chosen, choose] = useValue(value, null);
    const pick = selectable ?? (value.bind !== undefined || value.defaultValue !== undefined || value.value !== undefined || value.onValueChange !== undefined);
    const full = max ?? Math.max(0, ...items.map((d) => d.value));
    const write = formatter(format);
    return (_jsx("ol", { className: cx("ub-bar-list", className), role: "list", "aria-label": label, "data-shares": total === undefined ? undefined : "", children: items.map((d) => {
            const id = d.id ?? d.label;
            const style = { "--share": pct(d.value, full), "--swatch": d.color ?? (d.series === undefined ? undefined : seriesColor(d.series)) };
            const inner = _jsxs(_Fragment, { children: [_jsx("span", { className: "ub-bar-list-label", children: d.label }), _jsx("span", { className: "ub-bar-list-value", children: write(d.value) }), total !== undefined && _jsx("span", { className: "ub-bar-list-share", children: share(d.value, total) })] });
            return (_jsx("li", { children: d.href !== undefined ? _jsx("a", { href: d.href, style: style, "aria-current": chosen === id || undefined, children: inner })
                    : pick ? _jsx("button", { type: "button", style: style, "aria-pressed": chosen === id, onClick: () => choose(chosen === id ? null : id), children: inner })
                        : _jsx("span", { style: style, children: inner }) }, id));
        }) }));
}
