import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import "ui-baseline/css/overlay.css";
import { Dialog as Base } from "@base-ui/react/dialog";
import { Drawer as Swipe } from "@base-ui/react/drawer";
import { useEffect, useId, useLayoutEffect, useRef } from "react";
import { cx } from "../lib/cx.js";
import { useValue } from "../state/index.js";
import { IconButton } from "./button.js";
import { closeButton, closers, KeyboardWatch, OverlayBody, OverlayFoot, OverlayHead, Scoped, triggerElement, useOpen } from "./dialog.js";
import { watchKeyboard } from "./keyboard.js";
const accentStyle = (accent) => (accent ? { "--sheet-accent": accent } : undefined);
/** A modal side panel for filters and longer forms: <Sheet client:visible trigger="Filters" title="Filters">…</Sheet>. */
export function Sheet({ trigger, title, kind, description, actions, path, side = "right", size = "md", swipe, accent, children, footer, closeLabel, className, ...state }) {
    const [open, setOpen] = useOpen(state);
    const from = useRef(null);
    const button = trigger && triggerElement(trigger);
    const Part = swipe ? Swipe : Base;
    const inner = (_jsxs(_Fragment, { children: [_jsx(KeyboardWatch, {}), _jsx(OverlayHead, { title: title, kind: kind, description: description, path: path, actions: actions, as: { Title: Part.Title, Description: Part.Description }, close: closeButton(Part.Close, closeLabel) }), _jsx(OverlayBody, { children: children }), footer != null && _jsx(OverlayFoot, { children: footer })] }));
    const box = { className: cx("ub-sheet", className), style: accentStyle(accent), render: _jsx(Scoped, { from: from }), ...closers(() => setOpen(false)) };
    if (swipe)
        return (_jsxs(Swipe.Root, { open: !!open, onOpenChange: (next) => setOpen(next), children: [button && _jsx(Swipe.Trigger, { ref: from, render: button }), _jsxs(Swipe.Portal, { children: [_jsx(Swipe.Backdrop, { className: "ub-backdrop" }), _jsx(Swipe.Viewport, { className: "ub-drawer-viewport", children: _jsxs(Swipe.Popup, { ...box, "data-drawer": "", children: [_jsx("span", { className: "ub-drawer-grip", "aria-hidden": "true" }), _jsx(Swipe.Content, { className: "ub-drawer-content", children: inner })] }) })] })] }));
    return (_jsxs(Base.Root, { open: !!open, onOpenChange: (next) => setOpen(next), children: [button && _jsx(Base.Trigger, { ref: from, render: button }), _jsxs(Base.Portal, { children: [_jsx(Base.Backdrop, { className: "ub-backdrop" }), _jsx(Base.Popup, { ...box, "data-modal": "", "data-side": side, "data-size": size, children: inner })] })] }));
}
/** A click on these is not a click "outside": popups, toasts, and anything marked data-keep-sheet (zoom buttons, legends). */
const KEEP = "[data-base-ui-portal], [data-keep-sheet], [popover], dialog, .ub-toast-region";
const DRAG = 5; // a pan ends in a click too; this far apart it isn't one
/**
 * A panel that shares the width with a chart and leaves it usable.
 * Put both in <div class="ub-docked">. Give the island client:load or
 * client:idle: it starts hidden, so client:visible would never wake it.
 */
export function DockedSheet({ items, path, title, kind, accent, children, actions, footer, stay, closeLabel = "Close panel", className, ...value }) {
    const [current, set] = useValue(value, null);
    const key = current === true ? "open" : current || null;
    const item = (key != null && items?.[key]) || (title != null ? { path, title, kind, accent } : undefined);
    const shown = key != null && (item != null || items == null);
    // while it slides out, it still shows what it held
    const now = { key, item, children, actions, footer }, kept = useRef(now);
    if (shown)
        kept.current = now;
    const view = kept.current;
    const aside = useRef(null), heading = useRef(null), body = useRef(null);
    const opener = useRef(null);
    const latest = useRef(key);
    latest.current = key;
    const setRef = useRef(set);
    setRef.current = set;
    const titleId = useId();
    // focus: in when it was opened from the keyboard, back to where it came from when it closes
    const was = useRef(false);
    useLayoutEffect(() => {
        const active = document.activeElement, inside = !!aside.current?.contains(active);
        if (shown && !was.current) {
            opener.current = active && active !== document.body && !inside ? active : null;
            if (opener.current && isKeyboardFocus(opener.current))
                heading.current?.focus({ preventScroll: true });
        }
        else if (!shown && was.current) {
            if ((inside || !active || active === document.body) && opener.current?.isConnected)
                opener.current.focus({ preventScroll: true });
            opener.current = null;
        }
        was.current = shown;
    }, [shown]);
    useEffect(() => (shown ? watchKeyboard() : undefined), [shown]);
    // content written in an .astro page holds every item; show the open one, from its top
    useLayoutEffect(() => {
        const box = body.current;
        if (!box || key == null)
            return;
        box.querySelectorAll(":scope > .ub-overlay-stack > [data-item], :scope > .ub-overlay-stack > astro-slot > [data-item]").forEach((el) => { el.hidden = el.dataset.item !== key; });
        box.scrollTop = 0;
    }, [key]);
    useEffect(() => {
        if (!shown)
            return;
        const close = () => setRef.current(null);
        const onKey = (e) => {
            if (e.key !== "Escape" || e.defaultPrevented)
                return;
            const t = e.target;
            if (t?.closest?.(KEEP) || (!aside.current?.contains(t) && t?.closest?.("input, textarea, select, [aria-expanded='true']")))
                return;
            e.preventDefault();
            close();
        };
        let down = null;
        const onDown = (e) => { down = { x: e.clientX, y: e.clientY }; };
        const onClick = (e) => {
            const start = down, t = e.target;
            down = null;
            // no press seen: it began before this item was open, or it came from the keyboard
            if (!start || Math.hypot(e.clientX - start.x, e.clientY - start.y) > DRAG)
                return;
            if (aside.current?.contains(t) || !t.isConnected || t.closest(KEEP))
                return;
            // a click on another mark changes the item; let that happen first, and close only if nothing did
            setTimeout(() => { if (latest.current === key)
                close(); });
        };
        document.addEventListener("keydown", onKey);
        document.addEventListener("pointerdown", onDown, true);
        if (!stay)
            document.addEventListener("click", onClick);
        return () => { document.removeEventListener("keydown", onKey); document.removeEventListener("pointerdown", onDown, true); document.removeEventListener("click", onClick); };
    }, [shown, key, stay]);
    return (_jsxs("aside", { ref: aside, className: cx("ub-sheet", className), "data-docked": "", hidden: !shown, inert: !shown, style: accentStyle(view.item?.accent), "aria-labelledby": titleId, ...closers(() => set(null)), children: [_jsx(OverlayHead, { title: view.item?.title ?? "", kind: view.item?.kind, path: view.item?.path, onStep: set, titleId: titleId, titleRef: heading, actions: view.actions, close: _jsx(IconButton, { icon: "close", label: closeLabel, size: "sm", onClick: () => set(null) }) }), _jsx(OverlayBody, { ref: body, children: typeof view.children === "function" ? view.key != null && view.children(view.key) : view.children }), view.footer != null && _jsx(OverlayFoot, { children: view.footer })] }));
}
function isKeyboardFocus(el) { try {
    return el.matches(":focus-visible");
}
catch {
    return false;
} }
