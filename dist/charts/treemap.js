import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useLayoutEffect, useRef, useState } from "react";
import { hierarchy, treemap, treemapDice, treemapSquarify } from "d3-hierarchy";
import { formatter, share } from "../lib/format.js";
import { useMaybeShared, useValue } from "../state/index.js";
import { Label, lineWidth } from "./axis.js";
import { useTall } from "./frame.js";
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
/** A group's strip with one line of name in it, and what is kept free beside the name. */
const HEAD = 22, HEAD_PAD = 12;
/** Half the paper left between two groups, in px, so neighbours of one colour don't read as one. */
const GAP = 1.5;
/** The strip a group's name gets: one line, or two or three where the group is narrow and tall enough to spare them. */
function headRoom(node, w, h, fmt) {
    const rows = Math.min(3, Math.max(1, 1 + Math.floor((h / 5 - HEAD) / LINE)));
    return HEAD + ((headLines(node, w - HEAD_PAD - 2 * GAP, rows, fmt)?.length ?? 1) - 1) * LINE;
}
/** Squares off the blocks in a box; the ones with parts keep a strip on top for their name. */
function squares(top, w, h, fmt) {
    const root = hierarchy(top, (d) => d.kids).sum((d) => (d.kids.length ? 0 : Math.max(0, d.node.v)));
    const out = treemap().size([w, h]).tile(treemapSquarify.ratio(1.3)).paddingTop((n) => (n.depth === 1 && n.children ? headRoom(n.data.node, n.x1 - n.x0, n.y1 - n.y0, fmt) : 0))(root);
    const at = (n) => ({ node: n.data.node, x0: n.x0, x1: n.x1, y0: n.y0, y1: n.y1 });
    // a group lower than its name and a line of text is one tile: d3 would push its parts out of the chart
    return (out.children ?? []).map((t) => ({ at: at(t), kids: t.y1 - t.y0 < HEAD + 14 ? [] : (t.children ?? []).map(at) }));
}
const areaOf = (g) => (g.kids.length ? g.kids : [g.at]).reduce((s, t) => s + (t.x1 - t.x0) * (t.y1 - t.y0), 0);
/**
 * Every tile and group, across as a share of the width and down in px. When the last and smallest group would be a
 * column too thin for its own name, it lies along the bottom instead: named above its tiles, or, where those are
 * lower than a line of text, beside them. Its tiles keep the same scale as all the others either way.
 */
