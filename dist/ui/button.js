import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import "ui-baseline/css/button.css";
import { cx } from "../lib/cx.js";
import { Icon } from "./icon.js";
/** A button, or a link that looks like one when it has an href. */
export function Button({ variant = "default", size = "md", icon, iconEnd, busy, className, children, ...rest }) {
    const shared = { className: cx("ub-btn", className), "data-variant": variant, "data-size": size, "aria-busy": busy || undefined };
    const inner = _jsxs(_Fragment, { children: [icon && _jsx(Icon, { name: icon }), children, iconEnd && _jsx(Icon, { name: iconEnd })] });
    if (rest.href !== undefined)
        return _jsx("a", { ...shared, ...rest, children: inner });
    return _jsx("button", { type: "button", ...shared, ...rest, children: inner });
}
/** A square button with only an icon. */
export function IconButton({ icon, label, variant = "ghost", size = "md", className, ...rest }) {
    return (_jsx("button", { type: "button", className: cx("ub-btn", className), "data-variant": variant, "data-size": size, "data-icon-only": "", "aria-label": label, title: label, ...rest, children: _jsx(Icon, { name: icon }) }));
}
/** Commands that belong together, spaced or joined into one strip. */
export function ButtonGroup({ joined, className, children, label }) {
    return _jsx("div", { role: "group", "aria-label": label, className: cx(joined ? "ub-btn-group" : "ub-btn-row", className), children: children });
}
