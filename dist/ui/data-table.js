import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import "ui-baseline/css/table.css";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { cx } from "../lib/cx.js";
import { formatter, number } from "../lib/format.js";
import { norm } from "../lib/match.js";
import { columnWidths, foldLine, narrowPlan } from "../lib/table-columns.js";
import { getShared, onShared, setShared, useValue } from "../state/index.js";
import { Button } from "./button.js";
import { Icon } from "./icon.js";
import { SearchInput } from "./input.js";
import { MultiSelect } from "./multi-select.js";
import { Pagination } from "./pagination.js";
const NONE = [];
const blank = (v) => v === null || v === undefined || v === "";
const asNumber = (v) => (typeof v === "number" ? v : typeof v === "string" && /^[-−]?[\d,]*\.?\d+$/.test(v.trim()) ? Number(v.replace(/,/g, "").replace("−", "-")) : NaN);
const asText = (v) => (typeof v === "boolean" ? (v ? "Yes" : "No") : String(v ?? ""));
/** number: all numbers. category: the values repeat, and there are few enough to list. text: the rest. */
export function guessType(rows, key) {
    const values = rows.map((r) => r[key]).filter((v) => !blank(v));
    if (!values.length)
        return "text";
    if (values.every((v) => !Number.isNaN(asNumber(v))))
        return "number";
    const repeat = values.length / new Set(values.map(asText)).size, distinct = values.length / repeat;
    return (distinct <= 12 && repeat >= 1.5) || (distinct <= 60 && repeat >= 2) ? "category" : "text";
}
function prepare(columns, rows) {
    return columns.map((c) => {
        const type = c.type ?? guessType(rows, c.key);
        const numbers = type === "number" ? rows.map((r) => asNumber(r[c.key])).filter((n) => !Number.isNaN(n)) : [];
        const whole = numbers.every(Number.isInteger);
        const spec = c.format ?? (type === "number" && whole && /\byear\b/i.test(c.label) ? { kind: "year" } : undefined);
        const fmt = spec ? formatter(spec) : (v) => number(v, whole ? 0 : 2);
        const write = (v) => (blank(v) ? "–" : type === "number" ? fmt(asNumber(v)) : asText(v));
        const usual = type === "category" ? "multiselect" : type === "text" ? "text" : false;
        const by = c.filter || (c.filter === undefined || c.bind ? usual : false);
        let options = [];
        if (by === "multiselect") {
            const tally = new Map();
            for (const r of rows) {
                const v = asText(r[c.key]);
                tally.set(v, (tally.get(v) ?? 0) + 1);
            }
            options = [...tally].map(([value, n]) => ({ value, label: value === "" ? "Blank" : type === "number" ? write(value) : value, hint: String(n) })).sort((a, b) => compare({ ...c, type }, a.value, b.value));
        }
        // a filter with one thing to choose is no filter
        const idle = by === "multiselect" && options.length < 2 && c.filter === undefined;
        return { ...c, type, by: idle ? false : by, ask: !!by && !idle && c.filter !== false, write, options, max: Math.max(0, ...numbers.map(Math.abs)) };
    });
}
function compare(c, a, b) {
    if (c.type === "number")
        return asNumber(a) - asNumber(b);
    if (c.order) {
        const at = (v) => { const i = c.order.indexOf(asText(v)); return i < 0 ? c.order.length : i; };
        if (at(a) !== at(b))
            return at(a) - at(b);
    }
    return asText(a).localeCompare(asText(b), "en", { numeric: true });
}
/** Several of a column's values, or one word a chart shared. */
const picks = (f) => (Array.isArray(f) ? f : f ? [f] : NONE);
const isOn = (f) => (Array.isArray(f) ? f.length > 0 : !!norm(f ?? ""));
const plural = (label) => { const l = label.toLowerCase(); return l.endsWith("s") ? l : l.endsWith("y") && !/[aeiou]y$/.test(l) ? `${l.slice(0, -1)}ies` : `${l}s`; };
const link = (href, row, value) => href.replace(/\{([\w-]+)\}/g, (_, k) => encodeURIComponent(asText(k === "value" ? value : row[k])));
/** Column widths from all the rows, so filtering, sorting and paging never move them, and what each does when the table is narrow. */
function shapeOf(columns, rows) {
    const widths = columnWidths(columns.map((c) => {
        const texts = rows.map((r) => c.write(r[c.key]));
        if (c.total)
            texts.push(c.write(rows.reduce((n, r) => n + (asNumber(r[c.key]) || 0), 0)));
        return { label: c.label, isNumber: c.type === "number", texts };
    }));
    const narrow = narrowPlan(columns.map((c) => ({ label: c.label, isNumber: c.type === "number", narrow: c.narrow })));
    const sum = (of, kept) => widths.reduce((n, w, i) => (kept && narrow[i] !== "keep" ? n : n + w[of]), 0);
    return {
        narrow,
        cols: widths.map((w, i) => ({ "--fix": w.fix, "--flex": w.flex, "--bar": columns[i].bar && columns[i].max > 0 ? 1 : 0 })),
        style: { "--fix-all": sum("fix", false), "--flex-all": sum("flex", false), "--bars": columns.filter((c) => c.bar && c.max > 0).length, "--fix-kept": sum("fix", true), "--flex-kept": sum("flex", true) || 1 },
    };
}
/** A heading and its sort mark, which stays with the word it stands next to when the heading wraps: the last one, or the first over figures. */
function SortLabel({ text, before, icon }) {
    const words = text.trim().split(/\s+/), word = before ? words.shift() : words.pop(), rest = words.join(" ");
    return before ? _jsxs(_Fragment, { children: [_jsxs("span", { children: [_jsx(Icon, { name: icon }), word] }), rest && ` ${rest}`] }) : _jsxs(_Fragment, { children: [rest && `${rest} `, _jsxs("span", { children: [word, _jsx(Icon, { name: icon })] })] });
}
/** The columns whose filter lives in a shared store, read live. */
function useLinkedFilters(columns) {
    const [linked, setLinked] = useState({});
    const key = columns.map((c) => `${c.key}=${c.bind ?? ""}`).join();
    useEffect(() => {
        const offs = columns.filter((c) => c.bind && c.by).map((c) => onShared(c.bind, (v) => setLinked((was) => ({ ...was, [c.key]: v ?? "" }))));
        return () => offs.forEach((off) => off());
    }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
    return linked;
}
/**
 * A table that supplies its own sorting and filters. Numbers sort, columns
 * whose values repeat get a multiselect, and the rest get a search; a column
 * can say otherwise.
 */
export function DataTable(props) {
    const { rows, caption, noun = "rows", rowKey, bindRows, sort: firstSort, density, pageSize = 25, scroll = "page", plain, className } = props;
    const columns = useMemo(() => prepare(props.columns, rows), [props.columns, rows]);
    const [fallback] = useState(() => ({ filters: {}, sort: firstSort ?? null }));
    const [held, setState] = useValue(props, fallback);
    // another island may have put something else under this name; that is no reason to fall over
    const state = held && typeof held === "object" && !Array.isArray(held) ? { filters: held.filters ?? {}, sort: held.sort ?? null } : fallback;
    const linked = useLinkedFilters(columns);
    const filters = { ...state.filters, ...linked };
    const sort = state.sort;
    const active = columns.filter((c) => c.by && isOn(filters[c.key]));
    const filterKey = JSON.stringify([active.map((c) => [c.key, filters[c.key]]), sort]);
    const shown = useMemo(() => {
        const kept = rows.map((row, i) => ({ row, i, id: String(row[rowKey ?? "id"] ?? i) })).filter(({ row }) => active.every((c) => {
            const f = filters[c.key];
            if (c.by === "multiselect" || Array.isArray(f))
                return picks(f).includes(asText(row[c.key]));
            const cell = norm(`${asText(row[c.key])} ${c.write(row[c.key])}`);
            return norm(f).split(/\s+/).every((word) => cell.includes(word));
        }));
        const by = sort && columns.find((c) => c.key === sort.key);
        if (by)
            kept.sort((a, b) => {
                const x = a.row[by.key], y = b.row[by.key];
                if (blank(x) || blank(y))
                    return Number(blank(x)) - Number(blank(y)) || a.i - b.i; // blanks last, whichever way
                return compare(by, x, y) * (sort.dir === "asc" ? 1 : -1) || a.i - b.i;
            });
        return kept;
    }, [rows, columns, filterKey, rowKey]); // eslint-disable-line react-hooks/exhaustive-deps
    const idKey = bindRows ? shown.map((r) => r.id).join("\n") : "";
    useEffect(() => { if (bindRows)
        setShared(bindRows, shown.map((r) => r.id)); }, [bindRows, idKey]); // eslint-disable-line react-hooks/exhaustive-deps
    // a new filter or sort starts again at page one
    const [paging, setPaging] = useState({ key: "", page: 1 });
    const [all, setAll] = useState(false);
    const paged = pageSize > 0 && shown.length > pageSize && !all;
    const pages = Math.ceil(shown.length / (pageSize || 1)), page = paging.key === filterKey ? Math.min(paging.page, pages) : 1;
    const view = paged ? shown.slice((page - 1) * pageSize, page * pageSize) : shown;
    const wrap = useRef(null), body = useRef(null);
    const [fits, setFits] = useState(false);
    // the tallest it has been at this width: a filter or a short last page doesn't pull the page up from under the reader
    const tallest = useRef({ of: "", height: 0 });
    const hold = () => {
        const el = body.current;
        if (!el)
            return;
        const of = `${el.clientWidth} ${all} ${pageSize} ${rows.length}`;
        if (tallest.current.of !== of) {
            el.style.removeProperty("--hold");
            tallest.current = { of, height: 0 };
        }
        tallest.current.height = Math.max(tallest.current.height, el.offsetHeight);
        el.style.setProperty("--hold", `${tallest.current.height}px`);
    };
    const latestHold = useRef(hold);
    latestHold.current = hold;
    useLayoutEffect(hold);
    useLayoutEffect(() => {
        const el = wrap.current;
        if (!el)
            return;
        const check = () => { setFits(el.firstElementChild.offsetWidth <= el.clientWidth + 1); latestHold.current(); };
        check();
        void document.fonts?.ready.then(() => { tallest.current.of = ""; latestHold.current(); });
        if (typeof ResizeObserver === "undefined")
            return;
        const watch = new ResizeObserver(check);
        watch.observe(el);
        watch.observe(el.firstElementChild);
        return () => watch.disconnect();
    }, []);
    // two boxes typed in before the script came report in one go, so the second builds on the first
    const now = useRef(state);
    now.current = state;
    const setFilter = (key, f) => {
        const next = { ...now.current.filters };
        if (isOn(f))
            next[key] = f;
        else
            delete next[key];
        now.current = { ...now.current, filters: next };
        setState(now.current);
    };
    // a chart that shared one word, or null, is given the same back
    const share = (c, f) => {
        const was = getShared(c.bind), single = c.by === "multiselect" && (was === null || typeof was === "string");
        setShared(c.bind, single && f.length < 2 ? f[0] ?? null : f);
    };
    const clear = () => {
        for (const c of columns)
            if (c.bind && c.by)
                share(c, c.by === "multiselect" ? [] : "");
        setState({ ...state, filters: {} });
    };
    // numbers start with the biggest, words with A; a third press goes back to the given order
    const press = (c) => {
        const first = c.type === "number" ? "desc" : "asc", second = first === "asc" ? "desc" : "asc";
        setState({ ...state, sort: sort?.key !== c.key ? { key: c.key, dir: first } : sort.dir === first ? { key: c.key, dir: second } : null });
    };
    const totals = columns.some((c) => c.total);
    const cell = (c, row) => {
        const v = row[c.key];
        if (c.render)
            return c.render(v, row);
        return c.href && !blank(v) ? _jsx("a", { href: link(c.href, row, v), children: c.write(v) }) : c.write(v);
    };
    const filterable = plain ? [] : columns.filter((c) => c.ask);
    const shape = useMemo(() => shapeOf(columns, rows), [columns, rows]);
    const step = (c, i) => ({ "data-num": c.type === "number" ? "" : undefined, "data-bar": c.bar && c.max > 0 ? "" : undefined, "data-narrow": shape.narrow[i] === "keep" ? undefined : shape.narrow[i] });
    // a filter box that names one value says it for every row, so the line under each needn't
    const said = (c) => c.by === "multiselect" && c.ask && !plain && picks(filters[c.key]).length === 1;
    const folded = columns.filter((c, i) => shape.narrow[i] === "fold" && !said(c));
    const under = (row) => foldLine(folded.map((c) => ({ label: c.label, isNumber: c.type === "number", text: blank(row[c.key]) ? "" : c.write(row[c.key]) }))) || undefined;
    const clearable = active.length > 0 && !plain;
    // room for the longest it can say, so a filter doesn't nudge the boxes beside it
    const words = String(number(rows.length)).length * 2 + noun.length + 5 + (filterable.length ? 15 : 0);
    return (_jsxs("div", { className: cx("ub-dt", className), "data-density": density, children: [(filterable.length > 0 || rows.length > 0) && (_jsxs("div", { className: "ub-dt-bar", "data-density": "compact", children: [filterable.length > 0 && (_jsx("div", { className: "ub-dt-filters", role: "search", "aria-label": `Filter ${noun}`, style: { "--filters": filterable.length }, children: filterable.map((c) => {
                            const f = filters[c.key], change = (v) => (c.bind ? share(c, v) : setFilter(c.key, v));
                            if (c.by === "multiselect")
                                return _jsx(MultiSelect, { label: c.label, noun: c.noun ?? plural(c.label), options: c.options, value: picks(f), onValueChange: change }, c.key);
                            return _jsx(SearchInput, { label: c.label, placeholder: `Search ${c.noun ?? plural(c.label)}…`, value: Array.isArray(f) ? f.join(" ") : f ?? "", onValueChange: change }, c.key);
                        }) })), _jsxs("div", { className: "ub-dt-status", style: { "--words": words }, children: [_jsxs("span", { "aria-live": "polite", children: [_jsx("strong", { children: number(shown.length) }), shown.length !== rows.length && ` of ${number(rows.length)}`, " ", noun] }), clearable && _jsx(Button, { size: "sm", variant: "link", onClick: clear, children: "Clear filters" })] })] })), _jsxs("div", { ref: body, className: "ub-dt-body", children: [_jsx("div", { ref: wrap, className: "ub-table-wrap", "data-fixed": "", "data-scroll": scroll === "box" ? "box" : undefined, "data-fits": fits && scroll !== "box" ? "" : undefined, role: "region", "aria-label": caption, tabIndex: fits && scroll !== "box" ? undefined : 0, children: _jsxs("table", { className: "ub-table", "data-sticky-head": "", style: shape.style, children: [_jsx("caption", { className: "ub-sr-only", children: caption }), _jsx("colgroup", { children: columns.map((c, i) => _jsx("col", { "data-narrow": step(c, i)["data-narrow"], style: shape.cols[i] }, c.key)) }), _jsx("thead", { children: _jsx("tr", { children: columns.map((c, i) => {
                                            const on = sort?.key === c.key;
                                            return _jsx("th", { scope: "col", ...step(c, i), "aria-sort": on ? (sort.dir === "asc" ? "ascending" : "descending") : undefined, children: _jsx("button", { type: "button", className: "ub-dt-sort", onClick: () => press(c), children: _jsx(SortLabel, { text: c.label, before: c.type === "number", icon: on ? (sort.dir === "asc" ? "sort-asc" : "sort-desc") : "sort" }) }) }, c.key);
                                        }) }) }), _jsxs("tbody", { children: [view.map(({ row, id }) => (_jsx("tr", { "data-row": id, children: columns.map((c, i) => (_jsxs("td", { ...step(c, i), "data-fold": i === 0 ? under(row) : undefined, children: [cell(c, row), c.bar && c.max > 0 && _jsx("span", { className: "ub-bar", "aria-hidden": "true", children: _jsx("span", { style: { "--share": `${(Math.abs(asNumber(row[c.key])) || 0) / c.max * 100}%` } }) })] }, c.key))) }, id))), !shown.length && _jsx("tr", { className: "ub-dt-empty", children: _jsxs("td", { colSpan: columns.length, children: [_jsx("p", { children: rows.length ? `No ${noun} match these filters.` : `No ${noun} yet.` }), active.length > 0 && _jsx(Button, { size: "sm", onClick: clear, children: "Clear filters" })] }) })] }), totals && shown.length > 0 && (_jsx("tfoot", { children: _jsx("tr", { children: columns.map((c, i) => _jsx("td", { ...step(c, i), children: c.total ? c.write(shown.reduce((n, r) => n + (asNumber(r.row[c.key]) || 0), 0)) : i === 0 ? (active.length ? `Total of these ${number(shown.length)}` : "Total") : null }, c.key)) }) }))] }) }), pageSize > 0 && shown.length > pageSize && (_jsxs("div", { className: "ub-dt-foot", children: [_jsxs("span", { children: [paged ? `${number((page - 1) * pageSize + 1)}–${number(Math.min(page * pageSize, shown.length))} of ${number(shown.length)}` : `All ${number(shown.length)} shown`, " ", _jsx(Button, { size: "sm", variant: "link", onClick: () => setAll(!all), children: all ? `Show ${pageSize} at a time` : "Show all" })] }), paged && _jsx(Pagination, { count: pages, label: `Pages of ${noun}`, value: page, onValueChange: (n) => { setPaging({ key: filterKey, page: n }); if ((wrap.current?.getBoundingClientRect().top ?? 0) < 0)
                                    wrap.current?.scrollIntoView?.({ block: "start" }); } })] }))] })] }));
}
