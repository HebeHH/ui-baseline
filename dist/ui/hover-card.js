import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import "ui-baseline/css/overlay.css";
import { PreviewCard as Base } from "@base-ui/react/preview-card";
import { useRef } from "react";
import { cx } from "../lib/cx.js";
import { OverlayBody, Scoped } from "./dialog.js";
import { EDGE, GAP } from "./popover.js";
/** A link that shows a preview of where it goes, on hover or keyboard focus. */
export function HoverCard({ href, label, side = "bottom", align = "start", arrow, children, className }) {
    const from = useRef(null);
    return (_jsxs(Base.Root, { children: [_jsx(Base.Trigger, { ref: from, href: href, className: "ub-hover-link", children: label }), _jsx(Base.Portal, { children: _jsx(Base.Positioner, { className: "ub-positioner", side: side, align: align, sideOffset: arrow ? GAP * 2 : GAP, collisionPadding: EDGE, children: _jsxs(Base.Popup, { className: cx("ub-popover", className), render: _jsx(Scoped, { from: from }), children: [arrow && _jsx(Base.Arrow, { className: "ub-arrow" }), _jsx(OverlayBody, { children: children })] }) }) })] }));
}
export const HoverCardRoot = Base.Root, HoverCardTrigger = Base.Trigger;
