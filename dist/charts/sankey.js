import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import "ui-baseline/css/chart.css";
import "ui-baseline/css/nav.css";
import "ui-baseline/css/text.css";
import "ui-baseline/css/sankey.css";
import { memo, useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { fill, onThemeChange } from "../lib/chart-theme.js";
import { cx } from "../lib/cx.js";
import { formatter, share } from "../lib/format.js";
import { useValue } from "../state/index.js";
import { Meter } from "../ui/bars.js";
import { IconButton } from "../ui/button.js";
import { Icon } from "../ui/icon.js";
import { ToggleGroup } from "../ui/toggle.js";
import { FAN, METRICS, MORE, buildTree, canOpen, estimate, fanPaths, flowPath, layoutBranch, layoutSankey, openBranch, pathTo, placeLabels, reveal, tailRoom, toggleBranch, trace, } from "./sankey-layout.js";
import { Datatip, useTapAway } from "./datatip.js";
import { useMoving } from "./use-size.js";
export { nextLevel, openToDepth } from "./sankey-layout.js";
const NONE = [], EMPTY = new Set();
const STATIC = { w: 1200, h: 600 }, NARROW = 640, ZOOM_MAX = 8;
/** How far from a box a finger may land and still mean it, in px: a bar 10 wide and 15 high takes 42 by 47, less where another is nearer. */
const REACH = 16;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const REST = { z: 1, s: 1, sx: 1, tx: 0, ty: 0 };
/** One parent at a time. The same line as the container query in sankey.css, which decides before there is a measurement. */
export const isNarrow = (size) => size.w <= NARROW;
/** A flow diagram of one budget: money in on the left, through the hub, out to the right, each box opening into its parts. */
export function Sankey(props) {
    const { label, nodes, format, titles, sides = { in: "Where it comes from", out: "Where it goes" }, only, tapTip = true, view, height = "fill", width, persist, className } = props;
    const [open, setOpen] = useValue({ value: props.open, defaultValue: props.defaultOpen, onValueChange: props.onOpenChange, bind: props.bindOpen, persist }, NONE);
    const [selected, setSelected] = useValue({ value: props.selected, defaultValue: props.defaultSelected, onValueChange: props.onSelectedChange, bind: props.bindSelected, persist }, null);
    const [mode] = useValue({ value: props.mode, defaultValue: props.defaultMode, onValueChange: props.onModeChange, bind: props.bindMode, persist }, "fit");
    const tree = useMemo(() => buildTree(nodes), [nodes]);
    const money = useMemo(() => formatter(format ?? { kind: "number", digits: 1 }), [format]);
    const host = useRef(null), area = useRef(null);
    const measured = useBox(host, width);
    const { metrics, measure } = useType(host);
    // before the first measurement both views are in the page and CSS shows the one that fits
    const narrow = measured ? (view ? view === "steps" : isNarrow(measured)) : null;
    // kept here, not in the two views: a fold that opens or a tablet that turns swaps one for the other
    const zoom = useState(null), column = useState(null);
    // picked anywhere, also in the find box or the panel: its column shows, wherever the reader had moved to
    const [was, setWas] = useState(selected);
    if (was !== selected) {
        setWas(selected);
        if (selected)
            column[1](null);
    }
    // what the reader opened last, for zoom to start on: one branch, with the ones on the way to it. A whole level at once is no place
    const [opened, setOpened] = useState({ open, last: null });
    if (opened.open !== open) {
        const added = open.filter((id) => !opened.open.includes(id)), end = added.at(-1);
        const path = end ? pathTo(tree, end).map((n) => n.id) : NONE;
        setOpened({ open, last: end ? (added.every((id) => id === end || path.includes(id)) ? end : null) : opened.last && open.includes(opened.last) ? opened.last : null });
    }
    const [side, setSide] = useState(() => (tree.root.kids.some((k) => k.side === "out") ? "out" : "in"));
    /** One step in the narrow view. The branches on the way open too, so the wide view would show the same box. */
    const go = (id) => {
        const node = tree.byId.get(id), top = !node || node === tree.root;
        if (!top) {
            setSide(node.side);
            const shown = reveal(tree, open, id);
            setOpen(canOpen(tree, id) ? openBranch(shown, id) : shown);
        }
        setSelected(top ? null : id);
    };
    const act = useCallback((id) => {
        if (id === selected)
            setOpen(toggleBranch(tree, open, id));
        else {
            if (canOpen(tree, id))
                setOpen(openBranch(open, id));
            setSelected(id);
        }
    }, [tree, open, selected, setOpen, setSelected]);
    const shared = { tree, money, label, selected, open, metrics, measure };
    return (_jsxs("div", { ref: host, className: cx("ub-sankey-host", className), "data-mode": mode, "data-height": typeof height === "string" ? height : undefined, "data-static": measured ? undefined : "", style: { width: width ? `${width}px` : undefined, "--sankey-height": typeof height === "number" ? `${height}px` : undefined }, children: [narrow !== true && _jsx(Wide, { ...shared, titles: titles, only: only, mode: mode, area: area, fixed: width != null ? { w: width, h: typeof height === "number" ? height - METRICS.line * 3.2 : STATIC.h } : undefined, act: act, setOpen: setOpen, setSelected: setSelected, last: opened.last, zoomState: zoom, columnState: column, tapTip: tapTip }), narrow !== false && _jsx(Steps, { ...shared, sides: sides, side: side, setSide: setSide, width: measured?.w ?? 360, go: go })] }));
}
function Wide({ tree, money, label, selected, open, metrics, measure, titles, only, mode, area, fixed, act, setOpen, setSelected, last, zoomState, columnState, tapTip }) {
    const uid = useId().replace(/\W/g, "");
    const svg = useRef(null), scroll = useRef(null);
    const known = useBox(area) ?? fixed, box = known ?? STATIC;
    const [start, setStart] = columnState;
    const [hover, setHover] = useState(null);
    const [rover, setRover] = useState(null);
    const wanted = useRef(null); // the box to focus once it has been drawn
    const tapped = useRef(false); // the click on its way is a finger's
    const anchor = useRef(null); // the box to hold still while the chart changes around it
    const layout = useMemo(() => layoutSankey(tree, { width: box.w, height: box.h, open, mode, keep: selected, only, start, titles, metrics, measure, format: money }), [tree, box.w, box.h, open, mode, selected, only, start, titles, metrics, measure, money]);
    const zoomed = mode === "zoom", moving = useMoving([open, start, only]) && !zoomed;
    const tail = useMemo(() => tailRoom(layout, { format: money, measure, width: box.w }), [layout, money, measure, box.w]);
    const zoom = useZoom(svg, layout, box, tail, zoomed, !!known, anchor, selected, last, zoomState);
    const view = zoom.view;
    const labels = useMemo(() => placeLabels(layout, { format: money, measure, view, width: box.w, height: zoomed ? box.h : layout.height, canvas: zoomed }), [layout, money, measure, view, box.w, box.h, zoomed]);
    const at = hover && layout.boxes.some((b) => b.id === hover.id) ? hover : null;
    const on = useMemo(() => {
        if (at?.flow) {
            const f = layout.flows.find((x) => x.id === at.id);
            return new Set(f ? [f.near.id, f.far.id] : []);
        }
        return trace(layout, at?.id ?? selected);
    }, [layout, at?.id, at?.flow, selected]);
    // what the filter leaves out steps back; the way to what it shows, and the other side of the hub, don't
    const dim = useMemo(() => {
        const shown = only?.show.filter((id) => tree.byId.has(id)) ?? [];
        if (!shown.length)
            return EMPTY;
        const keep = new Set(shown.flatMap((id) => [...pathTo(tree, id).map((n) => n.id), ...trace(layout, id)])), sides = new Set(shown.map((id) => tree.byId.get(id).side));
        return new Set(layout.boxes.filter((b) => b.col !== 0 && sides.has(b.side) && !keep.has(b.id)).map((b) => b.id));
    }, [tree, layout, only]);
    const find = (id) => layout.boxes.find((b) => b.id === id);
    const tabbable = find(rover ?? undefined)?.id ?? find(selected ?? undefined)?.id ?? tree.root.id;
    const tabId = find(tabbable)?.id ?? layout.boxes[0]?.id;
    const element = (id) => [...(svg.current?.querySelectorAll("[data-box]") ?? [])].find((g) => g.dataset.box === id);
    const focus = (id) => { setRover(id); const g = element(id); if (g) {
        zoom.ensure(id);
        g.focus({ preventScroll: zoomed });
    }
    else
        wanted.current = id; };
    useLayoutEffect(() => { if (wanted.current) {
        const id = wanted.current;
        wanted.current = null;
        element(id)?.focus({ preventScroll: zoomed });
    } });
    /** Click, Enter: select it and open it; again to close it. A fold opens in place. */
    const press = (b) => {
        setStart(null);
        setHover(null);
        if (b.fold) {
            const first = b.fold.members[0], up = b.up;
            anchor.current = up.id;
            wanted.current = first;
            setRover(first);
            setOpen(openBranch(open, MORE + up.id));
            return;
        }
        anchor.current = b.id;
        setRover(b.id);
        act(b.id);
    };
    const toggle = (b) => {
        if (b.fold || !b.openable)
            return press(b);
        setStart(null);
        anchor.current = b.id;
        setOpen(toggleBranch(tree, open, b.id));
        // closing it over the selected box: what was picked is now this one
        if (b.opened && selected && pathTo(tree, selected).some((n) => n.id === b.id))
            setSelected(b.id);
    };
    const target = (e) => {
        const g = e.target.closest("[data-box],[data-flow],[data-label]");
        return g ? { id: (g.dataset.box ?? g.dataset.label ?? g.dataset.flow), flow: g.dataset.flow !== undefined } : null;
    };
    const local = (e) => { const r = area.current.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    /** The box a finger meant: the one it is on, else the nearest within reach of its middle, so close ones never take each other's taps. Then a flow. */
    const under = (e) => {
        const t = target(e), b = find(t?.id);
        if (b && !t.flow)
            return b;
        const r = svg.current.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, off = (v, lo, hi) => Math.max(lo - v, 0, v - hi);
        let best = b, near = REACH;
        for (const o of layout.boxes) {
            const d = Math.hypot(off(x, o.x0 * view.sx + view.tx, o.x1 * view.sx + view.tx), off(y, o.slot0 * view.s + view.ty, o.slot1 * view.s + view.ty));
            if (d < near) {
                near = d;
                best = o;
            }
        }
        return best;
    };
    const onClick = (e) => {
        if (zoom.swallow())
            return;
        const touch = tapped.current, b = touch ? under(e) : find(target(e)?.id);
        if (!b) {
            setHover(null);
            setSelected(null);
            return;
        }
        press(b);
        if (touch && tapTip && !b.fold)
            setHover({ id: b.id, flow: false, touch: true });
    };
    const onDown = (e) => { tapped.current = e.pointerType === "touch"; zoom.down(e); };
    useTapAway(svg, !!hover?.touch, () => setHover(null));
    const onMove = (e) => {
        if (zoom.move(e)) {
            setHover(null);
            return;
        }
        if (e.pointerType === "touch")
            return;
        const t = target(e);
        setHover(t ? { ...t, at: local(e) } : null);
    };
    const onKeyDown = (e) => {
        if (e.ctrlKey || e.metaKey || e.altKey)
            return;
        if (zoomed && zoom.key(e)) {
            e.preventDefault();
            return;
        }
        const b = find(target(e)?.id);
        if (!b)
            return;
        const column = layout.boxes.filter((x) => x.col === b.col), i = column.indexOf(b);
        const outward = (side) => { const kids = b.kids.filter((k) => k.side === side && find(k.id)); return kids.sort((p, q) => Math.abs(p.y0 + p.y1 - b.y0 - b.y1) - Math.abs(q.y0 + q.y1 - b.y0 - b.y1))[0]; };
        const inward = () => find(b.up?.id);
        let next;
        switch (e.key) {
            case "ArrowDown":
                next = column[i + 1];
                break;
            case "ArrowUp":
                next = column[i - 1];
                break;
            case "Home":
                next = column[0];
                break;
            case "End":
                next = column[column.length - 1];
                break;
            case "ArrowRight":
                next = b.col < 0 ? inward() : outward("out");
                break;
            case "ArrowLeft":
                next = b.col > 0 ? inward() : outward("in");
                break;
            case "Enter":
                e.preventDefault();
                press(b);
                return;
            case " ":
                e.preventDefault();
                toggle(b);
                return;
            case "Escape":
                setHover(null);
                setSelected(null);
                return;
            default: return;
        }
        e.preventDefault();
        if (next)
            focus(next.id);
    };
    const onFocus = (e) => {
        const b = find(target(e)?.id);
        if (!b)
            return;
        setRover(b.id);
        // only when it came from the keyboard; a click already has the pointer's own card
        if (byKeyboard(e.target))
            setHover({ id: b.id, flow: false });
    };
    const pct = (v) => `${(v / box.w) * 100}%`;
    const tipBox = at && find(at.id);
    const tipAt = at?.at ?? (tipBox ? { x: tipBox.x1 * view.sx + view.tx, y: clamp(((tipBox.y0 + tipBox.y1) / 2) * view.s + view.ty - (scroll.current?.scrollTop ?? 0), 0, box.h) } : { x: 0, y: 0 });
    const taller = !zoomed && layout.height > box.h + 1;
    return (_jsxs("div", { className: "ub-sankey-wide", "data-keep-sheet": "", onPointerLeave: (e) => { if (e.pointerType !== "touch")
            setHover(null); }, children: [_jsx("div", { className: "ub-sankey-heads", "aria-hidden": "true", children: layout.columns.map((c, i) => {
                    // a column half off the left edge keeps its name in view, over the part that still shows
                    const x = c.x * view.sx + view.tx, left = Math.max(0, x), right = i === layout.columns.length - 1 ? Math.max(x + c.width * view.sx, box.w) : x + c.width * view.sx;
                    return right > 0 && (_jsx("div", { className: "ub-sankey-head", "data-hub": c.col === 0 ? "" : undefined, "data-tight": right - left < metrics.line * 8 ? "" : undefined, style: { left: pct(left), width: pct(right - left) }, children: right - left >= metrics.line * 3 && _jsxs(_Fragment, { children: [_jsx("strong", { children: c.title }), _jsx("span", { children: money(c.total) })] }) }, c.col));
                }) }), !zoomed && layout.moreLeft > 0 && _jsx(IconButton, { className: "ub-sankey-more", "data-side": "left", size: "sm", variant: "default", icon: "chevron-left", label: `Show the column to the left (${layout.moreLeft} hidden)`, onClick: () => setStart(layout.start - 1) }), !zoomed && layout.moreRight > 0 && _jsx(IconButton, { className: "ub-sankey-more", "data-side": "right", size: "sm", variant: "default", icon: "chevron-right", label: `Show the column to the right (${layout.moreRight} hidden)`, onClick: () => setStart(layout.start + 1) }), _jsxs("div", { ref: area, className: "ub-sankey-area", children: [_jsx("div", { ref: scroll, className: "ub-sankey-scroll", "data-taller": taller ? "" : undefined, children: _jsxs("svg", { ref: svg, className: "ub-sankey", role: "group", "aria-label": label, "aria-describedby": `${uid}-how`, "data-tracing": at && !at.touch ? "" : undefined, "data-moving": moving ? "" : undefined, "data-dragging": zoom.dragging ? "" : undefined, "data-whole": zoomed && zoom.level ? "" : undefined, viewBox: `0 0 ${box.w} ${zoomed ? box.h : layout.height}`, style: { "--sankey-w": `${box.w}px`, "--sankey-h": `${zoomed ? box.h : layout.height}px` }, onClick: onClick, onPointerDown: onDown, onPointerMove: onMove, onPointerUp: zoom.up, onPointerCancel: zoom.up, onKeyDown: onKeyDown, onFocus: onFocus, onBlur: (e) => { if (!e.currentTarget.contains(e.relatedTarget))
                                setHover(null); }, children: [_jsx("g", { transform: zoomed ? `translate(${view.tx} ${view.ty}) scale(${view.sx} ${view.s})` : undefined, children: _jsx(Marks, { layout: layout, on: on, dim: dim, selected: selected, tabId: tabId, uid: uid, money: money, least: 1 / view.s }) }), _jsx(Labels, { labels: labels, on: on, dim: dim, selected: selected })] }) }), _jsxs("p", { id: `${uid}-how`, className: "ub-sr-only", children: ["Arrow keys move between boxes, Enter selects one and opens it, Space opens or closes it.", zoomed && " Plus and minus zoom, 0 shows everything, Shift with an arrow moves the view."] }), zoomed && (_jsxs("div", { className: "ub-sankey-zoom", role: "group", "aria-label": "Zoom", "data-density": "compact", children: [_jsx(IconButton, { icon: "minus", size: "sm", label: "Zoom out (\u2212)", disabled: zoom.whole, onClick: () => zoom.by(1 / 1.4) }), _jsxs("output", { children: [Math.round(view.z * 100), "%"] }), _jsx(IconButton, { icon: "plus", size: "sm", label: "Zoom in (+)", disabled: view.z >= ZOOM_MAX - 1e-6, onClick: () => zoom.by(1.4) }), _jsx(IconButton, { icon: "zoom-fit", size: "sm", label: "Show everything (0)", disabled: zoom.whole, onClick: zoom.all })] })), _jsx(Datatip, { content: tipBox && at ? tipFor(tree, tipBox, at.flow, money, selected) : null, x: tipAt.x, y: tipAt.y, touch: at?.touch })] })] }));
}
const byKeyboard = (el) => { try {
    return el.matches(":focus-visible");
}
catch {
    return false;
} };
const tone = (b) => (b.col === 0 ? "hub" : b.fold ? "fold" : b.color == null ? "neutral" : undefined);
const paint = (name, color) => (color == null ? undefined : { [name]: fill(color) });
/** Bars, flows and fans. Only redrawn when the layout or the traced path changes, not on every step of a zoom. */
const Marks = memo(function Marks({ layout, on, dim, selected, tabId, uid, money, least }) {
    const m = layout.metrics, fans = new Map();
    const fanOf = (b) => {
        const left = b.side === "in", key = `${b.color ?? "none"}${left ? "l" : "r"}`;
        if (!fans.has(key))
            fans.set(key, { id: `${uid}-${key}`, color: b.color, left, tone: tone(b) });
        return `url(#${fans.get(key).id})`;
    };
    const length = Math.min(m.nodeWidth * FAN, layout.step * 0.3);
    const boxes = layout.boxes.map((b) => {
        const kind = b.node?.kind, closed = b.openable && !b.opened && !b.fold; // a fan beside a fold's count would read as a minus sign
        // As far out as the fan and the same the other way, where the flow into it is, which means the same box. So the middle of the
        // target is always the bar, never the first letter of the label, which lies over the fan
        const hitX = closed ? length + m.nodeWidth * 0.3 : m.nodeWidth * 0.3;
        const hitTop = Math.min(b.slot0, b.y0), hitH = Math.max(b.slot1, b.y1) - hitTop;
        return (_jsxs("g", { className: "ub-sankey-node", role: "button", tabIndex: b.id === tabId ? 0 : -1, "data-box": b.id, "data-tone": tone(b), "data-on": on.has(b.id) ? "" : undefined, "data-dim": dim.has(b.id) ? "" : undefined, "aria-label": `${kind ? `${kind}: ` : ""}${b.label}, ${money(b.value)}`, "aria-expanded": b.openable ? b.opened : undefined, "aria-current": b.id === selected ? "true" : undefined, children: [_jsx("rect", { className: "ub-sankey-hit", x: b.x0 - hitX, y: hitTop, width: m.nodeWidth + (closed ? hitX * 2 : m.nodeWidth * 1.2), height: hitH }), closed && _jsx("g", { className: "ub-sankey-fan", fill: fanOf(b), children: fanPaths(b, length, m.line).map((d, i) => _jsx("path", { d: d }, i)) }), _jsx("rect", { className: "ub-sankey-bar", x: b.x0, y: Math.min(b.y0, (b.y0 + b.y1 - 2 * least) / 2), width: b.x1 - b.x0, height: Math.max(2 * least, b.y1 - b.y0), style: paint("--node", b.fold ? undefined : b.color) })] }, b.id));
    });
    return (_jsxs(_Fragment, { children: [_jsx("defs", { children: [...fans.values()].map((f) => (_jsxs("linearGradient", { id: f.id, x1: f.left ? 1 : 0, x2: f.left ? 0 : 1, y1: 0, y2: 0, style: paint("--fan", f.color), children: [_jsx("stop", { offset: 0, className: "ub-sankey-fan-from" }), _jsx("stop", { offset: 1, className: "ub-sankey-fan-to" })] }, f.id))) }), _jsx("g", { children: layout.flows.map((f) => _jsx("path", { className: "ub-sankey-link", "data-flow": f.id, "data-tone": f.color == null || f.far.fold?.reason === "filter" ? "neutral" : undefined, "data-on": on.has(f.near.id) && on.has(f.far.id) ? "" : undefined, "data-dim": dim.has(f.far.id) ? "" : undefined, d: flowPath(f, least), style: paint("--flow", f.color) }, f.id)) }), _jsx("g", { children: boxes })] }));
});
const Labels = memo(function Labels({ labels, on, dim = EMPTY, selected }) {
    return (_jsx("g", { "aria-hidden": "true", children: labels.map((l) => (_jsx("g", { className: "ub-sankey-label", "data-label": l.id, "data-tone": tone(l.box), "data-on": on.has(l.id) ? "" : undefined, "data-dim": dim.has(l.id) ? "" : undefined, "data-selected": l.id === selected ? "" : undefined, transform: `translate(${Math.round(l.x * 10) / 10} ${Math.round(l.top * 10) / 10})`, children: l.lines.map((line, i) => (_jsx("text", { y: Math.round((line.y - l.top) * 10) / 10, dominantBaseline: "central", children: line.parts.map((p, j) => _jsx("tspan", { "data-role": p.role, dx: j ? "0.45em" : undefined, children: p.text }, p.role)) }, i))) }, l.id))) }));
});
/** What the hover card says about a box, or about the flow into it. */
function tipFor(tree, box, flow, money, selected) {
    const up = box.up, hub = tree.root, nouns = box.node?.nouns, n = box.node?.kids.length ?? 0;
    const facts = up ? [{ label: `Of ${hub.label}`, value: share(box.value, hub.value) }] : [];
    if (up && up.id !== hub.id)
        facts.push({ label: `Of ${up.label}`, value: share(box.value, up.value) });
    const hint = box.fold ? (box.fold.reason === "filter" ? "Left out by the filter. Press to show them." : "Put together to leave room for the rest. Press to show each one.")
        : !box.openable ? undefined
            : !box.opened ? `Press to open its ${n} ${nouns?.[n === 1 ? 0 : 1] ?? (n === 1 ? "part" : "parts")}.`
                : box.id === selected ? "Press again to close it." : undefined;
    const title = flow && up ? (box.side === "in" ? `${box.label} to ${up.label}` : `${up.label} to ${box.label}`) : box.label;
    return { title, figure: money(box.value), facts, hint };
}
// ---------- narrow screens: one parent and its children at a time ----------
function Steps({ tree, money, label, selected, metrics, measure, sides, side, setSide, width, go }) {
    const here = (selected && tree.byId.get(selected)) || tree.root, isHub = here === tree.root;
    const has = (s) => tree.root.kids.some((k) => k.side === s);
    // a leaf shows among its siblings, so the last step is not a dead end
    const parent = here.kids.length || !here.up ? here : here.up;
    // the row the picture stands in takes what is left of the window. The picture fills it, and in larger type when that fits
    const room = useRef(null), free = useBox(room), across = free?.w ?? width, down = free?.h ?? 0;
    const from = parent === tree.root ? (isHub ? side : here.side) : parent.side;
    const { layout, large, least } = useMemo(() => {
        const type = (size) => { const line = (metrics.line * size) / metrics.textLabel; return { ...metrics, textLabel: size, line, slot: line * 2.5, gap: metrics.gap / 2 }; };
        const at = (size, tall) => layoutBranch(tree, parent.id, from, across, type(size), tall);
        const least = at(metrics.textLabel, 0).height, large = down > 0 && at(metrics.textRow, 0).height <= down;
        return { layout: at(large ? metrics.textRow : metrics.textLabel, down), large, least };
    }, [tree, parent, from, across, down, metrics]);
    const m = layout.metrics;
    const labels = useMemo(() => placeLabels({ ...layout, boxes: layout.boxes.slice(1) }, { format: money, measure, width: across - m.line * 1.6, height: layout.height, leads: false }), [layout, money, measure, across, m]);
    const on = useMemo(() => new Set(here === parent ? [] : [here.id]), [here, parent]);
    const press = (e) => { const id = e.target.closest("[data-box]")?.dataset.box; if (id)
        go(id); return !!id; };
    const kids = layout.boxes.slice(1);
    return (_jsxs("section", { className: "ub-sankey-steps", "aria-label": label, children: [!isHub && _jsx(SankeyPath, { tree: tree, id: here.id, go: go }), _jsxs("div", { className: "ub-sankey-step-head", children: [_jsx("h3", { className: "ub-heading", "data-size": "sub", children: here.label }), _jsx("span", { className: "ub-sankey-figure", "data-size": "sm", children: money(here.value) }), !isHub && _jsx(Meters, { tree: tree, node: here })] }), isHub && has("in") && has("out") && (_jsx(ToggleGroup, { label: "Direction", labelHidden: true, className: "ub-sankey-side", options: [{ value: "in", label: sides.in }, { value: "out", label: sides.out }], value: side, onValueChange: (v) => setSide(v) })), _jsx("div", { ref: room, className: "ub-sankey-room", "data-live": free ? "" : undefined, style: free ? { minHeight: `${Math.ceil(least)}px` } : undefined, children: _jsxs("svg", { className: "ub-sankey", "data-type": large ? "large" : undefined, role: "group", "aria-label": here === parent ? `What ${parent.label} is made of` : `Beside the rest of ${parent.label}`, viewBox: `0 0 ${across} ${layout.height}`, onClick: press, onKeyDown: (e) => { if ((e.key === "Enter" || e.key === " ") && press(e))
                        e.preventDefault(); }, children: [_jsx("rect", { className: "ub-sankey-bar ub-sankey-trunk", "data-tone": tone({ col: parent === tree.root ? 0 : 1, color: parent.color }), style: paint("--node", parent.color), x: layout.boxes[0].x0, y: layout.boxes[0].y0, width: m.nodeWidth, height: layout.boxes[0].y1 - layout.boxes[0].y0 }), layout.flows.map((f) => _jsx("path", { className: "ub-sankey-link", "data-tone": f.color == null ? "neutral" : undefined, "data-on": on.has(f.id) ? "" : undefined, d: flowPath(f), style: paint("--flow", f.color) }, f.id)), kids.map((b) => (_jsxs("g", { className: "ub-sankey-node", role: "button", tabIndex: 0, "data-box": b.id, "data-tone": tone(b), "aria-current": b.id === here.id ? "true" : undefined, "aria-label": `${b.label}, ${money(b.value)}`, children: [_jsx("rect", { className: "ub-sankey-hit", x: b.x0, y: b.slot0, width: across - b.x0 - 1, height: b.slot1 - b.slot0 }), _jsx("rect", { className: "ub-sankey-bar", x: b.x0, y: b.y0, width: m.nodeWidth, height: Math.max(2, b.y1 - b.y0), style: paint("--node", b.color) }), b.openable && _jsx(Icon, { name: "chevron-right", x: across - m.line - 1, y: (b.slot0 + b.slot1 - m.line) / 2, width: m.line, height: m.line })] }, b.id))), _jsx(Labels, { labels: labels, on: on, selected: here.id })] }) }), here.description && _jsx("p", { className: "ub-small", children: here.description })] }));
}
/** Where a box sits, from the hub down. Every step goes there. */
function SankeyPath({ tree, id, go }) {
    const steps = pathTo(tree, id);
    if (!steps.length)
        return null;
    return (_jsx("nav", { className: "ub-sankey-path", "aria-label": "Where this sits", children: _jsx("ol", { className: "ub-breadcrumb", "data-sep": "chevron", children: steps.map((n) => _jsx("li", { children: _jsx("button", { type: "button", onClick: () => go(n.id), children: n.label }) }, n.id)) }) }));
}
/** Its share of the whole, and of the box it came from. */
export function Meters({ tree, node }) {
    const { root } = tree, up = node.up;
    return (_jsxs("div", { className: "ub-sankey-meters", children: [node !== root && _jsx(Meter, { label: `Of ${root.label}`, value: node.value, max: root.value, series: node.color }), up && up !== root && _jsx(Meter, { label: `Of ${up.label}`, value: node.value, max: up.value, series: node.color })] }));
}
// ---------- measuring ----------
/** The element's size, once it has one. With no layout engine (server, tests) it stays null unless a width is given. */
export function useBox(ref, width) {
    const [size, setSize] = useState(width ? { w: width, h: 0 } : null);
    useLayoutEffect(() => {
        const el = ref.current;
        if (!el || width)
            return;
        const read = () => { const w = Math.round(el.clientWidth), h = Math.round(el.clientHeight); if (w > 0)
            setSize((s) => (s && s.w === w && s.h === h ? s : { w, h })); };
        read();
        if (typeof ResizeObserver === "undefined")
            return;
        const ro = new ResizeObserver(read);
        ro.observe(el);
        return () => ro.disconnect();
    }, [ref, width]);
    return width ? { w: width, h: 0 } : size;
}
/** Sizes from the tokens, and real letter widths once the fonts are in; read again when look or mode changes. */
function useType(ref) {
    const [type, setType] = useState({ metrics: METRICS, measure: estimate });
    useEffect(() => {
        let live = true;
        const read = () => {
            const el = ref.current;
            if (!live || !el)
                return;
            const cs = getComputedStyle(el), rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
            const px = (name, or) => { const raw = cs.getPropertyValue(name).trim(), v = parseFloat(raw); return Number.isFinite(v) ? (raw.endsWith("rem") ? v * rem : v) : or; };
            const line = px("--chart-label-line", METRICS.line);
            // under a finger a row takes at least 24px, however thin its bar: more small ones are gathered up, and each can be hit
            const slot = finger?.matches ? Math.max(line, px("--space-6", 24)) : line;
            const metrics = {
                nodeWidth: px("--chart-node-width", METRICS.nodeWidth), gap: px("--chart-node-gap", METRICS.gap), line, slot, colMin: px("--chart-col-min", METRICS.colMin), pitch: px("--chart-col-pitch", METRICS.pitch),
                textLabel: px("--text-xs", METRICS.textLabel), textLead: px("--text-lg", METRICS.textLead), textHub: px("--text-xl", METRICS.textHub), textRow: px("--text-base", METRICS.textRow),
            };
            const pen = typeof CanvasRenderingContext2D === "undefined" ? null : document.createElement("canvas").getContext("2d");
            const get = (name) => cs.getPropertyValue(name).trim(), cache = new Map();
            const ui = get("--font-ui"), data = get("--font-data"), display = get("--font-display"), strong = get("--font-weight-figure") || "700";
            const measure = !pen || !ui ? estimate : (text, size, role) => {
                const key = `${role}|${size}|${text}`;
                let w = cache.get(key);
                if (w === undefined) {
                    pen.font = role === "name" ? `600 ${size}px ${ui}` : role === "value" ? `400 ${size}px ${data}` : `${strong} ${size}px ${display}`;
                    w = pen.measureText(text).width * 1.02;
                    cache.set(key, w);
                }
                return w;
            };
            setType({ metrics, measure });
        };
        const finger = typeof matchMedia === "undefined" ? null : matchMedia("(pointer: coarse)");
        read();
        document.fonts?.ready.then(read);
        if (!finger)
            return () => { live = false; };
        finger.addEventListener?.("change", read); // a trackpad was clipped on, or taken off
        const off = onThemeChange(() => { read(); document.fonts?.ready.then(read); });
        return () => { live = false; off(); finger.removeEventListener?.("change", read); };
    }, [ref]);
    return type;
}
/** At which zoom the height and the width each just fit, and the smaller of the two: everything shows. */
function limits({ layout: l, box: b, tail }) {
    const x = l.columns.at(-1)?.x ?? 0, down = Math.min(1, b.h / l.height), across = Math.min(1, Math.max(0.1, x > 0 ? Math.min((b.w - Math.min(tail, l.step)) / x, b.w / (x + l.step)) : 1));
    return { down, across, low: Math.min(down, across) };
}
/** The zoom, as the scale of each side. */
const scales = (z, f) => { const { down, across } = limits(f); return { s: Math.max(z, down), sx: Math.max(z, across) }; };
/** How wide the chart is: the last column needs room for its labels, which don't shrink. */
const wide = (sx, { layout: l, tail }) => (l.columns.at(-1)?.x ?? 0) * sx + Math.max(Math.min(tail, l.step), l.step * Math.min(1, sx)) + l.metrics.nodeWidth * Math.max(0, sx - 1);
/** The nearest view to the one asked for that leaves no empty side: what fits is centred, the rest stops at its edges. */
function settle(v, frame) {
    const { layout: l, box: b } = frame, { low } = limits(frame), z = clamp(v.z, low, ZOOM_MAX), { s, sx } = scales(z, frame), w = wide(sx, frame), h = l.height * s;
    return { z, s, sx, tx: w <= b.w + 0.5 ? (b.w - w) / 2 : clamp(v.tx, b.w - w, 0), ty: h <= b.h + 0.5 ? (b.h - h) / 2 : clamp(v.ty, b.h - h, 0), all: z <= low + 1e-6 && low < 1 - 1e-6 };
}
/** Everything, as large as it goes. */
const ALL = { z: 0, tx: 0, ty: 0 };
/** Moved sideways, and no further than it takes, until a box's column shows whole, with the one its branch opened into where both fit. */
function bring(v, b, frame) {
    const { layout: l, box } = frame, at = l.columns.findIndex((c) => c.col === b.col), end = l.columns.length - 1;
    const left = (i) => l.columns[i].x * v.sx, right = (i) => (i >= end ? wide(v.sx, frame) : left(i + 1));
    const next = b.opened && b.col !== 0 ? at + (b.side === "in" ? -1 : 1) : at, [lo, hi] = next >= 0 && next <= end && Math.abs(right(Math.max(at, next)) - left(Math.min(at, next))) <= box.w + 1 ? [Math.min(at, next), Math.max(at, next)] : [at, at];
    if (left(lo) + v.tx >= -1 && right(hi) + v.tx <= box.w + 1)
        return v.tx;
    if (left(lo) + v.tx < 0)
        return -left(lo);
    // off the right: start on a whole column, so that nothing is cut at either side
    let first = lo;
    while (first > 0 && right(hi) - left(first - 1) <= box.w + 1)
        first--;
    return -left(first);
}
/** Full size, with this box's column in the middle of the whole ones that fit beside it. */
function aim(b, frame) {
    const { layout: l, box } = frame, at = l.columns.findIndex((c) => c.col === b.col), { s, sx } = scales(1, frame);
    const n = clamp(Math.floor((box.w + 1) / (l.step * sx)), 1, l.columns.length), before = b.side === "in" && b.col !== 0 ? Math.ceil((n - 1) / 2) : Math.floor((n - 1) / 2);
    return settle({ z: 1, tx: -l.columns[clamp(at - before, 0, l.columns.length - n)].x * sx, ty: box.h / 2 - ((b.y0 + b.y1) / 2) * s }, frame);
}
function useZoom(svg, layout, box, tail, active, ready, anchor, selected, last, [state, setState]) {
    // It opens at full size, where every name and amount has its room, on what is chosen, else on what was opened last, else on the
    // hub. The state is null until the reader moves it or picks something, so until then it opens afresh at any size
    const [dragging, setDragging] = useState(false);
    const frame = { layout, box, tail }, { low } = limits(frame), box0 = (id) => (id === null ? undefined : layout.boxes.find((x) => x.id === id));
    const now = state ?? aim(box0(selected) ?? box0(last) ?? layout.boxes.find((x) => x.col === 0) ?? layout.boxes[0], frame);
    const live = useRef({ ...frame, view: now, active });
    live.current = { ...live.current, ...frame, active };
    if (!state)
        live.current.view = now;
    const drag = useRef({ points: new Map(), from: null, /** How far apart the fingers were and at what zoom, and the point of the chart between them. */ pinch: null, moved: false, over: 0, until: 0 });
    const set = useCallback((v) => {
        const next = settle(v, live.current);
        live.current.view = next;
        setState(next);
    }, [setState]);
    const to = useCallback((zoom, x = live.current.box.w / 2, y = live.current.box.h / 2) => {
        const v = live.current.view, z = clamp(zoom, limits(live.current).low, ZOOM_MAX), { s, sx } = scales(z, live.current);
        set({ z, tx: x - (x - v.tx) * (sx / v.sx), ty: y - (y - v.ty) * (s / v.s) });
    }, [set]);
    const pan = useCallback((dx, dy) => { const v = live.current.view; set({ ...v, tx: v.tx + dx, ty: v.ty + dy }); }, [set]);
    // the chart changed under the view: the zoom stays, the box that was pressed stays where it was, and what it opened gets room
    const before = useRef(null), drawn = useRef(now);
    useLayoutEffect(() => {
        if (!ready)
            return; // not measured yet
        const prev = before.current, old = state ? live.current.view : drawn.current, pressed = anchor.current;
        before.current = { layout, active, selected, box };
        anchor.current = null;
        if (!active) {
            drag.current.points.clear();
            return;
        }
        const pad = layout.metrics.line * 2;
        /** With this box in sight, up and down as well. */
        const show = (b, v) => {
            const at = settle(v, live.current), y = ((b.y0 + b.y1) / 2) * at.s + at.ty;
            set({ z: at.z, tx: bring(at, b, live.current), ty: y < 0 || y > box.h ? box.h / 2 - (y - at.ty) : at.ty - Math.min(0, y - pad) - Math.max(0, y - (box.h - pad)) });
        };
        // back from the narrow view: where it was, unless something else has been chosen there
        if (!prev && state) {
            const b = box0(selected);
            return b ? show(b, state) : set(state.all ? ALL : state);
        }
        if (!prev?.active)
            return setState(null);
        if (!state && !pressed && prev.selected === selected)
            return; // nothing touched yet: it opens afresh
        if (old.all && !selected)
            return set(ALL); // everything stays everything, until something is chosen
        const resized = prev.box.w !== box.w || prev.box.h !== box.h;
        // where a box stood on the screen before the change, and whether it could be seen
        const place = (x) => { const px = x.x0 * old.sx + old.tx, py = ((x.y0 + x.y1) / 2) * old.s + old.ty; return { px, py, seen: px >= 0 && px <= prev.box.w && py >= 0 && py <= prev.box.h }; };
        const hub = layout.boxes.find((x) => x.col === 0), then = (b) => b && prev.layout.boxes.find((x) => x.id === b.id);
        // a turned tablet with nothing chosen keeps what was in the middle
        const middle = () => { let best, near = Infinity; for (const x of prev.layout.boxes) {
            const p = place(x), d = Math.hypot(p.px - prev.box.w / 2, p.py - prev.box.h / 2);
            if (d < near && box0(x.id)) {
                near = d;
                best = x;
            }
        } return best && box0(best.id); };
        const b = box0(pressed) ?? box0(selected) ?? middle() ?? hub ?? layout.boxes[0];
        // the panel has closed on a view far from the hub, whose own columns are blank there: go back to where they are
        if (prev.selected && !selected && !resized && hub) {
            const inside = layout.columns.filter((c) => c.x * old.sx + old.tx >= -1 && c.x * old.sx + old.tx < box.w - pad);
            const blank = inside.filter((c) => !layout.boxes.some((x) => x.col === c.col && x.y1 * old.s + old.ty > 0 && x.y0 * old.s + old.ty < box.h));
            if (blank.length * 2 >= inside.length)
                return set({ z: old.z, tx: old.tx, ty: box.h / 2 - ((hub.y0 + hub.y1) / 2) * old.s });
        }
        const { s, sx } = scales(old.z, live.current), was = then(b), stood = was && place(was);
        // held where it was; one that wasn't there, or not in sight, is brought into view
        const v = { z: old.z, tx: stood ? stood.px - b.x0 * sx : old.tx, ty: stood ? stood.py - ((b.y0 + b.y1) / 2) * s : old.ty };
        if (pressed || selected || resized)
            return show(b, v);
        set(v);
    }, [layout, active, ready, box.w, box.h, selected, set]); // eslint-disable-line react-hooks/exhaustive-deps
    useLayoutEffect(() => { drawn.current = now; });
    useEffect(() => {
        const el = svg.current;
        if (!el || !active)
            return;
        // React listens for wheel passively, and this one has to stop the page from scrolling
        const wheel = (e) => {
            e.preventDefault();
            const unit = e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? live.current.box.h : 1, dx = e.deltaX * unit, dy = e.deltaY * unit;
            const r = el.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
            // a trackpad pinch arrives as ctrl+wheel; a mouse wheel moves in big whole steps; a two-finger scroll in small ones
            const mouse = e.deltaMode !== 0 || (!dx && Math.abs(dy) >= 50 && Number.isInteger(dy));
            if (e.ctrlKey || e.metaKey)
                to(live.current.view.z * Math.exp(-dy * 0.01), x, y);
            else if (mouse && !e.shiftKey)
                to(live.current.view.z * Math.exp(-dy * 0.0015), x, y);
            else if (e.shiftKey && !dx)
                pan(-dy, 0);
            else
                pan(-dx, -dy);
        };
        el.addEventListener("wheel", wheel, { passive: false });
        return () => el.removeEventListener("wheel", wheel);
    }, [svg, active, to, pan]);
    useEffect(() => {
        const el = svg.current;
        if (!el || !active)
            return;
        // two fingers are always the chart's; one is the page's while everything shows (touch-action in sankey.css)
        const two = (e) => { if (e.touches.length > 1 && e.cancelable)
            e.preventDefault(); };
        el.addEventListener("touchstart", two, { passive: false });
        el.addEventListener("touchmove", two, { passive: false });
        return () => { el.removeEventListener("touchstart", two); el.removeEventListener("touchmove", two); };
    }, [svg, active]);
    const pair = (points) => { const [a, b] = [...points.values()]; const r = svg.current.getBoundingClientRect(); return { d: Math.max(1, Math.hypot(a[0] - b[0], a[1] - b[1])), x: (a[0] + b[0]) / 2 - r.left, y: (a[1] + b[1]) / 2 - r.top }; };
    /** A finger came or went: what is left on the chart starts from here. */
    const regrip = () => {
        const d = drag.current, view = live.current.view, [p] = [...d.points.values()];
        if (d.points.size > 1) {
            const p = pair(d.points);
            d.pinch = { d: p.d, z: view.z, x: (p.x - view.tx) / view.sx, y: (p.y - view.ty) / view.s };
        }
        else
            d.pinch = null;
        d.from = p ? { x: p[0], y: p[1], view } : null;
        d.over = 0;
    };
    const hold = (id) => { try {
        svg.current?.setPointerCapture(id);
    }
    catch { /* not every pointer can be captured */ } };
    const end = (id, clicks) => {
        const d = drag.current;
        if (!d.points.delete(id))
            return;
        regrip();
        if (d.points.size)
            return;
        if (d.moved && clicks)
            d.until = Date.now() + 300;
        d.moved = false;
        setDragging(false);
    };
    return {
        view: active ? now : REST, dragging,
        by: (f) => to(live.current.view.z * f),
        all: () => set(ALL),
        /** Bring a box, and room for its label, into view. */
        ensure: (id) => {
            const b = layout.boxes.find((x) => x.id === id);
            if (!active || !b)
                return;
            const v = live.current.view, pad = layout.metrics.line * 2, y = ((b.y0 + b.y1) / 2) * v.s + v.ty;
            pan(bring(v, { ...b, opened: false }, live.current) - v.tx, y < pad ? pad - y : y > box.h - pad ? box.h - pad - y : 0);
        },
        key: (e) => {
            const arrow = { ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
            if (e.key === "+" || e.key === "=")
                to(live.current.view.z * 1.25);
            else if (e.key === "-" || e.key === "_")
                to(live.current.view.z / 1.25);
            else if (e.key === "0")
                set(ALL);
            else if (e.shiftKey && arrow)
                pan(arrow[0] * box.w * 0.2, arrow[1] * box.h * 0.2);
            else
                return false;
            return true;
        },
        /** Everything is in view. */
        whole: now.z <= low + 1e-6,
        /** Its height is, so there is nothing to pan up or down. */
        level: layout.height * now.s <= box.h + 0.5,
        down: (e) => {
            const d = drag.current;
            if (!active || (e.pointerType === "mouse" && e.button !== 0))
                return;
            if (e.isPrimary)
                d.points.clear(); // the first finger down: any other still listed was lost
            d.points.set(e.pointerId, [e.clientX, e.clientY]);
            if (d.points.size === 1)
                d.moved = false;
            if (d.points.size === 2) {
                d.moved = true;
                for (const id of d.points.keys())
                    hold(id);
            }
            regrip();
        },
        /** True while it is dragging or pinching. */
        move: (e) => {
            const d = drag.current;
            if (!active || !d.points.has(e.pointerId))
                return false;
            if (e.pointerType === "mouse" && !e.buttons) {
                end(e.pointerId, false);
                return false;
            } // let go outside the chart
            d.points.set(e.pointerId, [e.clientX, e.clientY]);
            if (d.pinch) {
                // that point stays between them, also when both travel
                const at = pair(d.points), l = live.current, z = clamp(d.pinch.z * (at.d / d.pinch.d), limits(l).low, ZOOM_MAX), { s, sx } = scales(z, l);
                set({ z, tx: at.x - d.pinch.x * sx, ty: at.y - d.pinch.y * s });
                return true;
            }
            if (!d.from)
                return false;
            const touch = e.pointerType === "touch", dx = e.clientX - d.from.x, dy = e.clientY - d.from.y;
            // a fingertip rolls a little in a plain tap
            if (!d.moved && Math.hypot(dx, dy) > (touch ? 10 : 4)) {
                d.moved = true;
                setDragging(true);
                hold(e.pointerId);
            }
            if (!d.moved)
                return false;
            set({ ...d.from.view, tx: d.from.view.tx + dx, ty: d.from.view.ty + dy });
            // the chart can fill a phone: once it is at its top or foot, the rest of a finger's way moves the page
            if (touch && live.current.layout.height * d.from.view.s > live.current.box.h + 0.5) {
                const over = dy - (live.current.view.ty - d.from.view.ty);
                if (Math.abs(over - d.over) >= 1) {
                    window.scrollBy({ top: d.over - over, behavior: "instant" });
                    d.over = over;
                }
            }
            return true;
        },
        up: (e) => end(e.pointerId, e.type !== "pointercancel"),
        /** The click that ends a drag is not a click. */
        swallow: () => { const yes = Date.now() < drag.current.until; drag.current.until = 0; return yes; },
    };
}
