import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import "ui-baseline/css/card.css";
import { cx } from "../lib/cx.js";
import { change as asChange, formatter } from "../lib/format.js";
import { Heading, Kicker } from "./text.js";
export function Card({ variant = "panel", pad = "normal", as: Tag = "article", title, titleAs, href, kicker, description, media, actions, footer, className, children, ...rest }) {
    const hasTitles = title != null || kicker != null || description != null;
    return (_jsxs(Tag, { className: cx("ub-card", className), "data-variant": variant, "data-pad": pad === "normal" ? undefined : pad, ...rest, children: [media && _jsx("div", { className: "ub-card-media", children: media }), (hasTitles || actions) && (_jsxs("div", { className: "ub-card-header", children: [hasTitles && (_jsxs("div", { className: "ub-card-titles", children: [kicker && _jsx(Kicker, { children: kicker }), title != null && _jsx(Heading, { size: "card", as: titleAs, children: href ? _jsx("a", { className: "ub-card-link", href: href, children: title }) : title }), description && _jsx("p", { className: "ub-card-description", children: description })] })), actions && _jsx("div", { className: "ub-card-actions", children: actions })] })), children && _jsx("div", { className: "ub-card-body", children: children }), footer && _jsx("div", { className: "ub-card-footer", children: footer })] }));
}
/** A change with its sign, coloured only when `good` says which way is good. */
export function Delta({ value, good, digits = 1, className }) {
    const text = typeof value === "number" ? asChange(value, digits) : value;
    const dir = /^\s*[+]/.test(text) ? "up" : /^\s*[−-]/.test(text) ? "down" : "flat";
    const sense = good && dir !== "flat" ? (dir === good ? "good" : "bad") : undefined;
    return _jsx("span", { className: cx("ub-delta", className), "data-dir": dir, "data-sense": sense, children: text });
}
/** A key figure: label, figure, unit, and its change with the period it covers. */
export function Stat({ label, value, format, unit, change, basis, good, note, size = "md", emphasis, className, children, ...rest }) {
    return (_jsxs("div", { className: cx("ub-stat", className), "data-size": size, "data-emphasis": emphasis ? "" : undefined, ...rest, children: [_jsx("p", { className: "ub-stat-label", children: label }), _jsxs("div", { className: "ub-stat-figure", children: [_jsxs("p", { className: "ub-stat-value", children: [typeof value === "number" ? formatter(format)(value) : value, unit && _jsx("small", { children: unit })] }), children && _jsx("div", { className: "ub-stat-chart", children: children })] }), change !== undefined && _jsxs("p", { className: "ub-stat-change", children: [_jsx(Delta, { value: change, good: good }), basis && _jsxs(_Fragment, { children: [" ", basis] })] }), note && _jsx("p", { className: "ub-stat-note", children: note })] }));
}
/** Figures in a ruled row, the first one leading. With children, give the lead Stat size="lg" yourself. */
export function StatRow({ items, lead = true, className, children, ...rest }) {
    return (_jsx("div", { className: cx("ub-stat-row", className), "data-lead": lead ? "" : undefined, ...rest, children: _jsxs("div", { className: "ub-stat-row-items", children: [items?.map((s, i) => _jsx(Stat, { ...s, size: lead && i === 0 ? "lg" : "md" }, i)), children] }) }));
}
