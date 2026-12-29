import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
/**
 * What every chart is built from: the measured box, the drawing area with its
 * hover, keyboard and announcements, and the state a chart can share.
 * See geometry.ts for how one drawing stays readable at every width.
 */
import "ui-baseline/css/chart.css";
import { createContext, useContext, useId, useRef, useState } from "react";
import { fill, series, SERIES_COUNT } from "../lib/chart-theme.js";
import { useMaybeShared, useValue } from "../state/index.js";
import { Datatip, tipText, useTapAway } from "./datatip.js";
import { ChartFrame } from "./frame.js";
import { TIERS } from "./geometry.js";
import { Legend } from "./legend.js";
import { useMounted, useMoving, useSize } from "./use-size.js";
export function useSelection({ highlight, onHighlightChange, bind, selectable }, known) {
    const own = selectable && !bind && !onHighlightChange;
    const [value, set] = useValue({ value: bind || own ? undefined : highlight, defaultValue: highlight ?? null, onValueChange: onHighlightChange, bind }, null);
    // a name that isn't in this chart (another chart's ministry) picks nothing out here, instead of greying everything
    const list = (Array.isArray(value) ? value : value ? [value] : []).filter((n) => known.includes(n));
    const can = selectable ?? !!(bind || onHighlightChange);
    return { list, any: list.length > 0, on: (...names) => !list.length || names.some((n) => list.includes(n)), toggle: can ? (n) => set(list.includes(n) && list.length === 1 ? null : n) : undefined };
}
/** Which names are drawn, after the legend and any filter island have had their say. */
export function useShown({ hidden, bindHidden, show, bindShow }, all) {
    const [off, setHidden] = useValue({ defaultValue: hidden, bind: bindHidden }, []);
    const [only] = useMaybeShared(bindShow, { initial: show });
    const pick = (bindShow ? only : show) ?? [];
    const shown = all.filter((s) => !off.includes(s) && (!pick.length || pick.includes(s)));
    return { shown, hidden: off, setHidden };
}
/**
 * The colour of a name: its place in the data, or `colors`. It never depends on what is
 * hidden. Past eight names there are no more distinct colours, so the rest are
 * drawn as context until one is picked out.
 */
export function painter(all, colors, kind, picked = []) {
    const slot = kind === "series" ? series : fill;
    return (name) => {
        const i = colors?.[name] ?? all.indexOf(name);
        if (i < SERIES_COUNT || colors?.[name] !== undefined)
            return slot(Math.max(0, i));
        return picked.includes(name) ? slot(picked.indexOf(name)) : CONTEXT;
    };
}
export const CONTEXT = "var(--color-chart-context)";
const BoxContext = createContext({ width: null, tiers: [0, 1, 2, 3] });
/** Measures itself. Everything width-dependent below it reads that width, or draws for every tier until there is one. */
export function ChartBox({ moveOn, children, className }) {
    const ref = useRef(null);
    const width = useSize(ref);
    const moving = useMoving(moveOn);
    return (_jsx("div", { ref: ref, className: className ? `ub-chart ${className}` : "ub-chart", "data-moving": moving ? "" : undefined, children: _jsx(BoxContext.Provider, { value: { width, tiers: [0, 1, 2, 3] }, children: children }) }));
}
/**
 * For charts whose layout changes with width (names above the bars on a phone,
 * beside them elsewhere). The server draws both and CSS shows one; after that only
 * the right one is drawn. Both use the same breakpoint, so the height never jumps.
 */
