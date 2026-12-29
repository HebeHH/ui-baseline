import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import "ui-baseline/css/overlay.css";
import "ui-baseline/css/scroll.css";
import "ui-baseline/css/text.css";
import "ui-baseline/css/nav.css";
import { AlertDialog as Alert } from "@base-ui/react/alert-dialog";
import { Dialog as Base } from "@base-ui/react/dialog";
import { isValidElement, useEffect, useRef, useState } from "react";
import { cx } from "../lib/cx.js";
import { getShared, setShared, useValue } from "../state/index.js";
import { Button, IconButton } from "./button.js";
import { watchKeyboard } from "./keyboard.js";
export const useOpen = ({ open, defaultOpen, onOpenChange, bind }) => useValue({ value: open, defaultValue: defaultOpen, onValueChange: onOpenChange, bind }, false);
/** Slot content handed over by an .astro page. It is markup to show, not an element to turn into a button. */
const isSlot = (el) => typeof el.type === "object" && typeof el.props?.value === "string";
export function triggerElement(trigger, defaults = {}) {
    if (isValidElement(trigger))
        return isSlot(trigger) ? _jsx(Button, { children: trigger }) : trigger;
    const { label, icon, iconOnly, ...look } = { ...defaults, ...(typeof trigger === "string" ? { label: trigger } : trigger) };
    return iconOnly && icon ? _jsx(IconButton, { icon: icon, label: label, variant: look.variant ?? "default", size: look.size }) : _jsx(Button, { icon: icon, ...look, children: label });
}
/**
 * A popup is drawn at the end of <body>, so it would lose a density, mode or
 * look set on a container. This element copies them from where it was opened.
 */
export function Scoped({ from, ...props }) {
    const [attrs] = useState(() => scopeOf(from?.current ?? (typeof document === "undefined" ? null : document.activeElement)));
    return _jsx("div", { ...attrs, ...props });
}
function scopeOf(el) {
    const out = {};
    for (const name of ["data-density", "data-mode", "data-look"]) {
        const holder = el?.closest(`[${name}]`);
        if (holder && holder !== document.documentElement)
            out[name] = holder.getAttribute(name);
    }
    return out;
}
/** Lets plain markup close the overlay it is in: any [data-close], or a <form method="dialog">. */
export const closers = (close) => ({
    onClick: (e) => { if (e.target.closest?.("[data-close]"))
        close(); },
    onSubmit: (e) => { if (e.target.getAttribute("method") === "dialog") {
        e.preventDefault();
        close();
    } },
});
const SAME = { expenditure: "spending", spend: "spending", outlays: "spending", income: "revenue", programmes: "programme", ministries: "ministry" };
const words = (s) => (s.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []).map((w) => SAME[w] ?? w);
/** The quiet words beside a title, or nothing when it would only say the title again ("Development spending" under "Development expenditure"). */
export function kindLine(kind, title) {
    if (!kind)
        return undefined;
    const has = new Set(words(title));
    return words(kind).every((w) => has.has(w)) ? undefined : kind;
}
/** Where this sits: a trail to the thing in the title, which is left off the end so it isn't said twice. */
export function OverlayPath({ steps, title, onStep }) {
    const trail = steps?.filter((s, i) => !(i === steps.length - 1 && s.label === title));
    if (!trail?.length)
        return null;
    return (_jsx("nav", { className: "ub-overlay-path", "aria-label": "Where this sits", children: _jsx("ol", { className: "ub-breadcrumb", "data-sep": "chevron", children: trail.map((s, i) => _jsx("li", { children: s.href ? _jsx("a", { href: s.href, children: s.label }) : s.value != null && onStep ? _jsx("button", { type: "button", onClick: () => onStep(s.value), children: s.label }) : s.label }, i)) }) }));
}
/** Path, title with its kind beside it, description; actions and close at the top right. The same order everywhere, with one title. */
export function OverlayHead({ title, kind, description, path, onStep, as = {}, titleId, titleRef, actions, close }) {
    const Title = as.Title ?? "h2", Description = as.Description ?? "p", quiet = kindLine(kind, title);
    return (_jsxs("header", { className: "ub-overlay-head", children: [_jsx(OverlayPath, { steps: path, title: title, onStep: onStep }), _jsxs("div", { className: "ub-overlay-title", children: [_jsx(Title, { className: "ub-heading", id: titleId, ref: titleRef, tabIndex: titleRef ? -1 : undefined, children: title }), quiet && _jsx("p", { className: "ub-overlay-sub", children: quiet }), description != null && _jsx(Description, { className: "ub-overlay-desc", children: description })] }), (actions || close) && _jsxs("div", { className: "ub-overlay-tools", children: [actions, close] })] }));
}
/**
 * The part that scrolls, with a cue at the edge that hides more. Reachable by keyboard when nothing in it is.
 * Its children are spaced evenly; a sentence with links or bold words in it goes in a <p>.
 */
