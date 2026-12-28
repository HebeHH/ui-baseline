import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import "ui-baseline/css/code.css";
import "ui-baseline/css/button.css";
import { useEffect, useRef, useState } from "react";
import { cx } from "../lib/cx.js";
import { Icon } from "./icon.js";
/** Code with a title and a copy button. */
export function CodeBlock({ code, title, lang, wrap, className }) {
    const [state, setState] = useState("idle");
    const timer = useRef(undefined);
    useEffect(() => () => clearTimeout(timer.current), []);
    const copy = async () => {
        try {
            await navigator.clipboard.writeText(code);
            setState("done");
        }
        catch {
            setState("failed");
        }
        clearTimeout(timer.current);
        timer.current = setTimeout(() => setState("idle"), 2000);
    };
    return (_jsxs("div", { className: cx("ub-code", className), "data-wrap": wrap ? "" : undefined, children: [_jsxs("div", { className: "ub-code-bar", children: [title && _jsx("span", { className: "ub-code-title", children: title }), lang && _jsx("span", { className: "ub-code-lang", children: lang }), _jsxs("button", { type: "button", className: "ub-btn ub-code-copy", "data-variant": "ghost", "data-size": "sm", "data-done": state === "done" ? "" : undefined, onClick: copy, children: [_jsx(Icon, { name: "copy", size: "sm" }), _jsx(Icon, { name: "check", size: "sm", "data-done-icon": "" }), _jsx("span", { "aria-live": "polite", children: state === "done" ? "Copied" : state === "failed" ? "Couldn’t copy" : "Copy" })] })] }), _jsx("pre", { className: "ub-code-pre", tabIndex: 0, role: "region", "aria-label": title ?? "Code", children: _jsx("code", { children: code }) })] }));
}
