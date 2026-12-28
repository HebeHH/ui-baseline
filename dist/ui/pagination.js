import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import "ui-baseline/css/table.css";
import { Fragment } from "react";
import { cx } from "../lib/cx.js";
import { useValue } from "../state/index.js";
import { Icon } from "./icon.js";
/** Which numbers to show: always the same count, so Next doesn't move as you click through. null is a gap. */
export function pageItems(page, count) {
    if (count <= 7)
        return Array.from({ length: count }, (_, i) => i + 1);
    if (page <= 4)
        return [1, 2, 3, 4, 5, null, count];
    if (page >= count - 3)
        return [1, null, count - 4, count - 3, count - 2, count - 1, count];
    return [1, null, page - 1, page, page + 1, null, count];
}
/** Page numbers with Previous and Next. For pages built ahead of time, use astro/Pagination.astro. */
export function Pagination(props) {
    const { count, href, label = "Pages", className } = props;
    const [value, set] = useValue(props, 1);
    const page = Math.max(1, Math.min(count, value));
    const to = (n, name, inner) => {
        const off = n < 1 || n > count;
        const shared = { "aria-label": name, "aria-current": n === page ? "page" : undefined, "aria-disabled": off || undefined };
        return href && !off
            ? _jsx("a", { ...shared, href: href.replaceAll("{value}", String(n)), onClick: (e) => { if (props.onValueChange)
                    e.preventDefault(); set(n); }, children: inner })
            : _jsx("button", { type: "button", ...shared, onClick: () => { if (!off)
                    set(n); }, children: inner });
    };
    if (count < 2)
        return null;
    return (_jsxs("nav", { className: cx("ub-pages", className), "aria-label": label, children: [to(page - 1, "Previous page", _jsx(Icon, { name: "chevron-left" })), pageItems(page, count).map((n, i) => (n === null ? _jsx("span", { "data-gap": "", "aria-hidden": "true", children: "\u2026" }, `gap${i}`) : _jsx(Fragment, { children: to(n, `Page ${n}`, n) }, n))), to(page + 1, "Next page", _jsx(Icon, { name: "chevron-right" }))] }));
}
