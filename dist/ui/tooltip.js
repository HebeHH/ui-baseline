import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import "ui-baseline/css/overlay.css";
import { Tooltip as Base } from "@base-ui/react/tooltip";
import { cloneElement, useEffect, useId, useRef, useState } from "react";
import { cx } from "../lib/cx.js";
import { Scoped, triggerElement } from "./dialog.js";
import { EDGE, GAP } from "./popover.js";
/** Put it round a toolbar: once one hint has shown, its neighbours show at once. */
export const TooltipGroup = Base.Provider;
const HOLD = 500, STAY = 1500;
/** A finger can't hover, so it holds the control down to see the hint, and letting go then doesn't press it. */
function useHold(show, disabled) {
    const timer = useRef(undefined), held = useRef(false);
    const after = (ms, run) => { clearTimeout(timer.current); timer.current = setTimeout(run, ms); };
    useEffect(() => () => clearTimeout(timer.current), []);
    const end = (e) => { if (e.pointerType !== "touch")
        return; if (held.current)
        after(STAY, () => show(false));
    else
        clearTimeout(timer.current); };
    return {
        onPointerDown: (e) => { held.current = false; if (e.pointerType === "touch" && !disabled)
            after(HOLD, () => { held.current = true; show(true); }); },
        onPointerUp: end,
        onPointerCancel: end, // it became a scroll
        onContextMenu: (e) => { if (held.current)
            e.preventDefault(); },
        onClickCapture: (e) => { if (held.current) {
            held.current = false;
            e.preventDefault();
            e.stopPropagation();
        } },
    };
}
/** A short hint on hover, focus, or a long press. Most people on a touch screen never see it, so don't put anything here that isn't also said elsewhere. */
export function Tooltip({ trigger, text, shortcut, side = "top", align = "center", arrow, delay = 400, disabled, className }) {
    const [open, setOpen] = useState(false);
    const from = useRef(null);
    const id = useId();
    const hold = useHold(setOpen, disabled);
    // an icon button's own title would show a second, slower hint
    const control = cloneElement(triggerElement(trigger), { title: undefined });
    return (_jsxs(Base.Root, { open: open, onOpenChange: (next) => setOpen(next), disabled: disabled, children: [_jsx(Base.Trigger, { ref: from, ...hold, delay: delay, render: control, "aria-describedby": open ? id : undefined }), _jsx(Base.Portal, { children: _jsx(Base.Positioner, { className: "ub-positioner", side: side, align: align, sideOffset: arrow ? GAP * 1.5 : GAP, collisionPadding: EDGE, children: _jsxs(Base.Popup, { id: id, role: "tooltip", className: cx("ub-tooltip-popup", className), render: _jsx(Scoped, { from: from }), children: [arrow && _jsx(Base.Arrow, { className: "ub-arrow" }), text, shortcut && _jsx("kbd", { children: shortcut })] }) }) })] }));
}
