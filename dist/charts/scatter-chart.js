import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { scaleLinear, scaleLog, scaleSqrt } from "d3-scale";
import { formatter } from "../lib/format.js";
import { Label, ticksFor, YAxis, yAxisRoom } from "./axis.js";
import { useTall } from "./frame.js";
import { distinct, fitLine, LINE, num, pct, placeLabels, px, str, textWidth, TICK } from "./geometry.js";
import { Canvas, ChartBox, chartName, CONTEXT, Framed, listed, painter, Tiers, useSelection, useShown } from "./plot.js";
/** Two measures against each other, one dot per thing. */
export function ScatterChart(props) {
    const { data, x, y, label, size, series, format, xFormat, sizeFormat, xLabel, yLabel, sizeLabel = size, xScale = "linear", yScale = "linear", zero, trend, trendLabel = "Trend", labels = "auto", height = 340, colors } = props;
    const [tall, onTall] = useTall(), H = tall ?? height;
    const kinds = distinct(data, series);
    const { shown, hidden, setHidden } = useShown(props, kinds);
    const pick = useSelection(props, [...new Set([...kinds.filter(Boolean), ...distinct(data, label)])]);
    const color = painter(kinds, colors, "series", pick.list);
    const fx = formatter(xFormat), fy = formatter(format), fs = formatter(sizeFormat);
    const usable = (v, kind) => v !== null && (kind === "linear" || v > 0);
    const every = data.flatMap((r) => { const a = num(r[x]), b = num(r[y]); return usable(a, xScale) && usable(b, yScale) ? [{ name: str(r[label]), group: series ? str(r[series]) : "", x: a, y: b, n: size ? num(r[size]) ?? 0 : 1 }] : []; });
    const top = yLabel ? 26 : 12, bottom = xLabel ? 42 : 26, low = H - bottom;
    const mk = (kind, vals, range) => {
        if (kind === "log")
            return scaleLog().domain([Math.min(...vals) / 1.3, Math.max(...vals) * 1.3]).range(range);
        const lo = Math.min(...vals, ...(zero ? [0] : [])), hi = Math.max(...vals), pad = (hi - lo || 1) * 0.06;
        return scaleLinear().domain([zero && lo === 0 ? 0 : lo - pad, hi + pad]).range(range);
    };
    // scales come from every point, so hiding a group doesn't move the others
    const has = every.length > 0;
    const X = mk(xScale, has ? every.map((p) => p.x) : [1, 10], [0, 1]), Y = mk(yScale, has ? every.map((p) => p.y) : [1, 10], [low, top]);
    const R = scaleSqrt().domain([0, Math.max(...every.map((p) => p.n), 1)]).range([0, 18]);
    // big dots first, so small ones are never buried
    const points = every.filter((p) => shown.includes(p.group)).map((p) => ({ ...p, f: X(p.x), py: Y(p.y), r: size ? Math.max(3.5, R(p.n)) : 4.5 })).sort((a, b) => b.r - a.r);
    const byX = points.map((_, i) => i).sort((a, b) => points[a].f - points[b].f);
    const on = (p) => pick.on(p.name, p.group);
    // 1, 2, 5, 10, 20… while that isn't too many, else whole powers of ten
    const logTicks = (s, n) => {
        const t = s.ticks(), lead = (v) => Math.round(v / 10 ** Math.floor(Math.log10(v) + 1e-9)), some = t.filter((v) => [1, 2, 5].includes(lead(v)));
        return some.length <= n ? some : t.filter((v) => lead(v) === 1);
    };
    const ticksOf = (s, kind, n) => (kind === "log" ? logTicks(s, n) : s.ticks(n));
    const yt = ticksOf(Y, yScale, Math.max(3, Math.round(H / 64))), yText = ticksFor(yt, format);
    const tx = (v) => (xScale === "log" ? Math.log(v) : v), ty = (v) => (yScale === "log" ? Math.log(v) : v), un = (v) => (yScale === "log" ? Math.exp(v) : v);
    const fit = trend ? fitLine(points.map((p) => [tx(p.x), ty(p.y)])) : null;
    const line = fit && (() => {
        // clipped to the plot, top and bottom as well as the sides
        const at = (f) => ({ f, y: Y(un(fit.a + fit.b * tx(X.invert(f)))) });
        let a = at(0), b = at(1);
        const cut = (p, q) => { const lim = p.y < top ? top : p.y > low ? low : null; return lim === null || q.y === p.y ? p : { f: p.f + ((lim - p.y) / (q.y - p.y)) * (q.f - p.f), y: lim }; };
        a = cut(a, b);
        b = cut(b, a);
        return { a, b };
    })();
    const trendY = line ? (line.b.y - LINE - 4 < top ? line.b.y + LINE / 2 + 4 : line.b.y - LINE / 2 - 4) : 0;
    /** The names that fit: right of the dot, else left, above or below; never over another name. */
    const plan = (w) => {
        const want = points.map((p, i) => ({ p, i })).filter(({ p }) => labels === "auto" ? true : labels !== "none" && labels.includes(p.name)).filter(({ p }) => !pick.any || on(p) || Array.isArray(labels));
        want.sort((a, b) => Number(pick.any && on(b.p)) - Number(pick.any && on(a.p)) || b.p.r - a.p.r || a.p.py - b.p.py);
        const spots = want.map(({ p }) => {
            const tw = textWidth(p.name) + 4, cx = p.f * w, h = LINE / 2, g = p.r + 4;
            const box = (dx, dy, anchor) => {
                const x0 = cx + dx - (anchor === "start" ? 2 : anchor === "end" ? tw - 2 : tw / 2);
                return { box: { x0, x1: x0 + tw, y0: p.py + dy - h, y1: p.py + dy + h }, dx, dy, anchor };
            };
            return [box(g, 0, "start"), box(-g, 0, "end"), box(0, -g - h + 2, "middle"), box(0, g + h - 2, "middle"), box(g - 2, -10, "start"), box(g - 2, 10, "start"), box(-g + 2, -10, "end"), box(-g + 2, 10, "end")];
        });
        const taken = line ? [{ x0: w - textWidth(trendLabel) - 6, x1: w, y0: trendY - LINE / 2, y1: trendY + LINE / 2 }] : [];
        const marks = points.map((p) => ({ x: p.f * w, y: p.py, r: p.r + 1 }));
        if (line)
            for (let k = 0; k <= 60; k++)
                marks.push({ x: (line.a.f + ((line.b.f - line.a.f) * k) / 60) * w, y: line.a.y + ((line.b.y - line.a.y) * k) / 60, r: 2 });
        const got = placeLabels(spots.map((s) => s.map((c) => c.box)), marks, { x0: 0, x1: w, y0: top - 6, y1: low }, taken, labels === "auto" ? 0 : Infinity);
        return want.flatMap(({ i }, k) => { const c = got[k]; if (c < 0)
            return []; const s = spots[k][c]; return [{ i, dx: px(s.dx), dy: px(s.dy), anchor: s.anchor }]; }).sort((a, b) => a.i - b.i);
    };
    const xPlan = (w) => { const t = ticksOf(X, xScale, Math.max(2, Math.floor(w / 88))), text = ticksFor(t, xFormat); return t.map((v, i) => ({ f: X(v), text: text[i] })).filter((k, i, all) => { const half = textWidth(k.text, { size: TICK }) / 2; return i === 0 || (k.f - all[i - 1].f) * w > half * 2 + 8; }); };
    const plot = (_jsx(ChartBox, { moveOn: [data, H, shown.join("\u0000"), xScale, yScale], children: _jsx(Canvas, { name: chartName(props, `Scatter chart of ${yLabel ?? y} against ${xLabel ?? x}`), height: H, ml: Math.ceil(Math.max(yAxisRoom(yText), 24)), mr: 24, summary: props.summary ?? (has ? `${points.length} points: ${xLabel ?? x} across, ${yLabel ?? y} up${size ? `, dot size ${sizeLabel}` : ""}. ${listed(points.slice(0, 4).map((p) => `${p.name} ${fx(p.x)}, ${fy(p.y)}`))}${points.length > 4 ? `, and ${points.length - 4} more` : ""}.${fit ? ` The trend ${fit.b > 0 ? "rises" : fit.b < 0 ? "falls" : "is flat"}.` : ""}` : "Nothing to show."), nav: {
                count: points.length,
                at: (k) => { const p = points[byX[k]]; return { f: p.f, y: p.py, tip: { kicker: p.group || undefined, swatch: p.group ? color(p.group) : undefined, title: p.name, facts: [{ label: yLabel ?? y, value: fy(p.y) }, { label: xLabel ?? x, value: fx(p.x) }, ...(size ? [{ label: sizeLabel, value: fs(p.n) }] : [])] } }; },
                // the closest dot within reach, so small ones are easy to hit
                locate: (f, py, w, touch) => { let best = null, near = Infinity; byX.forEach((i, k) => { const p = points[i], d = Math.hypot((p.f - f) * w, p.py - py) - p.r; if (d < near && d <= (touch ? 24 : 14)) {
                    near = d;
                    best = k;
                } }); return best; },
                select: pick.toggle && ((k) => pick.toggle(points[byX[k]].name)),
            }, children: (active) => {
                const lit = active === null ? null : points[byX[active]];
                return (_jsxs(_Fragment, { children: [yLabel && _jsx(Label, { className: "ub-tick", size: TICK, f: 0, dx: -Math.ceil(Math.max(yAxisRoom(yText), 24)), y: 0, at: "top", lines: [yLabel] }), _jsx(YAxis, { ticks: yt, labels: yText, y: (v) => Y(v) }), _jsx("line", { className: "ub-baseline", x1: "0%", x2: "100%", y1: low, y2: low }), _jsx(Tiers, { plan: xPlan, children: (ticks) => ticks.map((t) => (_jsxs("g", { className: "ub-axis", children: [_jsx("line", { x1: pct(t.f), x2: pct(t.f), y1: low, y2: low + 4 }), _jsx(Label, { className: "ub-tick", size: TICK, f: t.f, y: low + 6, at: "top", anchor: "middle", lines: [t.text] })] }, t.text))) }), xLabel && _jsx(Label, { className: "ub-tick", size: TICK, f: 1, y: H, at: "bottom", anchor: "end", lines: [xLabel] }), line && _jsx("line", { className: "ub-reference", x1: pct(line.a.f), y1: px(line.a.y), x2: pct(line.b.f), y2: px(line.b.y) }), points.map((p) => _jsx("circle", { className: "ub-point", "data-quiet": on(p) ? undefined : "", "data-active": lit?.name === p.name ? "" : undefined, cx: pct(p.f), cy: px(p.py), r: px(p.r), style: { fill: on(p) ? color(p.group) : CONTEXT } }, p.name)), line && _jsx(Label, { className: "ub-label", halo: true, quiet: true, f: 1, dx: -2, y: px(trendY), anchor: "end", lines: [trendLabel] }), _jsx(Tiers, { plan: plan, children: (got) => got.map((g) => { const p = points[g.i]; return _jsx(Label, { halo: true, f: p.f, dx: g.dx, y: px(p.py + g.dy), anchor: g.anchor, lines: [p.name], quiet: !on(p) }, p.name); }) })] }));
            } }) }));
    return (_jsx(Framed, { props: props, onTall: onTall, parts: {
            items: kinds.filter(Boolean).map((k) => ({ id: k, color: color(k), shape: "dot" })), needed: kinds.length > 1, hidden, onHidden: setHidden,
            table: {
                columns: [{ key: "n", label: cap(label) }, ...(series ? [{ key: "g", label: cap(series) }] : []), { key: "x", label: xLabel ?? cap(x), format: xFormat ?? NUMBER }, { key: "y", label: yLabel ?? cap(y), format: format ?? NUMBER }, ...(size ? [{ key: "s", label: cap(sizeLabel), format: sizeFormat ?? NUMBER }] : [])],
                rows: points.map((p) => ({ n: p.name, g: p.group, x: p.x, y: p.y, s: p.n })),
            },
        }, children: plot }));
}
const NUMBER = { kind: "number" };
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
