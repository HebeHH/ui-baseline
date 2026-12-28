import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import "ui-baseline/css/feedback.css";
import { cx } from "../lib/cx.js";
import { Icon } from "./icon.js";
/** The shape of what is coming, so the page doesn't jump when it does. */
export function Skeleton({ shape = "text", lines = 1, width, height, label, className }) {
    const style = { "--skeleton-width": width, "--skeleton-height": height };
    const bar = (key) => _jsx("span", { className: cx("ub-skeleton", lines === 1 && className), "data-shape": shape === "text" ? undefined : shape, style: style, "aria-hidden": "true" }, key);
    return (_jsxs(_Fragment, { children: [label && _jsx("span", { className: "ub-sr-only", role: "status", children: label }), lines > 1 ? _jsx("span", { className: cx("ub-skeleton-lines", className), children: Array.from({ length: lines }, (_, i) => bar(i)) }) : bar()] }));
}
/** Waiting, with no idea how long. The words are always there; `hideLabel` keeps them for screen readers only. */
export function Spinner({ label = "Loading", hideLabel, size = "md", className }) {
    return _jsx("span", { role: "status", className: cx("ub-spinner", className), "data-size": size, children: _jsx("span", { className: hideLabel ? "ub-sr-only" : undefined, children: label }) });
}
/** How far along a job is. For a share of a total, use Meter. */
export function Progress({ label, value, max = 100, valueText, className, ...rest }) {
    const known = value !== undefined;
    const pct = known ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
    const text = valueText ?? (known ? `${Math.round(pct)}%` : undefined);
    return (_jsxs("div", { className: cx("ub-progress", className), "data-indeterminate": known ? undefined : "", ...rest, children: [_jsx("span", { "aria-hidden": "true", children: label }), text && _jsx("span", { className: "ub-progress-value", "aria-hidden": "true", children: text }), _jsx("div", { className: "ub-progress-track", role: "progressbar", "aria-label": label, "aria-valuemin": known ? 0 : undefined, "aria-valuemax": known ? max : undefined, "aria-valuenow": value, "aria-valuetext": valueText, children: _jsx("div", { className: "ub-progress-fill", style: known ? { "--value": `${pct}%` } : undefined }) })] }));
}
/** Why there is nothing here, and what to do about it. */
export function Empty({ title, icon, actions, size = "md", className, children, ...rest }) {
    return (_jsxs("div", { className: cx("ub-empty", className), "data-size": size === "sm" ? "sm" : undefined, ...rest, children: [icon && _jsx("span", { className: "ub-empty-icon", children: _jsx(Icon, { name: icon }) }), _jsx("p", { className: "ub-empty-title", children: title }), children && _jsx("div", { className: "ub-empty-body", children: children }), actions && _jsx("div", { className: "ub-empty-actions", children: actions })] }));
}
