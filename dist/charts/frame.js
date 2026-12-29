import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import "ui-baseline/css/chart.css";
import "ui-baseline/css/button.css";
import "ui-baseline/css/table.css";
import "ui-baseline/css/scroll.css";
import { createContext, useContext, useEffect, useId, useRef, useState } from "react";
import { cx } from "../lib/cx.js";
import { formatter } from "../lib/format.js";
import { IconButton } from "../ui/button.js";
import { useMounted } from "./use-size.js";
/** The height a chart should take while its frame fills the screen, else null. Only used inside one island. */
export const ExpandedHeight = createContext(null);
/** The same for a chart that draws its own frame, and so stands outside it: give `onTall` to Framed. */
export function useTall() {
    const around = useContext(ExpandedHeight), [own, onTall] = useState(null);
    return [own ?? around, onTall];
}
/** The frame every chart sits in. Order is fixed: title, legend, plot, foot. */
export function ChartFrame({ title, subtitle, source, note, tools, legend, legendPlacement = "row", table, expand, onTall, state = "ready", emptyText = "No figures to show for this choice.", bare, fill, className, children }) {
    const id = useId();
    const ref = useRef(null);
    const mounted = useMounted();
    const [tall, setTall] = useState(null);
    useEffect(() => {
        const change = () => {
            const el = ref.current;
            if (!el || document.fullscreenElement !== el)
                return setTall(null);
            const chart = el.querySelector("[data-view-panel='chart']"), plot = chart?.offsetHeight ? chart : el.querySelector(".ub-chart-body"); // or the table, if that is showing
            // what the screen has left after the title, legend and foot. Read from where they end, not scrollHeight, which is never less than the screen
            const foot = el.lastElementChild.getBoundingClientRect().bottom - el.getBoundingClientRect().top + el.scrollTop + (parseFloat(getComputedStyle(el).paddingBottom) || 0);
            setTall(Math.max(240, Math.floor(window.innerHeight - (foot - plot.offsetHeight)) - 8));
        };
        document.addEventListener("fullscreenchange", change);
        window.addEventListener("resize", change); // a tablet turned, a fold opened
        return () => { document.removeEventListener("fullscreenchange", change); window.removeEventListener("resize", change); };
    }, []);
    useEffect(() => onTall?.(tall), [tall, onTall]);
    // drawn hidden until the script runs, so the switch beside it doesn't jump; gone where the browser can't do it
    const canExpand = expand && (!mounted || document.fullscreenEnabled);
    const toggle = () => { if (document.fullscreenElement)
        void document.exitFullscreen();
    else
        void ref.current?.requestFullscreen(); };
    const hasHead = title || subtitle || tools || table || expand;
    return (_jsxs("figure", { ref: ref, className: cx("ub-chart-frame", className), "data-bare": bare ? "" : undefined, "data-fill": fill ? "" : undefined, "data-legend": legend && legendPlacement !== "row" ? legendPlacement : undefined, "data-state": state === "ready" ? undefined : state, "aria-labelledby": title ? id : undefined, "aria-busy": state === "loading" || undefined, children: [hasHead && (_jsxs("div", { className: "ub-chart-head", children: [_jsxs("div", { className: "ub-chart-title", children: [title && _jsx("strong", { id: id, children: title }), subtitle && _jsx("span", { children: subtitle })] }), (tools || table || expand) && (_jsxs("div", { className: "ub-chart-tools", "data-density": "compact", children: [tools, table && _jsx(ViewSwitch, { name: `${id}-view` }), canExpand && _jsx(IconButton, { icon: tall ? "collapse" : "expand", label: tall ? "Exit full screen" : "Show full screen", size: "sm", className: mounted ? undefined : "ub-chart-expand-wait", disabled: !mounted, onClick: toggle })] }))] })), legend && legendPlacement === "row" && legend, _jsxs("div", { className: "ub-chart-body", children: [_jsxs("div", { className: "ub-chart-plot", "data-view-panel": "chart", children: [state === "empty" ? _jsx("p", { className: "ub-chart-empty", children: emptyText }) : state === "loading" && !children ? _jsx("p", { className: "ub-chart-empty", role: "status", children: "Loading figures" })
                                : _jsx(ExpandedHeight.Provider, { value: tall, children: children }), legendPlacement === "overlay" && legend] }), table && _jsx(ChartTable, { ...table, name: typeof title === "string" ? title : undefined }), legendPlacement === "side" && legend] }), (source || note) && _jsxs("figcaption", { className: "ub-chart-foot", children: [note && _jsx("span", { children: note }), source && _jsxs("span", { children: ["Source: ", source] })] })] }));
}
function ViewSwitch({ name }) {
    return (_jsxs("span", { className: "ub-chart-switch", role: "radiogroup", "aria-label": "Show as", children: [_jsxs("label", { className: "ub-btn", "data-size": "sm", children: [_jsx("input", { type: "radio", className: "ub-sr-only", name: name, value: "chart", defaultChecked: true }), "Chart"] }), _jsxs("label", { className: "ub-btn", "data-size": "sm", children: [_jsx("input", { type: "radio", className: "ub-sr-only", name: name, value: "table" }), "Table"] })] }));
}
function ChartTable({ columns, rows, caption, name }) {
    const fmts = columns.map((c) => (c.format ? formatter(c.format) : null));
    const cell = (v, f) => (v == null || v === "" ? "–" : f && typeof v === "number" ? f(v) : String(v));
    return (_jsx("div", { className: "ub-chart-table ub-scroll-cue", "data-view-panel": "table", tabIndex: 0, role: "region", "aria-label": `Table${name ? `: ${name}` : ""}`, children: _jsxs("table", { className: "ub-table", "data-density": "compact", "data-sticky-head": "", children: [caption && _jsx("caption", { children: caption }), _jsx("thead", { children: _jsx("tr", { children: columns.map((c) => _jsx("th", { scope: "col", "data-num": c.format ? "" : undefined, children: c.label }, c.key)) }) }), _jsx("tbody", { children: rows.map((r, i) => _jsx("tr", { children: columns.map((c, k) => _jsx("td", { "data-num": c.format ? "" : undefined, children: cell(r[c.key], fmts[k]) }, c.key)) }, i)) })] }) }));
}
