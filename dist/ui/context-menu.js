import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { ContextMenu as Base } from "@base-ui/react/context-menu";
import { useRef } from "react";
import { cx } from "../lib/cx.js";
import { MenuEntries, MenuPopup } from "./dropdown-menu.js";
/** Commands on right-click, or by holding a finger down. A shortcut for people who look for one: every command here needs a visible home as well. */
export function ContextMenu({ items, children, className }) {
    const from = useRef(null);
    return (_jsxs(Base.Root, { children: [_jsx(Base.Trigger, { ref: from, className: cx("ub-context-area", className), children: children }), _jsx(MenuPopup, { from: from, context: true, children: _jsx(MenuEntries, { items: items }) })] }));
}
