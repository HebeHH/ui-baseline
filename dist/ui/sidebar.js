import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import "ui-baseline/css/sidebar.css";
import "ui-baseline/css/scroll.css";
import { useState } from "react";
import { cx } from "../lib/cx.js";
import { useValue } from "../state/index.js";
import { IconButton } from "./button.js";
import { useOnFold } from "./dialog.js";
import { Icon } from "./icon.js";
import { Sheet } from "./sheet.js";
import { Tooltip, TooltipGroup } from "./tooltip.js";
/** A tool's own navigation. Put it and the page's <main> in <div class="ub-with-sidebar">. */
export function Sidebar({ title, href, groups, currentHref, footer, className, ...value }) {
    const [folded, setFolded] = useValue(value, false);
    // the sheet is for narrow screens; when the screen unfolds the sidebar itself is there again
    const [sheet, setSheet] = useState(false);
    useOnFold(980, (narrow) => { if (!narrow)
        setSheet(false); });
    const page = (h) => (h === currentHref ? "page" : undefined);
    const holds = (l) => l.href === currentHref || !!l.links?.some((s) => s.href === currentHref);
    const all = groups.flatMap((g) => g.links.flatMap((l) => [l, ...(l.links ?? [])]));
    const now = all.find((l) => l.href === currentHref)?.label;
    const nav = (narrow) => groups.map((g, i) => (_jsxs("div", { className: "ub-sidebar-group", children: [g.title && !narrow && _jsx("p", { className: "ub-sidebar-group-title", children: g.title }), _jsx("ul", { className: "ub-sidebar-list", "aria-label": g.title, children: g.links.map((l) => {
                    // data-close: following a link shuts the sheet it may be in. Folded, the icon stands for its sub-pages too
                    const link = (_jsxs("a", { className: "ub-sidebar-link", "data-close": "", href: l.href, "aria-current": page(l.href) ?? (narrow && holds(l) ? "true" : undefined), children: [_jsx(Icon, { name: l.icon }), _jsx("span", { children: l.label }), l.count != null && _jsx("span", { className: "ub-sidebar-count", children: l.count })] }));
                    return (_jsxs("li", { children: [narrow ? _jsx(Tooltip, { trigger: link, text: l.label, side: "right", delay: 0 }) : link, l.links && holds(l) && !narrow && _jsx("ul", { className: "ub-sidebar-sub", children: l.links.map((s) => _jsx("li", { children: _jsx("a", { className: "ub-sidebar-link", "data-close": "", href: s.href, "aria-current": page(s.href), children: _jsx("span", { children: s.label }) }) }, s.href)) })] }, l.href));
                }) })] }, i)));
    return (_jsxs(_Fragment, { children: [_jsxs("div", { className: "ub-sidebar-bar", children: [_jsx(Sheet, { trigger: { label: title, icon: "menu", variant: "ghost", size: "sm" }, title: title, side: "left", open: sheet, onOpenChange: setSheet, children: _jsx("nav", { className: "ub-sidebar-nav", "aria-label": title, children: nav(false) }) }), now && _jsx("span", { children: now })] }), _jsxs("div", { className: cx("ub-sidebar", className), "data-collapsed": folded ? "" : undefined, children: [_jsxs("div", { className: "ub-sidebar-head", children: [href ? _jsx("a", { className: "ub-sidebar-title", href: href, children: title }) : _jsx("span", { className: "ub-sidebar-title", children: title }), _jsx(IconButton, { icon: "panel-left", size: "sm", label: folded ? "Show labels" : "Fold to icons", "aria-expanded": !folded, onClick: () => setFolded(!folded) })] }), _jsx(TooltipGroup, { children: _jsx("nav", { className: "ub-sidebar-nav ub-scroll-cue", "aria-label": title, children: nav(!!folded) }) }), footer != null && _jsx("div", { className: "ub-sidebar-foot", children: footer })] })] }));
}