export function Variants({ children }) {
    const { width } = useContext(BoxContext);
    if (width !== null)
        return _jsx(_Fragment, { children: children(width >= TIERS[1] ? "wide" : "narrow") });
    return (_jsxs(_Fragment, { children: [_jsx(BoxContext.Provider, { value: { width, tiers: [0] }, children: _jsx("div", { "data-tiers": "0", children: children("narrow") }) }), _jsx(BoxContext.Provider, { value: { width, tiers: [1, 2, 3] }, children: _jsx("div", { "data-tiers": "1 2 3", children: children("wide") }) })] }));
}
export const PlotContext = createContext({ width: null, tiers: [0], ml: 0, mr: 0, height: 0 });
/** Sideways px before a finger counts as reading along the chart rather than tapping or scrolling. */
const SLIDE = 8;
/** The SVG and what sits on it. Static: an image with a name and a summary. Hydrated: one tab stop, arrow keys, a hover card. */
export function Canvas({ name, summary, height, ml, mr, nav, children }) {
    const box = useContext(BoxContext);
    const live = useMounted() && box.width !== null && nav.count > 0;
    const width = box.width === null ? null : Math.max(1, box.width - ml - mr);
    const id = useId();
    const root = useRef(null);
    /** The mark being read, and where the pointer was, in a drawing of width w and height h. */
    const [hit, setHit] = useState(null);
    const [said, say] = useState("");
    const active = hit && hit.i < nav.count ? hit.i : null;
    /** The finger on the chart, or the one that just left it. `reads`: it moved sideways, so it reads values off as it goes. */
    const finger = useRef(null);
    useTapAway(root, hit !== null, () => setHit(null));
    const byPointer = (e, touch) => {
        const r = e.currentTarget.getBoundingClientRect();
        const x = e.clientX - r.left, y = e.clientY - r.top;
        const f = (x - ml) / width, reading = touch && finger.current?.reads;
        // a finger that slides off the end stays on the last point
        const i = nav.locate(reading ? Math.max(0, Math.min(f, 1 - 1e-6)) : f, y, width, touch);
        if (i !== null || !reading)
            setHit(i === null ? null : { i, x, y, w: width, h: height, touch });
        return i;
    };
    const onPointerDown = (e) => {
        if (e.pointerType !== "touch")
            finger.current = null;
        else if (e.isPrimary)
            finger.current = { id: e.pointerId, x: e.clientX, y: e.clientY, reads: false };
    };
    const onPointerMove = (e) => {
        if (e.pointerType !== "touch") {
            byPointer(e, false);
            return;
        }
        const f = finger.current;
        if (!f || f.id !== e.pointerId)
            return;
        if (!f.reads) {
            // nothing shows until it is plain that this isn't the start of a scroll, which the browser takes over (pointercancel)
            const dx = Math.abs(e.clientX - f.x), dy = Math.abs(e.clientY - f.y);
            if (dx < SLIDE || dx <= dy)
                return;
            f.reads = true;
            try {
                e.currentTarget.setPointerCapture(e.pointerId);
            }
            catch { /* not every pointer can be captured */ }
        }
        byPointer(e, true);
    };
    const onClick = (e) => {
        const f = finger.current;
        finger.current = null;
        if (f?.reads)
            return; // the end of a slide, not a tap
        const i = byPointer(e, !!f);
        if (i !== null && nav.select?.(i, e.clientY - e.currentTarget.getBoundingClientRect().top) === "gone")
            setHit(null);
    };
    const byKey = (e) => {
        const go = (i) => {
            e.preventDefault();
            const p = nav.at(i);
            setHit({ i, x: ml + p.f * width, y: p.y, w: width, h: height });
            say(tipText(p.tip));
        };
        const last = nav.count - 1;
        switch (e.key) {
            case "ArrowRight":
            case "ArrowDown": return go(active === null ? 0 : Math.min(last, active + 1));
            case "ArrowLeft":
            case "ArrowUp": return go(active === null ? last : Math.max(0, active - 1));
            case "Home": return go(0);
            case "End": return go(last);
            case "Enter":
            case " ":
                if (active !== null && nav.select) {
                    e.preventDefault();
                    nav.select(active);
                }
                return;
            case "Escape":
                if (active !== null) {
                    e.stopPropagation();
                    setHit(null);
                }
                return;
        }
    };
    const interactive = live ? {
        tabIndex: 0, role: "application", "aria-roledescription": "chart", "aria-label": name, "aria-describedby": id,
        "data-selectable": nav.select ? "" : undefined,
        onPointerDown, onPointerMove, onClick,
        onPointerCancel: () => { finger.current = null; },
        // a finger lifts straight away: keep the card until the next tap
        onPointerLeave: (e) => { if (e.pointerType !== "touch")
            setHit(null); },
        onBlur: () => setHit(null),
        onKeyDown: byKey,
    } : {};
    // a crosshair's card stands by its line; the others by the pointer, unless the chart has changed size since
    const point = active === null ? null : nav.at(active), same = hit?.w === width && hit?.h === height;
    return (_jsxs("div", { ref: root, className: "ub-chart-canvas", style: { height }, ...interactive, children: [_jsx("svg", { className: "ub-chart-svg", height: height, style: { marginLeft: ml, width: `calc(100% - ${ml + mr}px)` }, ...(live ? { "aria-hidden": true } : { role: "img", "aria-label": name, "aria-describedby": id }), children: _jsx(PlotContext.Provider, { value: { width, tiers: box.tiers, ml, mr, height }, children: children(active) }) }), _jsxs("p", { id: id, className: "ub-sr-only", children: [summary, live && " Use the arrow keys to read each point."] }), live && _jsx(Datatip, { content: point && point.tip, x: point && (nav.crosshair || !same) ? ml + point.f * width : hit?.x ?? 0, y: (point && !same ? point.y : hit?.y) ?? 0, beside: nav.crosshair, touch: hit?.touch }), live && _jsx("span", { className: "ub-sr-only", role: "status", children: said })] }));
}
/** Runs a width-dependent decision: once when the width is known, else once per tier, drawing each different answer for the tiers it holds in. */
export function Tiers({ plan, children }) {
    const { width, tiers, ml, mr } = useContext(PlotContext);
    if (width !== null)
        return _jsx(_Fragment, { children: children(plan(width)) });
    const groups = new Map();
    for (const t of tiers) {
        const value = plan(TIERS[t] - ml - mr), key = JSON.stringify(value);
        const g = groups.get(key);
        if (g)
            g.tiers.push(t);
        else
            groups.set(key, { value, tiers: [t] });
    }
    return _jsx(_Fragment, { children: [...groups.values()].map((g) => _jsx("g", { "data-tiers": g.tiers.length === 4 ? undefined : g.tiers.join(" "), children: children(g.value) }, g.tiers[0])) });
}
/** Wraps a plot in a ChartFrame when it has a title; otherwise hands it back with only its legend. */
export function Framed({ props, parts, onTall, children }) {
    const { legend = "auto", title, subtitle, source, note, table = true, expand, bare, state, format, className } = props;
    const where = legend === "auto" ? (parts.needed ? "row" : "none") : legend;
    const key = where === "none" || !parts.items.length ? null : (_jsx(Legend, { items: where === "row" ? parts.items.map(({ value: _value, ...it }) => it) : parts.items, format: format, layout: where === "side" ? "list" : where === "overlay" ? "overlay" : "row", action: parts.onHidden && parts.items.length > 1 ? "hide" : "none", value: parts.hidden ?? [], onValueChange: (v) => parts.onHidden?.(v) }));
    if (!title)
        return key ? _jsxs("div", { className: "ub-chart-bare", children: [key, children] }) : _jsx(_Fragment, { children: children });
    return (_jsx(ChartFrame, { title: title, subtitle: subtitle, source: source, note: note, bare: bare, state: state, expand: expand, onTall: onTall, fill: props.fill, className: className, table: table ? parts.table : undefined, legend: key, legendPlacement: where === "side" || where === "overlay" ? where : "row", children: children }));
}
export const chartName = (p, fallback) => p.name ?? ([p.title, p.subtitle].filter(Boolean).join(", ") || fallback);
/** "Health, Education and Defence" */
export const listed = (names) => (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`);