export function OverlayBody({ children, className, ref, ...rest }) {
    const own = useRef(null);
    useEffect(() => {
        const el = own.current;
        if (!el)
            return;
        const check = () => { if (el.scrollHeight > el.clientHeight && !el.querySelector("a[href],button,input,select,textarea,[tabindex]"))
            el.tabIndex = 0;
        else
            el.removeAttribute("tabindex"); };
        check();
        if (typeof ResizeObserver === "undefined")
            return;
        const ro = new ResizeObserver(check);
        ro.observe(el);
        return () => ro.disconnect();
    }, []);
    return _jsx("div", { ...rest, className: cx("ub-overlay-body ub-scroll-cue", className), ref: (el) => { own.current = el; if (typeof ref === "function")
            ref(el);
        else if (ref)
            ref.current = el; }, children: _jsx("div", { className: "ub-overlay-stack", children: children }) });
}
export const OverlayFoot = ({ children, className }) => _jsx("footer", { className: cx("ub-overlay-foot", className), children: children });
/** Put it in a popup with a fixed place: while that is open, it stays clear of an iPhone's keyboard. */
export function KeyboardWatch() { useEffect(watchKeyboard, []); return null; }
/** Runs when the window passes one of the two widths where layouts fold: a phone being unfolded, a tablet turned. */
export function useOnFold(width, run) {
    const latest = useRef(run);
    latest.current = run;
    useEffect(() => {
        const query = window.matchMedia?.(`(max-width: ${width}px)`);
        const on = (e) => latest.current(e.matches);
        query?.addEventListener("change", on);
        return () => query?.removeEventListener("change", on);
    }, [width]);
}
/** The × at the top right. Pass the Close part of the overlay it belongs to. */
export const closeButton = (Close, label = "Close") => _jsx(Close, { render: _jsx(IconButton, { icon: "close", label: label, size: "sm" }) });
/* ------------------------------------------------------------------ *
 * Dialog
 * ------------------------------------------------------------------ */
/** For composing inside React: <DialogRoot><DialogTrigger/><DialogContent>…</DialogContent></DialogRoot>. */
export const DialogRoot = Base.Root, DialogTrigger = Base.Trigger, DialogClose = Base.Close, DialogTitle = Base.Title, DialogDescription = Base.Description;
export function DialogContent({ size = "md", className, children, from, onClose }) {
    return (_jsxs(Base.Portal, { children: [_jsx(Base.Backdrop, { className: "ub-backdrop" }), _jsx(Base.Viewport, { className: "ub-dialog-viewport", children: _jsxs(Base.Popup, { className: cx("ub-dialog", className), "data-size": size, render: _jsx(Scoped, { from: from }), ...(onClose && closers(onClose)), children: [_jsx(KeyboardWatch, {}), children] }) })] }));
}
/** A modal question or form. One island: <Dialog client:visible trigger="Edit filters" title="Filters">…</Dialog>. */
export function Dialog({ trigger, title, description, size, children, footer, closeLabel, className, ...state }) {
    const [open, setOpen] = useOpen(state);
    const from = useRef(null);
    return (_jsxs(Base.Root, { open: !!open, onOpenChange: (next) => setOpen(next), children: [trigger && _jsx(Base.Trigger, { ref: from, render: triggerElement(trigger) }), _jsxs(DialogContent, { size: size, className: className, from: from, onClose: () => setOpen(false), children: [_jsx(OverlayHead, { title: title, description: description, as: { Title: Base.Title, Description: Base.Description }, close: closeButton(Base.Close, closeLabel) }), children != null && _jsx(OverlayBody, { children: children }), footer != null && _jsx(OverlayFoot, { children: footer })] })] }));
}
/** A yes or no that has to be answered: no ×, and a click outside does nothing. Escape means cancel. */
export function AlertDialog({ trigger, title, description, confirmLabel, cancelLabel = "Cancel", tone = "default", onConfirm, confirmBind, children, ...state }) {
    const [open, setOpen] = useOpen(state);
    const from = useRef(null);
    const confirm = () => { onConfirm?.(); if (confirmBind)
        setShared(confirmBind, (getShared(confirmBind) ?? 0) + 1); };
    return (_jsxs(Alert.Root, { open: !!open, onOpenChange: (next) => setOpen(next), children: [trigger && _jsx(Alert.Trigger, { ref: from, render: triggerElement(trigger) }), _jsxs(Alert.Portal, { children: [_jsx(Alert.Backdrop, { className: "ub-backdrop" }), _jsx(Alert.Viewport, { className: "ub-dialog-viewport", children: _jsxs(Alert.Popup, { className: "ub-dialog", "data-size": "sm", "data-alert": "", render: _jsx(Scoped, { from: from }), children: [_jsx(KeyboardWatch, {}), _jsx(OverlayHead, { title: title, description: description, as: { Title: Alert.Title, Description: Alert.Description } }), children != null && _jsx(OverlayBody, { children: children }), _jsxs(OverlayFoot, { children: [_jsx(Alert.Close, { render: _jsx(Button, { variant: "ghost" }), children: cancelLabel }), _jsx(Alert.Close, { render: _jsx(Button, { variant: tone === "danger" ? "default" : "primary", "data-tone": tone === "danger" ? "danger" : undefined }), onClick: confirm, children: confirmLabel })] })] }) })] })] }));
}
/** Change several shared values at once, from data. */
export const applyShared = (set) => { if (set)
    for (const [key, value] of Object.entries(set))
        setShared(key, value); };
