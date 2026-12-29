import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import "ui-baseline/css/combobox.css";
import "ui-baseline/css/command.css";
import "ui-baseline/css/scroll.css";
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Dialog } from "@base-ui/react/dialog";
import { cx } from "../lib/cx.js";
import { search } from "../lib/match.js";
import { setShared, useValue } from "../state/index.js";
import { IconButton } from "./button.js";
import { Marked, reveal, usePointerMoved } from "./combobox.js";
import { KeyboardWatch } from "./dialog.js";
import { densityOf, grouped } from "./field.js";
import { Icon } from "./icon.js";
/**
 * Every page and action behind one box, opened with Ctrl or Cmd + K. `bind`
 * holds the value of the last command picked; it is emptied each time the
 * palette opens, so picking the same one twice is still heard.
 */
export function CommandPalette(props) {
    const { commands, label = "Search or jump to", shortcut = "k", trigger = true, openBind, limit = 60, onSelect, className } = props;
    const [open, setOpenValue] = useValue({ bind: openBind }, false);
    const [, setLast] = useValue(props, "");
    const [query, setQuery] = useState("");
    const [active, setActive] = useState(0);
    const [density, setDensity] = useState();
    const uid = useId();
    const button = useRef(null), input = useRef(null), list = useRef(null);
    const moved = usePointerMoved();
    // the key's name differs by system; drawn after loading so the server's page matches
    const [mod, setMod] = useState("Ctrl");
    useEffect(() => { if (/Mac|iPhone|iPad/.test(navigator.platform))
        setMod("⌘"); }, []);
    const setOpen = (next) => {
        if (next) {
            setQuery("");
            setActive(0);
            setLast("");
            setDensity(densityOf(button.current));
        }
        setOpenValue(next);
    };
    const flip = useRef(() => { });
    flip.current = () => setOpen(!open);
    useEffect(() => {
        if (!shortcut)
            return;
        const on = (e) => {
            if (e.key.toLowerCase() !== shortcut.toLowerCase() || !(e.metaKey || e.ctrlKey) || e.shiftKey || e.altKey)
                return;
            e.preventDefault();
            flip.current();
        };
        document.addEventListener("keydown", on);
        return () => document.removeEventListener("keydown", on);
    }, [shortcut]);
    // with nothing typed they sit under their headings; once typing, best match first
    const found = useMemo(() => search(commands, query), [commands, query]);
    const groups = query ? [{ options: found.slice(0, limit) }] : grouped(found.slice(0, limit));
    const rows = groups.flatMap((g) => g.options);
    useLayoutEffect(() => { if (open)
        reveal(list.current, list.current?.querySelector(`[data-i="${active}"]`)); }, [active, open]);
    const run = (command) => {
        if (!command || command.disabled)
            return;
        setOpen(false);
        setLast(command.value);
        if (command.set)
            setShared(command.set.bind, command.set.value);
        onSelect?.(command);
        if (command.href)
            window.location.assign(command.href);
    };
    const onKeyDown = (e) => {
        const n = rows.length;
        const to = { ArrowDown: active + 1, ArrowUp: active - 1, PageDown: Math.min(n - 1, active + 8), PageUp: Math.max(0, active - 8) }[e.key];
        if (to !== undefined && n) {
            e.preventDefault();
            setActive((to + n) % n);
        }
        else if (e.key === "Enter") {
            e.preventDefault();
            run(rows[active]);
        }
    };
    return (_jsxs(Dialog.Root, { open: open, onOpenChange: setOpen, children: [trigger && (_jsxs(Dialog.Trigger, { ref: button, className: cx("ub-cmd-trigger", className), "aria-keyshortcuts": shortcut ? `Control+${shortcut} Meta+${shortcut}` : undefined, children: [_jsx(Icon, { name: "search" }), _jsxs("span", { children: [label, "\u2026"] }), shortcut && _jsxs("kbd", { className: "ub-kbd", "aria-hidden": "true", children: [mod, " ", shortcut.toUpperCase()] })] })), _jsxs(Dialog.Portal, { children: [_jsx(Dialog.Backdrop, { className: "ub-cmd-scrim" }), _jsxs(Dialog.Popup, { className: "ub-cmd", "aria-label": label, "data-density": density, initialFocus: input, children: [_jsx(KeyboardWatch, {}), _jsxs("div", { className: "ub-cmd-head", children: [_jsx(Icon, { name: "search" }), _jsx("input", { ref: input, role: "combobox", "aria-expanded": "true", "aria-controls": `${uid}-list`, "aria-autocomplete": "list", "aria-activedescendant": rows[active] ? `${uid}-${active}` : undefined, "aria-label": label, placeholder: `${label}…`, autoComplete: "off", spellCheck: false, value: query, onChange: (e) => { setQuery(e.target.value); setActive(0); if (list.current)
                                            list.current.scrollTop = 0; }, onKeyDown: onKeyDown }), _jsx(Dialog.Close, { render: _jsx(IconButton, { icon: "close", label: "Close", size: "sm" }) })] }), _jsxs("div", { ref: list, className: "ub-listbox ub-scroll-cue", id: `${uid}-list`, role: "listbox", "aria-label": label, onMouseDown: (e) => e.preventDefault(), children: [groups.map((g, k) => {
                                        const before = groups.slice(0, k).reduce((n, x) => n + x.options.length, 0);
                                        return (_jsxs("div", { className: "ub-listbox-group", role: "group", "aria-label": g.group, children: [g.group && _jsx("div", { className: "ub-listbox-head", "aria-hidden": "true", children: g.group }), g.options.map((o, j) => {
                                                    const i = before + j;
                                                    return (_jsxs("div", { id: `${uid}-${i}`, "data-i": i, role: "option", className: "ub-option", "aria-selected": i === active, "aria-disabled": o.disabled || undefined, "data-active": i === active ? "" : undefined, onMouseMove: (e) => { if (moved(e) && i !== active)
                                                            setActive(i); }, onClick: () => run(o), children: [o.icon && _jsx(Icon, { name: o.icon }), _jsxs("span", { className: "ub-option-text", children: [_jsx("span", { children: _jsx(Marked, { text: o.label, query: query }) }), o.description && _jsx("span", { className: "ub-option-desc", children: o.description })] }), o.hint ? _jsx("span", { className: "ub-option-hint", children: o.hint }) : query && o.group ? _jsx("span", { className: "ub-option-hint", children: o.group }) : null] }, o.value));
                                                })] }, g.group ?? k));
                                    }), !rows.length && _jsxs("div", { className: "ub-listbox-empty", children: ["Nothing matches \u201C", query, "\u201D"] })] }), _jsxs("div", { className: "ub-drop-foot", children: [_jsx("span", { "aria-live": "polite", children: found.length > rows.length ? `First ${rows.length} of ${found.length}. Keep typing to narrow it.` : `${found.length} ${found.length === 1 ? "result" : "results"}` }), _jsxs("span", { children: [_jsx("kbd", { className: "ub-kbd", children: "\u2191" }), " ", _jsx("kbd", { className: "ub-kbd", children: "\u2193" }), " to move, ", _jsx("kbd", { className: "ub-kbd", children: "Enter" }), " to go"] })] })] })] })] }));
}
