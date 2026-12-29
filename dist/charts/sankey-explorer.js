import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import "ui-baseline/css/toolbar.css";
import "ui-baseline/css/overlay.css";
import "ui-baseline/css/sankey.css";
import { useMemo, useRef } from "react";
import { fill } from "../lib/chart-theme.js";
import { cx } from "../lib/cx.js";
import { formatter } from "../lib/format.js";
import { useValue } from "../state/index.js";
import { BarList } from "../ui/bars.js";
import { Button } from "../ui/button.js";
import { Combobox } from "../ui/combobox.js";
import { MultiSelect } from "../ui/multi-select.js";
import { DockedSheet } from "../ui/sheet.js";
import { ToggleGroup } from "../ui/toggle.js";
import { isNarrow, Meters, Sankey, useBox } from "./sankey.js";
import { buildTree, canOpen, kindLine, nextLevel, openBranch, pathTo, reveal, toggleBranch } from "./sankey-layout.js";
const NONE = [];
const MODES = [{ value: "fit", label: "Fit" }, { value: "zoom", label: "Zoom" }];
/** The whole thing in one island: find, filter, fit or zoom, the chart, and a panel about the box you picked. */
export function SankeyExplorer({ bind, nodes, label, format, titles, sides, filter, find = "Find a box", defaultOpen, defaultSelected = null, defaultMode = "fit", height = "fill", persist, className }) {
    const key = (name) => (bind ? `${bind}.${name}` : undefined);
    const start = useMemo(() => defaultOpen ?? NONE, [defaultOpen]);
    const [open, setOpen] = useValue({ defaultValue: start, bind: key("open"), persist }, NONE);
    const [selected, setSelected] = useValue({ defaultValue: defaultSelected, bind: key("selected"), persist }, null);
    const [mode, setMode] = useValue({ defaultValue: defaultMode, bind: key("mode"), persist }, "fit");
    const [picked, setPicked] = useValue({ bind: key("filter"), persist }, NONE);
    const root = useRef(null);
    const tree = useMemo(() => buildTree(nodes), [nodes]);
    const money = useMemo(() => formatter(format), [format]);
    const size = useBox(root), narrow = size !== null && isNarrow(size);
    const only = useMemo(() => filter && { from: filter.options.flatMap((o) => o.ids), show: filter.options.filter((o) => picked.includes(o.value)).flatMap((o) => o.ids) }, [filter, picked]);
    const options = useMemo(() => [...tree.byId.values()].filter((n) => n !== tree.root && n.value > 0).sort((a, b) => a.depth - b.depth || b.value - a.value).map((n) => ({
        value: n.id, label: n.label, hint: money(n.value),
        description: [kindLine(n.kind, n.label), ...pathTo(tree, n.id).slice(1).map((p) => p.label)].filter(Boolean).join(" · "),
        keywords: [...(n.keywords ?? []), ...(n.kind ? [n.kind] : [])],
    })), [tree, money]);
    /** From the find box or the panel: put it on the chart, open it, select it. */
    const goTo = (id) => {
        if (!tree.byId.has(id))
            return;
        const shown = reveal(tree, open, id);
        setOpen(canOpen(tree, id) ? openBranch(shown, id) : shown);
        setSelected(id);
    };
    const filterTo = (values) => {
        setPicked(values);
        const ids = filter.options.filter((o) => values.includes(o.value)).flatMap((o) => o.ids);
        if (ids.length)
            setOpen(ids.reduce((o, id) => reveal(tree, o, id), open));
    };
    const next = nextLevel(tree, open);
    const same = open.length === start.length && open.every((o) => start.includes(o));
    const pristine = same && !selected && !picked.length && mode === defaultMode;
    return (_jsxs("div", { ref: root, className: cx("ub-sankey-explorer", className), "data-height": typeof height === "string" ? height : undefined, style: typeof height === "number" ? { "--sankey-height": `${height}px` } : undefined, children: [_jsxs("div", { className: "ub-toolbar", "data-keep-sheet": "", "data-density": "compact", role: "group", "aria-label": "Chart controls", children: [_jsx("div", { className: "ub-toolbar-group", "data-grow": "", children: _jsx(Combobox, { label: find, labelHidden: true, placeholder: find, options: options, mode: "jump", onSelect: (o) => goTo(o.value) }) }), filter && (_jsx("div", { className: "ub-toolbar-group", "data-grow": "", "data-wide-only": "", children: _jsx(MultiSelect, { label: filter.label, labelHidden: true, summary: "count", noun: filter.noun, options: filter.options, value: picked, onValueChange: filterTo }) })), _jsxs("div", { className: "ub-toolbar-end", children: [_jsx(Button, { "data-wide-only": "", size: "sm", variant: "ghost", icon: "layers", disabled: !next.length, title: next.length ? undefined : "Every branch is open", onClick: () => setOpen(openBranch(open, ...next)), children: "Open next level" }), _jsx(Button, { "data-wide-only": "", size: "sm", variant: "ghost", icon: "collapse", disabled: !open.length, onClick: () => { setOpen([]); if (selected && (tree.byId.get(selected)?.depth ?? 0) > 1)
                                    setSelected(null); }, children: "Collapse all" }), _jsx(Button, { size: "sm", variant: "ghost", icon: "undo", disabled: pristine, onClick: () => { setOpen(start); setSelected(null); setPicked([]); setMode(defaultMode); }, children: "Reset" }), _jsx("div", { "data-wide-only": "", children: _jsx(ToggleGroup, { label: "Layout", labelHidden: true, options: MODES, value: mode, onValueChange: (v) => setMode(v) }) })] })] }), _jsxs("div", { className: "ub-docked ub-sankey-main", children: [_jsx(Sankey, { label: label, nodes: nodes, format: format, titles: titles, sides: sides, only: only, open: open, onOpenChange: setOpen, selected: selected, onSelectedChange: setSelected, mode: mode, view: size ? (narrow ? "steps" : "chart") : undefined, tapTip: false }), _jsx(Panel, { tree: tree, id: narrow ? null : selected, open: open, money: money, format: format, goTo: goTo, close: () => setSelected(null), toggle: () => { if (selected)
                            setOpen(toggleBranch(tree, open, selected)); } })] })] }));
}
/** About one box, top to bottom: where it sits, its name, how much, how much of what, what it is made of. */
function Panel({ tree, id, open, money, format, goTo, close, toggle }) {
    const node = id === null ? undefined : tree.byId.get(id), hub = node === tree.root;
    const isOpen = !!node && open.includes(node.id), n = node?.kids.length ?? 0, noun = node?.nouns?.[n === 1 ? 0 : 1] ?? (n === 1 ? "part" : "parts");
    const lists = !node ? [] : hub ? [["Comes from", node.kids.filter((k) => k.side === "in")], ["Goes to", node.kids.filter((k) => k.side === "out")]] : [["Made up of", node.kids]];
    return (_jsx(DockedSheet, { className: "ub-sankey-panel", value: node ? node.id : null, onValueChange: (v) => { if (typeof v === "string")
            goTo(v);
        else
            close(); }, title: node?.label ?? "", kind: node && kindLine(node.kind, node.label), path: node && pathTo(tree, node.id).map((p) => ({ label: p.label, value: p.id })), accent: node?.color == null ? undefined : fill(node.color), footer: n > 0 && !hub ? _jsx(Button, { variant: "secondary", size: "sm", icon: isOpen ? "collapse" : "layers", onClick: toggle, children: isOpen ? "Close this branch" : `Show its ${n} ${noun} in the chart` }) : undefined, children: node && (_jsxs(_Fragment, { children: [_jsx("p", { className: "ub-sankey-figure", children: money(node.value) }), !hub && _jsx(Meters, { tree: tree, node: node }), node.description && _jsx("p", { children: node.description }), lists.map(([title, kids]) => kids.length > 0 && (_jsxs("section", { children: [_jsxs("h3", { className: "ub-section-label", "data-weight": "light", children: [title, " ", _jsx("span", { children: hub ? kids.length : `${n} ${noun}` })] }), _jsx(BarList, { format: format, value: null, onValueChange: (v) => { if (v)
                                goTo(v); }, items: [...kids].sort((a, b) => b.value - a.value).map((k) => ({ id: k.id, label: k.label, value: k.value, color: k.color == null ? undefined : fill(k.color) })) })] }, title)))] })) }));
}
