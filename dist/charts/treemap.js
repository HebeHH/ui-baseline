import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useContext, useLayoutEffect, useRef, useState } from "react";
import { hierarchy, treemap, treemapSquarify } from "d3-hierarchy";
import { formatter, share } from "../lib/format.js";
import { useMaybeShared, useValue } from "../state/index.js";
import { Label, lineWidth } from "./axis.js";
import { ExpandedHeight } from "./frame.js";
import { clip, distinct, LINE, num, pct, px, str, TEXT, textWidth, TICK, wrap } from "./geometry.js";
import { Canvas, ChartBox, chartName, CONTEXT, Framed, listed, painter, Tiers, useSelection, Variants } from "./plot.js";
function treeOf(data, f, rootName) {
    const byId = new Map(data.map((r) => [str(r[f.id]), { id: str(r[f.id]), name: str(r[f.label]), short: str(r[f.short]) || undefined, v: num(r[f.value]) ?? 0, group: f.colorBy ? str(r[f.colorBy]) : "", kids: [], up: null }]));
    const loose = [];
    for (const r of data) {
        const me = byId.get(str(r[f.id])), up = r[f.parent] == null ? undefined : byId.get(str(r[f.parent]));
        if (up) {
            up.kids.push(me);
            me.up = up;
        }
        else
            loose.push(me);
    }
    // the parts first: a row's own sum has to be known before it is put in order
    const tidy = (n) => { n.kids.forEach(tidy); n.kids.sort((a, b) => b.v - a.v); if (!n.v)
        n.v = n.kids.reduce((s, k) => s + k.v, 0); };
    if (loose.length === 1 && loose[0].kids.length) {
        tidy(loose[0]);
        return loose[0];
    }
    const root = { id: "", name: rootName, v: 0, group: "", kids: loose, up: null };
    loose.forEach((n) => (n.up = root));
    tidy(root);
    return root;
}
/** Only what is named (by id, name or group) or lies inside something named, with the sums made again. */
function only(root, names) {
    const cut = (n, up) => {
        if (up && (names.includes(n.id) || names.includes(n.name) || (n.group && names.includes(n.group))))
            return { ...n, up };
        const me = { ...n, up, kids: [] };
        me.kids = n.kids.flatMap((k) => cut(k, me) ?? []).sort((a, b) => b.v - a.v);
        me.v = me.kids.reduce((s, k) => s + k.v, 0);
        return me.kids.length || !up ? me : null;
    };
    return cut(root, null);
}
const find = (n, id) => (n.id === id ? n : n.kids.reduce((hit, k) => hit ?? find(k, id), null));
const HEAD = 22;
/** With `fill`: what the box leaves under the path, in px. Null on the server, which draws `height`. */
function useRoom(ref, on) {
    const [room, setRoom] = useState(null);
    useLayoutEffect(() => {
        const el = ref.current;
        if (!on || !el)
            return;
        const read = () => { const h = el.clientHeight - (el.querySelector(".ub-chart-path")?.offsetHeight ?? 0); if (h > 0)
            setRoom(Math.floor(h)); };
        read();
        if (typeof ResizeObserver === "undefined")
            return;
        const ro = new ResizeObserver(read);
        ro.observe(el);
        return () => ro.disconnect();
    }, [ref, on]);
    return room;
}
/** Parts of a whole by area. Good for "a few big, many small"; for close comparisons use bars. */
export function Treemap(props) {
    const { data, id = "id", parent = "parent", label = "label", value = "value", short = "short", levels = 1, colorBy, open, onOpenChange, bind, bindHighlight, rootName = "All", minShare = 0.004, height = 380, format, colors } = props;
    const room = useRef(null);
    const filled = useRoom(room, props.fill), expanded = useContext(ExpandedHeight);
    const H = expanded ?? filled ?? height;
    const fmt = formatter(format);
    const whole = treeOf(data, { id, parent, label, value, short, colorBy }, rootName);
    const [shared] = useMaybeShared(props.bindShow, { initial: props.show });
    const show = (props.bindShow ? shared : props.show) ?? [];
    const root = show.length ? only(whole, show) : whole;
    const [openId, setOpen] = useValue({ value: bind ? undefined : open, defaultValue: open ?? null, onValueChange: onOpenChange, bind }, null);
    const at = (openId && find(root, openId)) || root;
    const here = at.kids.length ? at : at.up ?? root;
    const deep = root.kids.some((k) => k.kids.length > 1);
    const drill = props.drill ?? deep;
    // colour belongs to the top block (or its group), so it stays the same after opening one
    const groups = distinct(data.filter((r) => str(r[parent]) === whole.id || (!whole.id && r[parent] == null)), colorBy).filter(Boolean);
    const names = colorBy ? groups : whole.kids.length <= 8 ? whole.kids.map((k) => k.name) : [""]; // of everything, so a filter changes no colour
    const color = painter(names, colors, "fill");
    const topOf = (n) => { let t = n; while (t.up && t.up !== root)
        t = t.up; return t; };
    const colorOf = (n) => { const t = topOf(n); return color(colorBy ? t.group : names.length === 1 && !names[0] ? "" : t.name); };
    const pick = useSelection({ highlight: props.highlight, onHighlightChange: props.onHighlightChange, bind: bindHighlight }, [...new Set([...groups, ...data.flatMap((r) => [str(r[id]), str(r[label])])])]);
    const on = (n) => { for (let t = n; t; t = t.up)
        if (pick.any && pick.on(t.id, t.name, t.group))
            return true; return !pick.any; };
    const total = here.kids.reduce((s, k) => s + Math.max(0, k.v), 0);
    const fold = (kids, up) => {
        const big = kids.filter((k) => k.v > 0 && k.v / total >= minShare), small = kids.filter((k) => k.v > 0 && k.v / total < minShare);
        return small.length < 2 ? [...big, ...small] : [...big, { id: `${up.id}…`, name: `${small.length} smaller`, v: small.reduce((s, k) => s + k.v, 0), group: "", kids: [], up }];
    };
    const pack = { node: here, kids: fold(here.kids, here).map((k) => ({ node: k, kids: levels === 2 && k.kids.length > 1 ? fold(k.kids, k).map((c) => ({ node: c, kids: [] })) : [] })) };
    // The layout is made for one typical width on each side of the breakpoint and stretched to the real one,
    // so tiles don't regroup while a window is resized or when the page hydrates.
    const lay = (kind) => {
        const W = kind === "narrow" ? 310 : 820;
        const h = hierarchy(pack, (d) => d.kids).sum((d) => (d.kids.length ? 0 : Math.max(0, d.node.v)));
        const out = treemap().size([W, H]).tile(treemapSquarify.ratio(1.3)).paddingTop((n) => (n.depth === 1 && n.children ? HEAD : 0))(h);
        const tile = (n, top) => ({ node: n.data.node, top, x0: n.x0 / W, x1: n.x1 / W, y0: n.y0, y1: n.y1 });
        const tops = out.children ?? [];
        return { tiles: tops.flatMap((t) => (t.children ? t.children.map((c) => tile(c, t.data.node)) : [tile(t, t.data.node)])), heads: tops.filter((t) => t.children).map((t) => tile(t, t.data.node)) };
    };
    const canOpen = (t) => drill && t.top.kids.length > 1 && t.top !== here;
    const summary = props.summary ?? (here.kids.length ? `${here.name}, ${fmt(here.v)}, in ${here.kids.length} parts. ${listed(here.kids.slice(0, 5).map((k) => `${k.name} ${fmt(k.v)}`))}${here.kids.length > 5 ? `, and ${here.kids.length - 5} more` : ""}.` : "Nothing to show.");
    const trail = [];
    for (let t = here; t; t = t.up)
        trail.unshift(t);
    const plot = (_jsxs(ChartBox, { moveOn: [data, H, here.id, levels, show.join("\u0000")], children: [drill && (_jsxs("nav", { className: "ub-chart-path", "aria-label": "Open part", children: [_jsx("ol", { children: trail.map((n, i) => _jsx("li", { children: i < trail.length - 1 ? _jsx("button", { type: "button", onClick: () => setOpen(n === root ? null : n.id), children: n.name }) : _jsx("span", { "aria-current": "true", children: n.name }) }, n.id)) }), _jsx("span", { className: "ub-value", children: fmt(here.v) })] })), _jsx(Variants, { children: (kind) => {
                    const { tiles, heads } = lay(kind);
                    return (_jsx(Canvas, { name: chartName(props, "Treemap"), summary: summary, height: H, ml: 1, mr: 1, nav: {
                            count: tiles.length,
                            at: (i) => { const t = tiles[i]; return { f: (t.x0 + t.x1) / 2, y: (t.y0 + t.y1) / 2, tip: { kicker: t.node !== t.top ? t.top.name : t.top.group || undefined, swatch: colorOf(t.node), title: t.node.name, figure: fmt(t.node.v), facts: [{ label: `Of ${here === root ? "the total" : here.name}`, value: share(t.node.v, here.v) }], hint: canOpen(t) ? `Click to open ${t.top.name}` : undefined } }; },
                            locate: (f, y) => {
                                const i = tiles.findIndex((t) => f >= t.x0 && f < t.x1 && y >= t.y0 && y < t.y1);
                                if (i >= 0)
                                    return i;
                                // on a block's name: its first tile stands for it
                                const h = heads.find((t) => f >= t.x0 && f < t.x1 && y >= t.y0 && y < t.y1);
                                return h ? tiles.findIndex((t) => t.top === h.node) : null;
                            },
                            select: drill || pick.toggle ? (i) => { const t = tiles[i]; if (canOpen(t))
                                setOpen(t.top.id);
                            else
                                pick.toggle?.(t.node.name); } : undefined,
                        }, children: (active) => (_jsxs(_Fragment, { children: [heads.map((t) => _jsx("rect", { className: "ub-tile", "data-head": "", "data-quiet": on(t.node) ? undefined : "", x: pct(t.x0), width: pct(t.x1 - t.x0), y: px(t.y0), height: px(t.y1 - t.y0), style: { fill: on(t.node) ? colorOf(t.node) : CONTEXT } }, t.node.id)), tiles.map((t, i) => _jsx("rect", { className: "ub-tile", "data-active": active === i ? "" : undefined, "data-quiet": on(t.node) ? undefined : "", x: pct(t.x0), width: pct(t.x1 - t.x0), y: px(t.y0), height: px(t.y1 - t.y0), style: { fill: on(t.node) ? colorOf(t.node) : CONTEXT } }, t.node.id)), _jsx(Tiers, { plan: (w) => [tiles.map((t) => tileLines(t.node, (t.x1 - t.x0) * w, t.y1 - t.y0, fmt)), heads.map((t) => headLine(t, w, fmt))], children: ([inTiles, inHeads]) => (_jsxs(_Fragment, { children: [tiles.map((t, i) => { const l = inTiles[i]; return l && _jsx(Label, { className: l.small ? "ub-label ub-tile-small" : "ub-label", size: l.small ? TICK : TEXT, f: t.x0, dx: l.pad, y: px(l.flat ? (t.y0 + t.y1) / 2 : t.y0 + 4), at: l.flat ? "middle" : "top", lines: l.lines, onFill: on(t.node) }, t.node.id); }), heads.map((t, i) => inHeads[i] && _jsx(Label, { className: "ub-label ub-tile-head", f: t.x0, dx: 6, y: px(t.y0 + HEAD / 2), lines: [inHeads[i]], onFill: on(t.node) }, t.node.id))] })) })] })) }));
                } })] }));
    return (_jsx(Framed, { props: props, parts: {
            items: colorBy ? groups.map((g) => ({ id: g, color: color(g), value: root.kids.filter((k) => k.group === g).reduce((s, k) => s + k.v, 0) })) : [], needed: !!colorBy,
            table: {
                columns: [{ key: "n", label: here === root ? "Part" : `Part of ${here.name}` }, ...(colorBy && here === root ? [{ key: "g", label: colorBy.charAt(0).toUpperCase() + colorBy.slice(1) }] : []), { key: "v", label: "Amount", format: format ?? { kind: "number" } }, { key: "s", label: "Share", format: { kind: "percent" } }],
                rows: here.kids.map((k) => ({ n: k.name, g: k.group, v: k.v, s: here.v ? (k.v / here.v) * 100 : 0 })),
            },
        }, children: props.fill ? _jsx("div", { ref: room, className: "ub-chart-room", children: plot }) : plot }));
}
/**
 * What a tile says. Every tile that can hold some text gets some, in this order: the name whole (then its short
 * form), at the usual size and then smaller; the name cut short; the figure alone. Only slivers under about
 * 24 by 14 px stay blank. The hover card and the table have the full names.
 */
