import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import "ui-baseline/css/nav.css";
import { NavigationMenu as Base } from "@base-ui/react/navigation-menu";
import { useState } from "react";
import { cx } from "../lib/cx.js";
import { useOnFold } from "./dialog.js";
import { Icon } from "./icon.js";
import { EDGE, GAP } from "./popover.js";
import { Sheet } from "./sheet.js";
const within = (e, href) => href != null && (e.href === href || !!e.links?.some((l) => l.href === href));
/** The site's main navigation, with panels that say what is behind each part. */
export function NavigationMenu({ items, label = "Main", currentHref, collapse = true, className }) {
    // one navigation in two forms: when the screen folds or unfolds, what was open belongs to the form that has gone
    const [panel, setPanel] = useState(null), [sheet, setSheet] = useState(false);
    useOnFold(980, () => { if (collapse) {
        setPanel(null);
        setSheet(false);
    } });
    const page = (href) => (href === currentHref ? "page" : undefined);
    const card = (l) => _jsxs(_Fragment, { children: [_jsx("strong", { children: l.label }), l.note && _jsx("span", { children: l.note })] });
    return (_jsxs("div", { className: cx("ub-navmenu", className), "data-collapse": collapse ? "" : undefined, children: [_jsxs(Base.Root, { className: "ub-navmenu-full", "aria-label": label, value: panel, onValueChange: (next) => setPanel(next), children: [_jsx(Base.List, { className: "ub-navmenu-list", children: items.map((e) => (_jsx(Base.Item, { value: e.label, children: e.links ? (_jsxs(_Fragment, { children: [_jsxs(Base.Trigger, { className: "ub-navmenu-link", "data-current": within(e, currentHref) ? "" : undefined, children: [e.label, _jsx(Icon, { name: "chevron-down" })] }), _jsxs(Base.Content, { className: "ub-navmenu-panel", children: [_jsx("ul", { className: "ub-navmenu-links", style: { "--cols": e.columns ?? (e.links.length > 4 ? 2 : 1) }, children: e.links.map((l) => _jsx("li", { children: _jsx(Base.Link, { className: "ub-navmenu-card", href: l.href, "aria-current": page(l.href), closeOnClick: true, children: card(l) }) }, l.href)) }), e.feature && _jsxs("div", { className: "ub-navmenu-feature", children: [_jsx("strong", { children: e.feature.title }), _jsx("p", { children: e.feature.text }), _jsx(Base.Link, { href: e.feature.href, children: e.feature.action })] })] })] })) : _jsx(Base.Link, { className: "ub-navmenu-link", href: e.href, "aria-current": page(e.href ?? ""), children: e.label }) }, e.label))) }), _jsx(Base.Portal, { children: _jsx(Base.Positioner, { className: "ub-navmenu-positioner", sideOffset: GAP, collisionPadding: EDGE, align: "start", children: _jsx(Base.Popup, { className: "ub-navmenu-popup", children: _jsx(Base.Viewport, { className: "ub-navmenu-viewport" }) }) }) })] }), collapse && (_jsx("div", { className: "ub-navmenu-compact", children: _jsx(Sheet, { trigger: { label: "Menu", icon: "menu", variant: "ghost" }, title: label === "Main" ? "Menu" : label, side: "left", open: sheet, onOpenChange: setSheet, children: _jsx("nav", { "aria-label": label, children: items.map((e) => (_jsxs("div", { className: "ub-navmenu-group", children: [e.links ? _jsx("strong", { children: e.label }) : _jsx("a", { "data-close": "", href: e.href, "aria-current": page(e.href ?? ""), children: e.label }), e.links && _jsx("ul", { children: e.links.map((l) => _jsx("li", { children: _jsx("a", { className: "ub-navmenu-card", "data-close": "", href: l.href, "aria-current": page(l.href), children: card(l) }) }, l.href)) })] }, e.label))) }) }) }))] }));
}
