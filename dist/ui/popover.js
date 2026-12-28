import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import "ui-baseline/css/overlay.css";
import { Popover as Base } from "@base-ui/react/popover";
import { useRef } from "react";
import { cx } from "../lib/cx.js";
import { closeButton, closers, OverlayBody, OverlayFoot, OverlayHead, Scoped, triggerElement, useOpen } from "./dialog.js";
export const PopoverRoot = Base.Root, PopoverTrigger = Base.Trigger, PopoverClose = Base.Close, PopoverTitle = Base.Title;
/** Distance from the control, in CSS pixels, as Base UI wants it: the 6 of --space-1-5. */
export const GAP = 6;
export const EDGE = 8;
/** A small card anchored to a control, for something the reader asked to see. For zero JavaScript, use Popover.astro. */
export function Popover({ trigger, title, label, size, side = "bottom", align = "start", arrow, children, footer, className, ...state }) {
    const [open, setOpen] = useOpen(state);
    const from = useRef(null);
    return (_jsxs(Base.Root, { open: !!open, onOpenChange: (next) => setOpen(next), children: [_jsx(Base.Trigger, { ref: from, render: triggerElement(trigger) }), _jsx(Base.Portal, { children: _jsx(Base.Positioner, { className: "ub-positioner", side: side, align: align, sideOffset: arrow ? GAP * 2 : GAP, collisionPadding: EDGE, children: _jsxs(Base.Popup, { className: cx("ub-popover", className), "data-size": size, "aria-label": title ? undefined : label, render: _jsx(Scoped, { from: from }), ...closers(() => setOpen(false)), children: [arrow && _jsx(Base.Arrow, { className: "ub-arrow" }), title && _jsx(OverlayHead, { title: title, as: { Title: Base.Title }, close: closeButton(Base.Close) }), _jsx(OverlayBody, { children: children }), footer != null && _jsx(OverlayFoot, { children: footer })] }) }) })] }));
}
