import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import "ui-baseline/css/resizable.css";
import "ui-baseline/css/scroll.css";
import { useId, useRef, useState } from "react";
import { cx } from "../lib/cx.js";
import { useValue } from "../state/index.js";
import { Icon } from "./icon.js";
/**
 * Two panes that share a space, with a bar between them. Drag it; or focus it
 * and use the arrow keys (Shift for bigger steps), Home and End. Double-click or
 * Enter puts it back. Side by side, the panes stack on phones.
 */
export function Resizable({ start, end, label, direction = "horizontal", min = 20, max = 80, size, className, ...value }) {
    const [share, setShare] = useValue(value, 50);
    const root = useRef(null);
    const [dragging, setDragging] = useState(false);
    const id = useId();
    const flat = direction === "horizontal";
    const home = value.defaultValue ?? 50;
    const at = Math.min(max, Math.max(min, share));
    const move = (next) => setShare(Math.round(Math.min(max, Math.max(min, next)) * 10) / 10);
    const onPointerDown = (e) => { if (e.button !== 0)
        return; e.preventDefault(); e.currentTarget.focus(); e.currentTarget.setPointerCapture?.(e.pointerId); setDragging(true); };
    const onPointerMove = (e) => {
        const box = root.current?.getBoundingClientRect();
        if (!dragging || !box)
            return;
        move(flat ? ((e.clientX - box.left) / box.width) * 100 : ((e.clientY - box.top) / box.height) * 100);
    };
    const stop = () => setDragging(false);
    const onKeyDown = (e) => {
        const step = e.shiftKey ? 10 : 2;
        const next = { [flat ? "ArrowLeft" : "ArrowUp"]: at - step, [flat ? "ArrowRight" : "ArrowDown"]: at + step, Home: min, End: max, Enter: home }[e.key];
        if (next === undefined)
            return;
        e.preventDefault();
        move(next);
    };
    return (_jsxs("div", { ref: root, className: cx("ub-resizable", className), "data-direction": direction, "data-size": size, "data-dragging": dragging ? "" : undefined, style: { "--split": `${at}%` }, children: [_jsx("div", { className: "ub-resizable-pane ub-scroll-cue", id: id, children: start }), _jsx("div", { className: "ub-resizable-bar", role: "separator", tabIndex: 0, "aria-label": label, "aria-controls": id, "aria-orientation": flat ? "vertical" : "horizontal", "aria-valuenow": Math.round(at), "aria-valuemin": min, "aria-valuemax": max, "aria-valuetext": `${Math.round(at)}%`, "data-dragging": dragging ? "" : undefined, onPointerDown: onPointerDown, onPointerMove: onPointerMove, onPointerUp: stop, onPointerCancel: stop, onLostPointerCapture: stop, onDoubleClick: () => move(home), onKeyDown: onKeyDown, children: _jsx("span", { className: "ub-resizable-grip", "aria-hidden": "true", children: _jsx(Icon, { name: "grip" }) }) }), _jsx("div", { className: "ub-resizable-pane ub-scroll-cue", children: end })] }));
}