export function tileLines({ name, short, v }, w, h, fmt) {
    if (w < 24 || h < 14)
        return null;
    const flat = h < LINE + 8, pad = w < 60 ? 3 : 6, width = w - 2 * pad;
    const sizes = flat && h < LINE + 2 ? [true] : [false, true];
    const rows = (small) => (flat ? 1 : Math.min(5, Math.floor((h - 7) / (small ? LINE - 1 : LINE))));
    for (const text of short ? [name, short] : [name])
        for (const small of sizes) {
            const size = small ? TICK : TEXT, room = rows(small), lines = wrap(text, width, room, { size });
            if (!lines)
                continue;
            const own = { value: fmt(v) }, last = { text: lines.at(-1), value: fmt(v) };
            return { small, flat, pad, lines: lines.length < room && lineWidth(own, { size }) <= width ? [...lines, own] : lineWidth(last, { size }) <= width ? [...lines.slice(0, -1), last] : lines };
        }
    const cut = clip(short ?? name, width, rows(true), { size: TICK }), letters = cut.join("").length - 1;
    if (letters >= 4 && cut.at(-1).length > 2)
        return { small: true, flat, pad, lines: cut };
    if (textWidth(fmt(v), { size: TICK, face: "data" }) <= width)
        return { small: true, flat, pad, lines: [{ value: fmt(v) }] };
    const one = clip(short ?? name, width, 1, { size: TICK });
    return textWidth(one[0], { size: TICK }) <= width ? { small: true, flat, pad, lines: one } : null;
}
function headLine(t, w, fmt) {
    const width = (t.x1 - t.x0) * w - 12, both = { text: t.node.name, value: fmt(t.node.v) };
    if (lineWidth(both, { bold: true }) <= width)
        return both;
    return width >= 60 ? clip(t.node.name, width, 1, { bold: true })[0] : null;
}
