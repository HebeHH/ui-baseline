import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useContext } from "react";
import { scaleLinear } from "d3-scale";
import { area as d3area, line as d3line } from "d3-shape";
import { formatter } from "../lib/format.js";
import { EndLabels, layoutEnds, Stretch, ticksFor, XTicks, YAxis, yAxisRoom } from "./axis.js";
import { ExpandedHeight } from "./frame.js";
import { distinct, pct, px, textWidth, TICK } from "./geometry.js";
import { describe, gridOf, gridTable, nearestX } from "./line-chart.js";
import { Canvas, ChartBox, chartName, CONTEXT, Framed, painter, useSelection, useShown, Variants } from "./plot.js";
const TOP = 10, BOTTOM = 24;
/** Parts of a whole over time. The first series sits on the baseline, where change is easiest to read, so put the important one first. */
export function AreaChart(props) {
    const { data, x, y, series, xFormat, format, height = 280, mode = "stacked", domain, compact, endLabels = !compact, colors } = props;
    const H = useContext(ExpandedHeight) ?? height;
    const all = distinct(data, series);
    const { shown, hidden, setHidden } = useShown(props, all);
    const pick = useSelection(props, all);
    const grid = gridOf(data, x, y, series, xFormat);
    const { xs } = grid;
    const fmt = formatter(format), share = formatter({ kind: "percent", digits: 0 });
    const color = painter(all, colors, "fill", pick.list);
    const paint = (s) => (pick.on(s) ? color(s) : CONTEXT);
    // stack by hand: a missing or negative figure counts as nothing here, because an area can't show either
    const totals = xs.map((_, i) => shown.reduce((sum, s) => sum + Math.max(0, grid.get(s, i) ?? 0), 0));
    const run = xs.map(() => 0);
    const bands = shown.map((s) => ({ s, at: xs.map((_, i) => {
            const v = Math.max(0, grid.get(s, i) ?? 0), part = mode === "share" ? (totals[i] ? (v / totals[i]) * 100 : 0) : v;
            const lo = run[i];
            run[i] = lo + part;
            return [lo, lo + part];
        }) }));
    const scale = scaleLinear().domain(domain ?? [0, mode === "share" ? 100 : Math.max(...totals, 0) || 1]).range([H - BOTTOM, TOP]);
    const tickCount = compact ? 3 : Math.max(3, Math.round(H / 64));
    if (!domain && mode !== "share")
        scale.nice(tickCount);
    const ticks = scale.ticks(tickCount), tickText = ticksFor(ticks, mode === "share" ? { kind: "percent", digits: 0 } : format);
    const end = xs.length - 1;
    const ends = end < 0 ? [] : bands.map(({ s, at }) => {
        const [a, b] = at[end], v = grid.get(s, end) ?? 0;
        return { id: s, text: s, value: mode === "share" ? share(b - a) : fmt(v), y: scale((a + b) / 2), rank: (pick.any && pick.on(s) ? 1e12 : 0) + v, color: paint(s), quiet: !pick.on(s) };
    });
    const named = endLabels && !!all[0];
    const laid = { narrow: layoutEnds(named ? ends : [], TOP - 8, H - BOTTOM + 8, 84), wide: layoutEnds(named ? ends : [], TOP - 8, H - BOTTOM + 8, 150) };
    const idx = xs.map((_, i) => i);
    const shape = (at) => d3area().x((i) => px(xs[i].f * 1000)).y0((i) => px(scale(at[i][0]))).y1((i) => px(scale(at[i][1])))(idx) ?? "";
    const edge = (at) => d3line().x((i) => px(xs[i].f * 1000)).y((i) => px(scale(at[i][1])))(idx) ?? "";
    const lastTick = xs.length ? textWidth(xs.at(-1).label, { size: TICK }) / 2 : 0, firstTick = xs.length ? textWidth(xs[0].label, { size: TICK }) / 2 : 0;
    const at = (i) => {
        // top band first, as it is drawn
        const rows = bands.toReversed().map((b) => ({ s: b.s, v: grid.get(b.s, i), part: b.at[i][1] - b.at[i][0] }));
        const facts = rows.slice(0, 10).map((r) => ({ label: r.s || "Value", value: r.v === null ? "–" : mode === "share" ? `${share(r.part)} · ${fmt(r.v)}` : fmt(r.v), color: color(r.s), strong: pick.any && pick.on(r.s) }));
        return { f: xs[i].f, y: scale(mode === "share" ? 100 : totals[i]), tip: { title: xs[i].label, figure: shown.length > 1 || !all[0] ? fmt(totals[i]) : undefined, facts: all[0] ? facts : undefined, hint: rows.length > 10 ? `and ${rows.length - 10} more` : undefined } };
    };
    const nav = {
        crosshair: true, count: shown.length ? xs.length : 0, at,
        locate: (f, _y, width) => (f < -12 / width || f > 1 + 12 / width ? null : nearestX(xs, f)),
        select: pick.toggle && ((i, y) => {
            const v = y === undefined ? -1 : scale.invert(y), hit = bands.find((b) => v >= b.at[i][0] && v < b.at[i][1]);
            if (hit?.s)
                pick.toggle(hit.s);
        }),
    };
    const plot = (_jsx(ChartBox, { moveOn: [data, H, mode, shown.join("\u0000"), domain?.join()], children: _jsx(Variants, { children: (kind) => {
                const { placed, room } = laid[kind];
                return (_jsx(Canvas, { name: chartName(props, `Area chart of ${y} by ${x}`), summary: props.summary ?? describe(all, shown, grid, fmt), height: H, nav: nav, ml: Math.ceil(Math.max(yAxisRoom(tickText), firstTick)), mr: Math.ceil(Math.max(room, lastTick, 6)), children: (active) => (_jsxs(_Fragment, { children: [_jsx(YAxis, { ticks: ticks, labels: tickText, y: scale }), _jsxs(Stretch, { height: H, children: [bands.map((b) => _jsx("path", { className: "ub-area", "data-series": b.s, "data-quiet": pick.on(b.s) ? undefined : "", d: shape(b.at), style: { fill: paint(b.s) } }, b.s)), bands.map((b) => _jsx("path", { className: "ub-area-edge", d: edge(b.at) }, b.s))] }), _jsx(XTicks, { ticks: xs, y: H - BOTTOM, at: compact && xs.length > 1 ? [0, xs.length - 1] : undefined }), active !== null && _jsx("line", { className: "ub-crosshair", x1: pct(xs[active].f), x2: pct(xs[active].f), y1: TOP, y2: H - BOTTOM }), _jsx(EndLabels, { placed: placed })] })) }));
            } }) }));
    return (_jsx(Framed, { props: props, parts: {
            items: all.filter(Boolean).map((s) => ({ id: s, color: color(s), value: end < 0 ? undefined : grid.get(s, end) ?? undefined })),
            needed: all.length > 1 && (!named || laid.narrow.dropped.length > 0 || hidden.length > 0),
            hidden, onHidden: setHidden, table: gridTable(all, shown, grid, x, y, format),
        }, children: plot }));
}
