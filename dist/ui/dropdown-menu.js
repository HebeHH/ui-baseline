import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import "ui-baseline/css/overlay.css";
import "ui-baseline/css/menu.css";
import "ui-baseline/css/scroll.css";
import { Menu as Base } from "@base-ui/react/menu";
import { useRef } from "react";
import { cx } from "../lib/cx.js";
import { useValue } from "../state/index.js";
import { applyShared, Scoped, triggerElement, useOpen } from "./dialog.js";
import { Icon } from "./icon.js";
import { EDGE, GAP } from "./popover.js";
/** The lead column is there for the whole list or for none of it, so labels line up. */
const hasLead = (items) => items.some((i) => i.type === "checkbox" || i.type === "radio" || (i.type === "group" ? hasLead(i.items) : "icon" in i && !!i.icon));
const Label = ({ label, note }) => _jsxs("span", { className: "ub-menu-label", children: [label, note && _jsx("span", { className: "ub-menu-note", children: note })] });
const Lead = ({ show, children }) => (show ? _jsx("span", { className: "ub-menu-lead", "aria-hidden": "true", children: children }) : null);
/** Rows from data. DropdownMenu and ContextMenu both draw theirs with this. */
export function MenuEntries({ items, lead = hasLead(items) }) {
    return _jsx(_Fragment, { children: items.map((item, i) => _jsx(Entry, { item: item, lead: lead }, i)) });
}
function Entry({ item, lead }) {
    switch (item.type) {
        case "separator": return _jsx(Base.Separator, { className: "ub-menu-separator" });
        case "checkbox": return _jsx(CheckboxEntry, { item: item });
        case "radio": return _jsx(RadioEntry, { item: item });
        case "group": return _jsxs(Base.Group, { children: [_jsx(Base.GroupLabel, { className: "ub-menu-heading", children: item.label }), _jsx(MenuEntries, { items: item.items, lead: lead })] });
        case "submenu": return (_jsxs(Base.SubmenuRoot, { children: [_jsxs(Base.SubmenuTrigger, { className: "ub-menu-item", disabled: item.disabled, label: item.label, children: [_jsx(Lead, { show: lead, children: item.icon && _jsx(Icon, { name: item.icon }) }), _jsx(Label, { label: item.label }), _jsx("span", { className: "ub-menu-end", children: _jsx(Icon, { name: "chevron-right" }) })] }), _jsx(MenuPopup, { side: "right", align: "start", nested: true, children: _jsx(MenuEntries, { items: item.items }) })] }));
        default: {
            const inner = _jsxs(_Fragment, { children: [_jsx(Lead, { show: lead, children: item.icon && _jsx(Icon, { name: item.icon }) }), _jsx(Label, { label: item.label, note: item.note }), item.shortcut && _jsx("kbd", { className: "ub-menu-end", children: item.shortcut })] });
            const act = () => { applyShared(item.set); item.onSelect?.(); };
            const shared = { className: "ub-menu-item", "data-tone": item.tone, label: item.label, onClick: act };
            return item.href && !item.disabled ? _jsx(Base.LinkItem, { ...shared, href: item.href, closeOnClick: true, children: inner }) : _jsx(Base.Item, { ...shared, disabled: item.disabled, children: inner });
        }
    }
}
function CheckboxEntry({ item }) {
    const [on, set] = useValue(item, false);
    return (_jsxs(Base.CheckboxItem, { className: "ub-menu-item", checked: !!on, onCheckedChange: (next) => set(next), disabled: item.disabled, label: item.label, children: [_jsx(Lead, { show: true, children: _jsx(Base.CheckboxItemIndicator, { children: _jsx(Icon, { name: "check" }) }) }), _jsx(Label, { label: item.label, note: item.note })] }));
}
function RadioEntry({ item }) {
    const [chosen, set] = useValue(item, item.options[0]?.value ?? "");
    return (_jsxs(Base.RadioGroup, { value: chosen, onValueChange: (next) => set(next), children: [item.label && _jsx(Base.GroupLabel, { className: "ub-menu-heading", children: item.label }), item.options.map((o) => (_jsxs(Base.RadioItem, { value: o.value, className: "ub-menu-item", disabled: o.disabled, label: o.label, children: [_jsx(Lead, { show: true, children: _jsx(Base.RadioItemIndicator, { className: "ub-menu-dot" }) }), _jsx(Label, { label: o.label, note: o.note })] }, o.value)))] }));
}
/** The box the rows sit in. */
export function MenuPopup({ children, className, from, nested, context, side, align, arrow }) {
    return (_jsx(Base.Portal, { children: _jsx(Base.Positioner, { className: "ub-positioner", side: side, align: align, sideOffset: context || nested ? 0 : arrow ? GAP * 2 : GAP, collisionPadding: EDGE, children: _jsx(Base.Popup, { className: cx("ub-menu ub-scroll-cue", className), render: _jsx(Scoped, { from: from }), children: children }) }) }));
}
export const MenuRoot = Base.Root, MenuTrigger = Base.Trigger, MenuItem = Base.Item, MenuSeparator = Base.Separator;
/** A button with a list of commands. For choosing a value in a form, use Select instead. */
export function DropdownMenu({ trigger, items, side = "bottom", align = "start", className, ...state }) {
    const [open, setOpen] = useOpen(state);
    const from = useRef(null);
    return (_jsxs(Base.Root, { open: !!open, onOpenChange: (next) => setOpen(next), modal: false, children: [_jsx(Base.Trigger, { ref: from, render: triggerElement(trigger, { iconEnd: "chevron-down" }) }), _jsx(MenuPopup, { side: side, align: align, from: from, className: className, children: _jsx(MenuEntries, { items: items }) })] }));
}
