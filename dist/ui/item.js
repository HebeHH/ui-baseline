import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import "ui-baseline/css/item.css";
import { cx } from "../lib/cx.js";
/** One row that stands for one thing: a ministry, a file, a source. */
export function Item({ title, description, media, meta, actions, href, current, size = "md", variant = "plain", as: Tag = "li", className, children, ...rest }) {
    return (_jsxs(Tag, { className: cx("ub-item", className), "data-size": size === "sm" ? "sm" : undefined, "data-variant": variant === "boxed" ? "boxed" : undefined, "data-current": current ? "" : undefined, ...rest, children: [media && _jsx("div", { className: "ub-item-media", children: media }), _jsxs("div", { className: "ub-item-main", children: [_jsxs("div", { className: "ub-item-body", children: [_jsx("div", { className: "ub-item-title", children: href ? _jsx("a", { className: "ub-item-link", href: href, "aria-current": current || undefined, children: title }) : title }), description && _jsx("div", { className: "ub-item-description", children: description }), children] }), meta && _jsx("div", { className: "ub-item-meta", children: meta })] }), actions && _jsx("div", { className: "ub-item-actions", children: actions })] }));
}
export function ItemGroup({ items, flush, className, children, ...rest }) {
    return _jsxs("ul", { className: cx("ub-item-group", className), role: "list", "data-flush": flush ? "" : undefined, ...rest, children: [items?.map((it, i) => _jsx(Item, { ...it }, i)), children] });
}
