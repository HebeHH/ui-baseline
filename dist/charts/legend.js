import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import "ui-baseline/css/legend.css";
import "ui-baseline/css/card.css";
import { cx } from "../lib/cx.js";
import { formatter } from "../lib/format.js";
import { useValue } from "../state/index.js";
import { Icon } from "../ui/icon.js";
import { useMounted } from "./use-size.js";
/** One legend for every chart. Without JavaScript the items are plain text; with it they can be pressed. */
export function Legend({ items, layout = "row", title, format, action, value, defaultValue, onValueChange, bind, persist, open = true, className }) {
    const mounted = useMounted();
    const does = action ?? (bind || onValueChange ? "hide" : "none");
    const [current, set] = useValue({ value, defaultValue, onValueChange, bind, persist }, does === "hide" ? [] : null);
    const list = Array.isArray(current) ? current : current ? [current] : [];
    const fmt = formatter(format);
    const press = (id) => {
        if (does === "highlight")
            return set(list.includes(id) ? null : id);
        const next = list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
        // hiding the last one would leave an empty chart, so it brings them all back
        set(items.every((it) => next.includes(it.id)) ? [] : next);
    };
    const rows = items.map((it) => {
        const inner = (_jsxs(_Fragment, { children: [_jsx("span", { className: "ub-swatch", "data-shape": it.shape === "box" ? undefined : it.shape, style: { "--swatch": it.color } }), _jsx("span", { className: "ub-legend-label", children: it.label ?? it.id }), it.value !== undefined && _jsx("span", { className: "ub-legend-value", children: fmt(it.value) })] }));
        if (does === "none" || !mounted)
            return _jsx("li", { children: _jsx("span", { className: "ub-legend-item", children: inner }) }, it.id);
        const on = list.includes(it.id);
        return _jsx("li", { children: _jsx("button", { type: "button", className: "ub-legend-item", "aria-pressed": does === "hide" ? !on : on, title: does === "hide" ? (on ? "Show" : "Hide") : undefined, onClick: () => press(it.id), children: inner }) }, it.id);
    });
    const attrs = { "data-layout": layout, "data-action": does === "none" ? undefined : does };
    if (layout === "overlay") {
        return (_jsxs("details", { className: cx("ub-legend", className), ...attrs, open: open, children: [_jsxs("summary", { children: [title ?? "Key", _jsx(Icon, { name: "chevron-down", size: "sm" })] }), _jsx("ul", { className: "ub-legend-items", children: rows })] }));
    }
    return (_jsxs("div", { className: cx("ub-legend", className), ...attrs, children: [title && _jsx("span", { className: "ub-legend-title", children: title }), _jsx("ul", { className: "ub-legend-items", "aria-label": title ?? "Key", children: rows })] }));
}
