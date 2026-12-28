import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { AreaChart } from "./area-chart.js";
import { BarChart } from "./bar-chart.js";
import { distinct, num, str } from "./geometry.js";
import { LineChart } from "./line-chart.js";
import { Framed } from "./plot.js";
/** Container widths where the number of panels in a row may change (chart.css), and the least width of a panel with its gap. */
const ACROSS = [0, 480, 640, 980, 1240], PANEL = 196, PANEL_GAP = 20;
/** Panels in a row for `n` of them: full rows where possible, else a last row at least half full. Never one left over if that can be helped. */
export function across(n, width) {
    const most = Math.max(1, Math.min(n, Math.floor((width + PANEL_GAP) / PANEL)));
    const tries = Array.from({ length: most }, (_, i) => most - i).filter((c) => c >= most * 0.6);
    return tries.find((c) => n % c === 0) ?? tries.find((c) => n % c >= c / 2) ?? most;
}
/** The same small chart once per group, on one scale. Better than one chart with more than about five lines. */
export function SmallMultiples(props) {
    const { data, facet, kind = "line", x, y, series, xFormat, format, sort = "data", shared = true, context, zero = true, height = 130, colors } = props;
    const facets = distinct(data, facet);
    const rowsOf = (f) => data.filter((r) => str(r[facet]) === f);
    const size = (rows) => (kind === "bar" ? rows.reduce((s, r) => s + (num(r[y]) ?? 0), 0) : num(rows.at(-1)?.[y]) ?? 0);
    if (sort === "desc")
        facets.sort((a, b) => size(rowsOf(b)) - size(rowsOf(a)));
    // stacked panels need room for the sum at each x, lines only for the highest value
    const peaks = facets.map((f) => {
        const rows = rowsOf(f), sums = new Map();
        for (const r of rows) {
            const k = kind === "line" ? `${str(r[x])}\u0000${series ? str(r[series]) : ""}` : str(r[x]);
            sums.set(k, (sums.get(k) ?? 0) + (num(r[y]) ?? 0));
        }
        return [...sums.values()];
    });
    const every = peaks.flat(), lo = Math.min(...every, ...(zero || kind !== "line" ? [0] : [])), hi = Math.max(...every, ...(zero || kind !== "line" ? [0] : []));
    const step = nice((hi - lo || 1) / 3);
    const domain = shared && every.length ? [Math.floor(lo / step) * step, Math.ceil(hi / step) * step] : undefined;
    const panels = (_jsx("div", { className: "ub-multiples-box", children: _jsx("div", { className: "ub-multiples", role: "list", style: Object.fromEntries(ACROSS.map((w, i) => [`--across-${i}`, across(facets.length, w)])), children: facets.map((f) => {
                const common = { format, height, domain, compact: true, colors, name: `${f}${props.subtitle ? `, ${props.subtitle}` : ""}`, highlight: props.highlight, onHighlightChange: props.onHighlightChange, bind: props.bind, legend: "none" };
                return (_jsxs("div", { className: "ub-multiple", role: "listitem", children: [_jsx("strong", { children: f }), kind === "bar" ? _jsx(BarChart, { ...common, data: rowsOf(f), label: x, value: y, series: series, orientation: "vertical" })
                            : kind === "area" ? _jsx(AreaChart, { ...common, data: rowsOf(f), x: x, y: y, series: series, xFormat: xFormat })
                                : context && !series ? _jsx(LineChart, { ...common, data: data, x: x, y: y, series: facet, highlight: f, bind: undefined, xFormat: xFormat, zero: zero, colors: Object.fromEntries(facets.map((g) => [g, colors?.[g] ?? 0])) })
                                    : _jsx(LineChart, { ...common, data: rowsOf(f), x: x, y: y, series: series, xFormat: xFormat, zero: zero })] }, f));
            }) }) }));
    return (_jsx(Framed, { props: { ...props, legend: "none" }, parts: {
            items: [], needed: false,
            table: {
                columns: [{ key: "f", label: cap(facet) }, { key: "x", label: cap(x) }, ...(series ? [{ key: "s", label: cap(series) }] : []), { key: "v", label: cap(y), format: format ?? { kind: "number" } }],
                rows: data.map((r) => ({ f: str(r[facet]), x: str(r[x]), s: series ? str(r[series]) : "", v: num(r[y]) })),
            },
        }, children: panels }));
}
/** 1, 2, 2.5 or 5 times a power of ten, at or above v. */
const nice = (v) => { const p = 10 ** Math.floor(Math.log10(v)), m = v / p; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * p; };
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
