import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import "ui-baseline/css/form.css";
import "ui-baseline/css/card.css";
import "ui-baseline/css/combobox.css";
import "ui-baseline/css/multiselect.css";
import "ui-baseline/css/scroll.css";
import { useCallback, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { series } from "../lib/chart-theme.js";
import { norm, search } from "../lib/match.js";
import { Marked, reveal, useAnchored, usePointerMoved } from "./combobox.js";
import { asOptions, useControl, useFormValue, useTyped } from "./field.js";
import { Icon } from "./icon.js";
const NONE = [];
const Swatch = ({ of }) => (of.swatch === undefined ? null : _jsx("span", { className: "ub-swatch", "aria-hidden": "true", style: { background: series(of.swatch) } }));
/**
 * A filter that takes several values.
 *
 * Nothing picked means everything, and the value is []. There is one order,
 * the order things were picked, for the chips, the Selected rows and
 * Backspace, so they can never disagree. The highlight rests on the best
 * match that isn't picked yet, so typing "nz" then Enter adds New Zealand.
 */
export function MultiSelect(props) {
    const { label, noun = "options", summary = "chips", searchThreshold = 12, disabled, name } = props;
    const options = useMemo(() => asOptions(props.options), [props.options]);
    const byValue = useMemo(() => new Map(options.map((o, i) => [o.value, { ...o, i }])), [options]);
    const c = useControl(props);
    // a chart sharing this name writes one word, or null for none
    const [held, set] = useFormValue(c.id, props, NONE);
    const value = useMemo(() => (Array.isArray(held) ? held : held ? [held] : NONE), [held]);
    const uid = useId();
    const searchable = options.length > searchThreshold;
    const [open, setOpenState] = useState(false);
    const [query, setQuery] = useState("");
    // the row the arrows or the pointer chose; null means "the best match that isn't picked"
    const [chosen, setChosen] = useState(null);
    const [news, setNews] = useState("");
    const root = useRef(null), control = useRef(null), drop = useRef(null), list = useRef(null), input = useRef(null);
    const moved = usePointerMoved();
    useAnchored(open, control, drop);
    const picked = value.filter((v) => byValue.has(v)).map((v) => byValue.get(v));
    const pickedSet = new Set(value);
    const matches = useMemo(() => search(options, query), [options, query]);
    const matchSet = new Set(matches.map((o) => o.value));
    const pickedRows = picked.filter((o) => matchSet.has(o.value));
    const rest = matches.filter((o) => !pickedSet.has(o.value));
    const order = [...pickedRows, ...rest].filter((o) => !o.disabled).map((o) => o.value);
    const active = chosen !== null && order.includes(chosen) ? chosen : rest.find((o) => !o.disabled)?.value ?? null;
    const rowId = (v) => `${uid}-${byValue.get(v).i}`;
    useTyped(c.id, (text, focused) => { if (focused) {
        setQuery(text);
        setOpenState(true);
    }
    else
        input.current.value = ""; });
    // after a render: either bring the highlighted row into view, or hold the list exactly where it was
    const after = useRef(null);
    useLayoutEffect(() => {
        const el = list.current, todo = after.current;
        after.current = null;
        if (!el || todo === null)
            return;
        if (typeof todo === "number") {
            el.scrollTop = todo;
            return;
        }
        if (todo === "top" || active === order[0])
            el.scrollTop = 0;
        if (active !== null)
            reveal(el, document.getElementById(rowId(active)));
    });
    const setOpen = (next) => {
        if (next === open || (next && disabled))
            return;
        setOpenState(next);
        setQuery("");
        setChosen(null);
    };
    const say = (what, n) => setNews(`${what}. ${n ? `${n} selected` : `Showing all ${noun}`}.`);
    function toggle(v, via) {
        const on = !value.includes(v), next = on ? [...value, v] : value.filter((x) => x !== v);
        set(next);
        setChosen(null);
        say(`${byValue.get(v).label} ${on ? "selected" : "removed"}`, next.length);
        // Enter is ready for the next name; a click keeps the search, so several matches can be ticked in a row
        if (via === "key") {
            setQuery("");
            after.current = "top";
        }
        else
            after.current = list.current?.scrollTop ?? null;
    }
    const clear = () => { set(value.filter((v) => !byValue.has(v))); setChosen(null); after.current = "top"; say("Cleared", 0); input.current?.focus(); };
    const go = (v) => { if (v !== undefined) {
        setChosen(v);
        after.current = "reveal";
    } };
    function onKeyDown(e) {
        const k = e.key;
        if (k === "ArrowDown" || k === "ArrowUp") {
            e.preventDefault();
            if (!open) {
                setOpen(true);
                return;
            }
            const at = active === null ? -1 : order.indexOf(active);
            go(at < 0 ? order[k === "ArrowDown" ? 0 : order.length - 1] : order[Math.max(0, Math.min(order.length - 1, at + (k === "ArrowDown" ? 1 : -1)))]);
        }
        else if (k === "Enter" || (k === " " && !searchable)) {
            e.preventDefault();
            if (!open)
                setOpen(true);
            else if (active !== null)
                toggle(active, "key");
        }
        else if (k === "Backspace" && !query) {
            const last = picked.at(-1);
            if (last) {
                e.preventDefault();
                toggle(last.value, "key");
            }
        }
        else if ((k === "Home" || k === "End") && open && !query) {
            e.preventDefault();
            go(k === "Home" ? order[0] : order.at(-1));
        }
        else if (!searchable && k.length === 1 && /\S/.test(k) && !e.ctrlKey && !e.metaKey && !e.altKey) {
            // short lists have no search: a letter goes to the next option that starts with it
            const from = active === null ? 0 : order.indexOf(active) + 1;
            const next = [...order.slice(from), ...order.slice(0, from)].find((v) => norm(byValue.get(v).label).startsWith(norm(k)));
            if (next) {
                if (!open)
                    setOpen(true);
                go(next);
            }
        }
    }
    // how many of the earliest chips fold into "+N" so that the rest fit on one line
    const [folded, setFolded] = useState(0);
    const fit = useCallback(() => {
        const box = control.current;
        if (!box)
            return;
        const chips = [...box.querySelectorAll(".ub-ms-chip")], width = (s) => box.querySelector(s)?.offsetWidth ?? 0;
        // a last chip that had to shorten still counts at its full width
        const full = (chip) => { const text = chip?.querySelector(".ub-ms-chip-text"); return chip ? chip.offsetWidth + (text ? text.scrollWidth - text.clientWidth : 0) : 0; };
        const style = getComputedStyle(box), gap = parseFloat(style.columnGap) || 0;
        const field = box.querySelector(".ub-ms-input");
        const room = box.clientWidth - (parseFloat(style.paddingLeft) || 0) - width(".ub-ms-caret") - (field ? parseFloat(getComputedStyle(field).minWidth) || 0 : 0) - gap * 2;
        let used = full(chips.at(-1)), first = chips.length - 1;
        while (first > 0) {
            const wider = used + gap + full(chips[first - 1]);
            if (wider + (first > 1 ? width(".ub-ms-more") + gap : 0) > room)
                break;
            used = wider;
            first--;
        }
        setFolded(Math.max(0, first));
    }, []);
    const chipKey = picked.map((o) => o.value).join("\n");
    useLayoutEffect(fit, [fit, chipKey, open, summary]);
    useLayoutEffect(() => {
        if (!control.current || typeof ResizeObserver === "undefined")
            return;
        const watch = new ResizeObserver(fit);
        watch.observe(control.current);
        void document.fonts?.ready.then(fit);
        return () => watch.disconnect();
    }, [fit]);
    const row = (o, on) => (_jsxs("div", { id: rowId(o.value), role: "option", className: "ub-option ub-ms-option", "aria-selected": on, "aria-disabled": o.disabled || undefined, "data-active": o.value === active ? "" : undefined, onMouseMove: (e) => { if (moved(e) && !o.disabled && o.value !== active)
            setChosen(o.value); }, onClick: () => { if (!o.disabled)
            toggle(o.value, "pointer"); }, children: [_jsx("span", { className: "ub-ms-tick", "aria-hidden": "true", children: _jsx(Icon, { name: "check" }) }), _jsx(Swatch, { of: o }), _jsx("span", { className: "ub-option-text", children: _jsx("span", { children: _jsx(Marked, { text: o.label, query: query }) }) }), o.hint && _jsx("span", { className: "ub-option-hint", children: o.hint })] }, o.value));
    const nothing = !query ? `Every one of the ${noun} is selected` : pickedRows.length ? `No other ${noun} match “${query}”` : `No ${noun} match “${query}”`;
    return c.frame(_jsxs("div", { ...c.root("ub-ms"), ref: root, "data-open": open ? "" : undefined, "data-empty": picked.length ? undefined : "", "data-searchless": searchable ? undefined : "", "data-disabled": disabled ? "" : undefined, onBlur: (e) => { if (!e.currentTarget.contains(e.relatedTarget))
            setOpen(false); }, onKeyDown: (e) => { if (e.key === "Escape" && open) {
            e.preventDefault();
            e.stopPropagation();
            if (query) {
                setQuery("");
                setChosen(null);
                after.current = "top";
            }
            else {
                input.current?.focus();
                setOpen(false);
            }
        } }, children: [_jsxs("div", { ref: control, className: "ub-ms-control", onMouseDown: (e) => {
                    const at = e.target;
                    if (at !== input.current)
                        e.preventDefault(); // focus stays in the box
                    if (disabled || at.closest(".ub-ms-chip > button"))
                        return;
                    input.current?.focus();
                    setOpen(!(open && at.closest(".ub-ms-caret")));
                }, children: [summary === "count" ? picked.length > 0 && _jsxs("span", { className: "ub-ms-count", children: [picked.length === 1 && _jsx(Swatch, { of: picked[0] }), picked.length === 1 ? picked[0].label : `${picked.length} ${noun}`] })
                        : picked.length > 0 && (_jsxs(_Fragment, { children: [_jsxs("span", { className: "ub-ms-more", "data-folded": folded ? undefined : "", "aria-hidden": "true", children: ["+", folded || 1] }), _jsx("span", { className: "ub-ms-chips", children: picked.map((o, i) => (_jsxs("span", { className: "ub-ms-chip", "data-folded": i < folded ? "" : undefined, children: [_jsx(Swatch, { of: o }), _jsx("span", { className: "ub-ms-chip-text", children: o.label }), !disabled && _jsx("button", { type: "button", tabIndex: -1, "aria-label": `Remove ${o.label}`, onClick: () => toggle(o.value, "pointer"), children: _jsx(Icon, { name: "close" }) })] }, o.value))) })] })), _jsx("input", { ref: input, id: c.id, ...c.aria, className: "ub-ms-input", role: "combobox", autoComplete: "off", spellCheck: false, disabled: disabled, readOnly: !searchable, "aria-describedby": [picked.length ? `${uid}-picked` : "", c.describedBy ?? ""].filter(Boolean).join(" ") || undefined, "aria-expanded": open, "aria-controls": `${uid}-list`, "aria-autocomplete": searchable ? "list" : "none", "aria-activedescendant": open && active !== null ? rowId(active) : undefined, placeholder: open && searchable ? (picked.length ? "Search…" : `Search ${noun}…`) : picked.length ? "" : `All ${noun}`, value: query, onChange: (e) => { setOpenState(true); setQuery(e.target.value); setChosen(null); after.current = "top"; }, onKeyDown: onKeyDown }), _jsx("button", { type: "button", className: "ub-ms-caret", tabIndex: -1, "aria-label": open ? `Close ${label}` : `Open ${label}`, disabled: disabled, children: _jsx(Icon, { name: "chevron-down" }) })] }), picked.length > 0 && _jsxs("span", { className: "ub-sr-only", id: `${uid}-picked`, children: ["Selected: ", picked.map((o) => o.label).join(", ")] }), name && value.map((v) => _jsx("input", { type: "hidden", name: name, value: v }, v)), open && (_jsxs("div", { ref: drop, className: "ub-drop", "data-anchored": "", popover: "manual", onMouseDown: (e) => e.preventDefault(), children: [_jsxs("div", { className: "ub-ms-status", "data-some": picked.length ? "" : undefined, children: [_jsx("span", { children: picked.length ? `${picked.length} of ${options.length} selected` : "None selected, so all are shown" }), picked.length > 0 && _jsx("button", { type: "button", onClick: clear, children: "Clear" })] }), _jsxs("div", { ref: list, className: "ub-listbox ub-ms-list ub-scroll-cue", id: `${uid}-list`, role: "listbox", "aria-multiselectable": "true", "aria-label": label, children: [_jsx("div", { className: "ub-ms-picked", role: "group", "aria-label": "Selected", children: pickedRows.map((o) => row(o, true)) }), _jsxs("div", { role: "group", "aria-label": picked.length ? "Not selected" : label, children: [(query || picked.length > 0) && _jsx("div", { className: "ub-listbox-head", "aria-hidden": "true", children: query ? "Matches" : `Other ${noun}` }), rest.length ? rest.map((o) => row(o, false)) : _jsx("div", { className: "ub-listbox-empty", children: nothing })] })] })] })), _jsx("span", { className: "ub-sr-only", "aria-live": "polite", children: news })] }));
}
