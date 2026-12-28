import { jsx as _jsx } from "react/jsx-runtime";
import "ui-baseline/css/reset.css";
import { cx } from "../lib/cx.js";
import { iconPaths } from "../lib/icons.js";
/** An inline icon. Its stroke weight and line caps come from the look. */
export function Icon({ name, size = "md", label, className, ...rest }) {
    return (_jsx("svg", { viewBox: "0 0 24 24", className: cx("ub-icon", className), "data-size": size === "sm" ? "sm" : undefined, role: label ? "img" : undefined, "aria-label": label, "aria-hidden": label ? undefined : true, ...rest, children: _jsx("path", { d: iconPaths[name] }) }));
}