export function layTiles(pack, w, h, fmt = String) {
    let groups = squares(pack, w, h, fmt);
    const last = groups.at(-1), end = pack.kids.at(-1);
    if (last && end && groups.length > 2 && last.kids.length) {
        const wide = last.at.x1 - last.at.x0;
        if (last.at.y1 - last.at.y0 > 2 * wide && textWidth(last.at.node.name, { bold: true }) > wide - 12) {
            const most = { node: pack.node, kids: pack.kids.slice(0, -1) }, sum = (p) => p.kids.reduce((s, k) => s + Math.max(0, k.node.v), 0);
            const share = Math.max(0, end.node.v) / sum(pack);
            let deep = share * (h - HEAD), rest = squares(most, w, h - HEAD - deep, fmt), beside = deep < 14;
            if (beside) {
                rest = squares(most, w, h - HEAD, fmt);
                deep = (rest.reduce((s, g) => s + areaOf(g), 0) / sum(most)) * end.node.v / w;
                beside = deep < HEAD;
            }
            const x0 = beside ? w * (1 - deep / HEAD) : 0, y0 = beside ? h - HEAD : h - deep;
            const row = hierarchy(end, (d) => d.kids).sum((d) => (d.kids.length ? 0 : Math.max(0, d.node.v)));
            const kids = (treemap().size([w - x0, h - y0]).tile(treemapDice)(row).children ?? []).map((t) => ({ node: t.data.node, x0: x0 + t.x0, x1: x0 + t.x1, y0: y0 + t.y0, y1: y0 + t.y1 }));
            const top = beside ? y0 : y0 - HEAD;
            groups = [...rest, { at: { node: end.node, x0: 0, x1: w, y0: top, y1: h }, kids, head: beside ? { x1: x0 / w, y: (y0 + h) / 2, rows: 1 } : undefined }];
        }
    }
    const apart = groups.some((g) => g.kids.length) ? GAP : 0, eps = 1e-6;
    const tile = (t, g) => {
        const edge = (a, b, end) => (apart && Math.abs(a - b) < eps && Math.abs(b - end) > eps ? apart : 0); // on its group's edge, and not the chart's
        return { node: t.node, top: g.at.node, x0: t.x0 / w, x1: t.x1 / w, y0: t.y0 + edge(t.y0, g.at.y0, 0), y1: t.y1 - edge(t.y1, g.at.y1, h), l: edge(t.x0, g.at.x0, 0), r: edge(t.x1, g.at.x1, w) };
    };
    return {
        tiles: groups.flatMap((g) => (g.kids.length ? g.kids : [g.at]).map((t) => tile(t, g))),
        heads: groups.filter((g) => g.kids.length).map((g) => {
            const t = tile(g.at, g), strip = Math.min(...g.kids.map((k) => k.y0)) - g.at.y0;
            return { ...t, head: g.head ? { ...g.head, y: g.head.y + (t.y0 - g.at.y0) / 2 } : { x1: t.x1, y: (t.y0 + g.at.y0 + strip) / 2, rows: 1 + Math.round((strip - HEAD) / LINE) } };
        }),
    };
}
/** A tile's rect. The gap is taken off in CSS, because an attribute can't mix a share with px; without it there is only no gap. */
const rectOf = (t) => ({ x: pct(t.x0), width: pct(t.x1 - t.x0), y: px(t.y0), height: px(t.y1 - t.y0) });
const gapOf = (t) => (t.l || t.r ? { x: `calc(${pct(t.x0)} + ${t.l}px)`, width: `calc(${pct(t.x1 - t.x0)} - ${t.l + t.r}px)` } : undefined);
const roomOf = (t, w) => (t.x1 - t.x0) * w - t.l - t.r;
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
    const filled = useRoom(room, props.fill), [expanded, onTall] = useTall();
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
    const lay = (kind) => layTiles(pack, kind === "narrow" ? 310 : 820, H, fmt);
    const canOpen = (t) => drill && t.top.kids.length > 1 && t.top !== here;
    const summary = props.summary ?? (here.kids.length ? `${here.name}, ${fmt(here.v)}, in ${here.kids.length} parts. ${listed(here.kids.slice(0, 5).map((k) => `${k.name} ${fmt(k.v)}`))}${here.kids.length > 5 ? `, and ${here.kids.length - 5} more` : ""}.` : "Nothing to show.");
    const trail = [];
    for (let t = here; t; t = t.up)
        trail.unshift(t);
    const plot = (_jsxs(ChartBox, { moveOn: [data, H, here.id, levels, show.join("\u0000")], children: [drill && (_jsxs("nav", { className: "ub-chart-path", "aria-label": "Open part", children: [_jsx("ol", { children: trail.map((n, i) => _jsx("li", { children: i < trail.length - 1 ? _jsx("button", { type: "button", onClick: () => setOpen(n === root ? null : n.id), children: n.name }) : _jsx("span", { "aria-current": "true", children: n.name }) }, n.id)) }), _jsx("span", { className: "ub-value", children: fmt(here.v) })] })), _jsx(Variants, { children: (kind) => {
                    const { tiles, heads } = lay(kind);
                    return (_jsx(Canvas, { name: chartName(props, "Treemap"), summary: summary, height: H, ml: 1, mr: 1, nav: {
                            count: tiles.length,
                            at: (i) => { const t = tiles[i]; return { f: (t.x0 + t.x1) / 2, y: (t.y0 + t.y1) / 2, tip: { kicker: t.node !== t.top ? t.top.name : t.top.group || undefined, swatch: colorOf(t.node), title: t.node.name, figure: fmt(t.node.v), facts: [{ label: `Of ${here === root ? "the total" : here.name}`, value: share(t.node.v, here.v) }], hint: canOpen(t) ? `Press to open ${t.top.name}` : undefined } }; },
                            locate: (f, y) => {
                                const i = tiles.findIndex((t) => f >= t.x0 && f < t.x1 && y >= t.y0 && y < t.y1);
                                if (i >= 0)
                                    return i;
                                // on a block's name: its first tile stands for it
                                const h = heads.find((t) => f >= t.x0 && f < t.x1 && y >= t.y0 && y < t.y1);
                                return h ? tiles.findIndex((t) => t.top === h.node) : null;
                            },
                            select: drill || pick.toggle ? (i) => { const t = tiles[i]; if (canOpen(t)) {
                                setOpen(t.top.id);
                                return "gone";
                            } pick.toggle?.(t.node.name); } : undefined,
                        }, children: (active) => (_jsxs(_Fragment, { children: [heads.map((t) => _jsx("rect", { className: "ub-tile", "data-head": "", "data-quiet": on(t.node) ? undefined : "", ...rectOf(t), style: { ...gapOf(t), fill: on(t.node) ? colorOf(t.node) : CONTEXT } }, t.node.id)), tiles.map((t, i) => _jsx("rect", { className: "ub-tile", "data-active": active === i ? "" : undefined, "data-quiet": on(t.node) ? undefined : "", ...rectOf(t), style: { ...gapOf(t), fill: on(t.node) ? colorOf(t.node) : CONTEXT } }, t.node.id)), _jsx(Tiers, { plan: (w) => [tiles.map((t) => tileLines(t.node, roomOf(t, w), t.y1 - t.y0, fmt)), heads.map((t) => headLines(t.node, (t.head.x1 - t.x0) * w - t.l - t.r - HEAD_PAD, t.head.rows, fmt))], children: ([inTiles, inHeads]) => (_jsxs(_Fragment, { children: [tiles.map((t, i) => { const l = inTiles[i]; return l && _jsx(Label, { className: l.small ? "ub-label ub-tile-small" : "ub-label", size: l.small ? TICK : TEXT, f: t.x0, dx: t.l + l.pad, y: px(l.flat ? (t.y0 + t.y1) / 2 : t.y0 + 4), at: l.flat ? "middle" : "top", lines: l.lines, onFill: on(t.node) }, t.node.id); }), heads.map((t, i) => inHeads[i] && _jsx(Label, { className: "ub-label ub-tile-head", f: t.x0, dx: t.l + 6, y: px(t.head.y), lines: inHeads[i], onFill: on(t.node) }, t.node.id))] })) })] })) }));
                } })] }));
    return (_jsx(Framed, { props: props, onTall: onTall, parts: {
            items: colorBy ? groups.map((g) => ({ id: g, color: color(g), value: root.kids.filter((k) => k.group === g).reduce((s, k) => s + k.v, 0) })) : [], needed: !!colorBy,
            table: {
                columns: [{ key: "n", label: here === root ? "Part" : `Part of ${here.name}` }, ...(colorBy && here === root ? [{ key: "g", label: colorBy.charAt(0).toUpperCase() + colorBy.slice(1) }] : []), { key: "v", label: "Amount", format: format ?? { kind: "number" } }, { key: "s", label: "Share", format: { kind: "percent" } }],
                rows: here.kids.map((k) => ({ n: k.name, g: k.group, v: k.v, s: here.v ? (k.v / here.v) * 100 : 0 })),
            },
        }, children: props.fill ? _jsx("div", { ref: room, className: "ub-chart-room", children: plot }) : plot }));
}
const STUB = 5;
/** A name cut to fit, or null when what is left says nothing: fewer than five letters of a word, or of a name. */
export function cutName(name, width, max, style) {
    const lines = clip(name, width, max, style);
    if (!lines.at(-1).endsWith("…"))
        return lines;
    const words = name.split(/\s+/);
    let last = lines.pop().slice(0, -1);
    const at = last.lastIndexOf(" ") + 1;
    if (last.length - at < STUB && !words.includes(last.slice(at)))
        last = last.slice(0, at);
    for (;;) {
        last = last.replace(/(?:(?:^|\s+)(?:and|of|the|for|in|to|&))+\s*$/i, "").replace(/[\s,(&-]+$/, "");
        if (last)
            break;
        if (!lines.length)
            return null;
        last = lines.pop();
    }
    return last.length >= STUB && textWidth(`${last}…`, style) <= width ? [...lines, `${last}…`] : null;
}
/**
 * What a tile says, the first of these that fits: the name whole, at the usual size and then smaller; its short form,
 * the same way; either of them closer to the edges; the name cut, never to a stub like "Env…"; the figure alone.
 * A tile with room for none of them stays blank. The hover card and the table have the full names.
 */
export function tileLines({ name, short, v }, w, h, fmt) {
    if (w < 24 || h < 14)
        return null;
    const flat = h < LINE + 8, names = short ? [name, short] : [name];
    const sizes = flat && h < LINE + 2 ? [true] : [false, true];
    const rows = (small) => (flat ? 1 : Math.min(5, Math.floor((h - 7) / (small ? LINE - 1 : LINE))));
    for (const pad of w < 60 ? [3] : [6, 3])
        for (const text of names)
            for (const small of sizes) {
                const size = small ? TICK : TEXT, room = rows(small), width = w - 2 * pad, lines = wrap(text, width, room, { size });
                if (!lines)
                    continue;
                const own = { value: fmt(v) }, last = { text: lines.at(-1), value: fmt(v) };
                return { small, flat, pad, lines: lines.length < room && lineWidth(own, { size }) <= width ? [...lines, own] : lineWidth(last, { size }) <= width ? [...lines.slice(0, -1), last] : lines };
            }
    const pad = w < 60 ? 3 : 6, width = w - 2 * pad;
    const cut = cutName(short ?? name, width, rows(true), { size: TICK });
    if (cut)
        return { small: true, flat, pad, lines: cut };
    return textWidth(fmt(v), { size: TICK, face: "data" }) <= width ? { small: true, flat, pad, lines: [{ value: fmt(v) }] } : null;
}
/**
 * What a group's strip says, the first that fits: its name with its figure; its short form with the figure, where the
 * name would take more than a line and leave the figure out; the name alone; its short form; the name cut.
 */
export function headLines({ name, short, v }, width, rows, fmt) {
    const bold = { bold: true }, value = fmt(v);
    const lay = (text) => {
        const lines = wrap(text, width, rows, bold);
        if (!lines)
            return null;
        const last = { text: lines.at(-1), value };
        if (lineWidth(last, bold) <= width)
            return { lines: [...lines.slice(0, -1), last], figure: true };
        return lines.length < rows && lineWidth({ value }, bold) <= width ? { lines: [...lines, { value }], figure: true } : { lines, figure: false };
    };
    const whole = lay(name), brief = short ? lay(short) : null;
    if (brief && !whole?.figure && (!whole || (brief.figure && whole.lines.length > 1)))
        return brief.lines;
    return whole?.lines ?? cutName(short ?? name, width, rows, bold);
}
