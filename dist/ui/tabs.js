import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import "ui-baseline/css/nav.css";
import { Tabs as Base } from "@base-ui/react/tabs";
import { cx } from "../lib/cx.js";
import { useValue } from "../state/index.js";
import { Icon } from "./icon.js";
/** Content an .astro page put in a named slot. The server and the browser spell "panel-health" differently, so try both. */
export function slotFor(props, prefix, value) {
    const name = `${prefix}-${value}`, bag = props;
    return bag[name] ?? bag[name.replace(/[-_]([a-z])/g, (_, c) => c.toUpperCase())];
}
/**
 * Views of the same thing, one at a time. With `bind` and no panels it is a
 * switch other islands listen to. If nothing outside needs to know, use
 * Tabs.astro, which ships almost no JavaScript.
 */
export function Tabs({ tabs, label, orientation = "horizontal", className, ...rest }) {
    const [current, set] = useValue(rest, tabs.find((t) => !t.disabled)?.value ?? "");
    const panels = tabs.map((t) => [t.value, t.content ?? slotFor(rest, "panel", t.value)]).filter(([, content]) => content != null);
    return (_jsxs(Base.Root, { className: cx("ub-tabs", className), value: current, onValueChange: (next) => set(next), orientation: orientation, children: [_jsx(Base.List, { className: "ub-tabs-list", "aria-label": label, activateOnFocus: true, children: tabs.map((t) => (_jsxs(Base.Tab, { value: t.value, disabled: t.disabled, className: "ub-tab", children: [t.icon && _jsx(Icon, { name: t.icon, size: "sm" }), t.label, t.count != null && _jsx("span", { className: "ub-tab-count", children: t.count })] }, t.value))) }), panels.length > 0 && _jsx("div", { children: panels.map(([value, content]) => _jsx(Base.Panel, { value: value, className: "ub-tab-panel", children: content }, value)) })] }));
}
