import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import "ui-baseline/css/alert.css";
import { cx } from "../lib/cx.js";
import { Icon } from "./icon.js";
const tones = {
    info: { icon: "info", word: "Note" }, success: { icon: "success", word: "Done" }, warning: { icon: "warning", word: "Warning" }, error: { icon: "error", word: "Error" },
};
/** Something to know before going on. For an aside in reading text, use Callout. */
export function Alert({ tone = "info", title, icon, actions, live, className, children, ...rest }) {
    return (_jsxs("div", { className: cx("ub-alert", className), "data-tone": tone, role: live ? (tone === "error" ? "alert" : "status") : undefined, ...rest, children: [_jsx("span", { className: "ub-alert-icon", children: _jsx(Icon, { name: icon ?? tones[tone].icon, label: tones[tone].word }) }), _jsxs("div", { className: "ub-alert-main", children: [_jsxs("div", { className: "ub-alert-body", children: [title && _jsx("p", { className: "ub-alert-title", children: title }), children] }), actions && _jsx("div", { className: "ub-alert-actions", children: actions })] })] }));
}
/** An aside in reading text: a definition, a method note, a revision. */
export function Callout({ title, tone = "note", boxed, className, children, ...rest }) {
    return (_jsxs("div", { role: "note", className: cx("ub-callout", className), "data-tone": tone === "note" ? undefined : tone, "data-boxed": boxed ? "" : undefined, ...rest, children: [title && _jsx("p", { className: "ub-callout-title", children: title }), _jsx("div", { children: children })] }));
}
