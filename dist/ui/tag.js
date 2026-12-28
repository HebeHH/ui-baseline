import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import "ui-baseline/css/card.css";
import { series as seriesColor } from "../lib/chart-theme.js";
import { cx } from "../lib/cx.js";
import { useValue } from "../state/index.js";
import { Icon } from "./icon.js";
/** The small colour key beside a name. Decorative: the name does the talking. */
export function Swatch({ series, color, shape = "square", className, style, ...rest }) {
    const swatch = color ?? (series === undefined ? undefined : seriesColor(series));
    return _jsx("span", { "aria-hidden": "true", className: cx("ub-swatch", className), "data-shape": shape === "square" ? undefined : shape, style: { "--swatch": swatch, ...style }, ...rest });
}
/** A static label: what kind of thing this is, or its status. */
export function Tag({ tone = "neutral", icon, series, className, children, ...rest }) {
    return (_jsxs("span", { className: cx("ub-tag", className), "data-tone": tone === "neutral" ? undefined : tone, ...rest, children: [icon && _jsx(Icon, { name: icon, size: "sm" }), series !== undefined && _jsx(Swatch, { series: series }), children] }));
}
/** A filter you press on and off. Share its value with other islands through `bind`. */
export function Chip({ href, current, series, count, disabled, className, children, ...value }) {
    const [on, setOn] = useValue(value, false);
    const inner = _jsxs(_Fragment, { children: [series !== undefined && _jsx(Swatch, { series: series }), children, count !== undefined && _jsx("span", { className: "ub-chip-count", children: count })] });
    if (href !== undefined)
        return _jsx("a", { className: cx("ub-chip", className), href: href, "aria-current": current || undefined, children: inner });
    return _jsx("button", { type: "button", className: cx("ub-chip", className), "aria-pressed": on, disabled: disabled, onClick: () => setOn(!on), children: inner });
}
/** Chips that filter the same thing. */
export const ChipRow = ({ label, className, children }) => _jsx("div", { role: "group", "aria-label": label, className: cx("ub-chip-row", className), children: children });
