import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useContext } from "react";
import { formatter } from "../lib/format.js";
import { clip, declutter, LINE, pct, px, TEXT, textWidth, thin, TICK, tickLabels, wrap } from "./geometry.js";
import { PlotContext, Tiers } from "./plot.js";
const FIGURE_GAP = 5;
export const lineWidth = (l, style) => (typeof l === "string" ? textWidth(l, style) : (l.text ? textWidth(l.text, style) + FIGURE_GAP : 0) + textWidth(l.value, { size: style?.size, face: "data" }));
/**
 * Text at a point. Before the width is known it is placed by percentage; after, by
 * a transform, which can glide when the data changes (an SVG x attribute can't).
 */
export function Label({ f, y, dx = 0, lines, anchor = "start", at = "middle", className = "ub-label", size = TEXT, halo, onFill, quiet }) {
    const { width } = useContext(PlotContext);
    const step = size === TICK ? LINE - 1 : LINE;
    const block = (lines.length - 1) * step;
    // the baseline is 0.35em under the middle of a line
    const first = px((at === "middle" ? -block / 2 : at === "top" ? step / 2 : -block - step / 2) + size * 0.35);
    const x = width === null ? pct(f) : 0;
    const own = width === null ? y : 0;
    const body = lines.map((l, i) => {
        const pos = { x, dx: px(dx), y: px(own + first + i * step) };
        if (typeof l === "string")
            return _jsx("tspan", { ...pos, children: l }, i);
        return _jsxs("tspan", { ...pos, children: [l.text, _jsx("tspan", { className: "ub-value", dx: l.text ? FIGURE_GAP : undefined, children: l.value })] }, i);
    });
    return (_jsx("text", { className: className, textAnchor: anchor === "start" ? undefined : anchor, "data-halo": halo ? "" : undefined, "data-on-fill": onFill ? "" : undefined, "data-quiet": quiet ? "" : undefined, style: width === null ? undefined : { transform: `translate(${px(f * width)}px, ${px(y)}px)` }, children: body }));
}
/** Room for paths: 1000 units across, stretched to the plot; px down. Strokes keep their width (chart.css). */
export function Stretch({ children, height }) {
    return _jsx("svg", { className: "ub-chart-stretch", viewBox: `0 0 1000 ${height}`, preserveAspectRatio: "none", children: children });
}
/** An origin at a share of the width, with px coordinates inside. */
export const At = ({ f, children }) => _jsx("svg", { className: "ub-chart-at", x: pct(f), children: children });
/** A tick's text, plus the format it came from. */
export const ticksFor = (ticks, format) => tickLabels(ticks, formatter(format));
/** Room the y axis needs left of the plot. */
export const yAxisRoom = (labels) => Math.ceil(Math.max(0, ...labels.map((l) => textWidth(l, { size: TICK })))) + 8;
/** Horizontal gridlines with their values to the left. The zero line is an axis, the rest are grid. */
export function YAxis({ ticks, labels, y }) {
    return (_jsx("g", { children: ticks.map((t, i) => (_jsxs("g", { className: t === 0 ? "ub-axis" : "ub-gridline", children: [_jsx("line", { x1: "0%", x2: "100%", y1: px(y(t)), y2: px(y(t)) }), _jsx(Label, { className: "ub-tick", size: TICK, f: 0, dx: -8, y: px(y(t)), anchor: "end", lines: [labels[i]] })] }, t))) }));
}
/** Labels under the plot, as many as fit; a short mark for each point that has one. */
export function XTicks({ ticks, y, at, marks = true }) {
    return (_jsx(Tiers, { plan: (w) => at ?? thin(ticks, w), children: (on) => on.map((i) => {
            const t = ticks[i];
            return (_jsxs("g", { className: "ub-axis", children: [marks && _jsx("line", { x1: pct(t.f), x2: pct(t.f), y1: y, y2: y + 4 }), _jsx(Label, { className: "ub-tick", size: TICK, f: t.f, y: y + 6, at: "top", anchor: "middle", lines: [t.label] })] }, i));
        }) }));
}
const LEAD = 14;
/** Wraps end labels, slides them apart and works out the right margin they need. Labels that don't fit come back in `dropped`. */
export function layoutEnds(items, top, bottom, maxText, most = 3) {
    const lines = items.map((it) => {
        const text = wrap(it.text, maxText, 2) ?? wrap(it.text, maxText, most) ?? clip(it.text, maxText, 2);
        if (!it.value)
            return text;
        const last = { text: text.at(-1), value: it.value };
        return lineWidth(last) <= maxText ? [...text.slice(0, -1), last] : [...text, { value: it.value }];
    });
    const at = declutter(items.map((it, i) => ({ y: it.y, h: lines[i].length * LINE + 3, rank: it.rank })), top, bottom);
    // whole names over three lines if every label still fits, else shortened to two, else some go
    if (most > 2 && at.includes(null))
        return layoutEnds(items, top, bottom, maxText, 2);
    const placed = items.flatMap((it, i) => (at[i] === null ? [] : [{ ...it, lines: lines[i], at: at[i] }]));
    return { placed, dropped: items.filter((_, i) => at[i] === null).map((it) => it.id), room: placed.length ? Math.ceil(Math.max(...placed.flatMap((p) => p.lines.map((l) => lineWidth(l))))) + LEAD + 2 : 0 };
}
/** Names at the right hand end of lines and areas, each tied to its mark by a short line in the mark's colour. */
export function EndLabels({ placed }) {
    return (_jsx("g", { children: placed.map((p) => (_jsxs("g", { "data-quiet": p.quiet ? "" : undefined, children: [_jsx(At, { f: 1, children: _jsx("path", { className: "ub-chart-lead", d: `M3 ${px(p.y)}L${LEAD - 3} ${px(p.at)}`, style: { stroke: p.color } }) }), _jsx(Label, { f: 1, dx: LEAD, y: px(p.at), lines: p.lines, quiet: p.quiet })] }, p.id))) }));
}
