import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import "ui-baseline/css/form.css";
import "ui-baseline/css/card.css";
import "ui-baseline/css/combobox.css";
import "ui-baseline/css/scroll.css";
import { useRef, useState } from "react";
import { Select as Base } from "@base-ui/react/select";
import { series } from "../lib/chart-theme.js";
import { asOptions, densityOf, grouped, useControl, useFormValue } from "./field.js";
import { Icon } from "./icon.js";
export { NativeSelect } from "./native-select.js";
const Mark = ({ option }) => option?.icon ? _jsx(Icon, { name: option.icon }) : option?.swatch !== undefined ? _jsx("span", { className: "ub-swatch", style: { "--swatch": series(option.swatch), background: series(option.swatch) } }) : null;
/** A select whose options carry more than a word: a second line, an icon, a colour, a figure. Otherwise use NativeSelect, from ui/native-select. */
export function Select(props) {
    const { placeholder = "Choose…", inline, label, disabled, name } = props;
    const options = asOptions(props.options);
    const c = useControl({ ...props, labelHidden: props.labelHidden || inline });
    const [value, set] = useFormValue(c.id, props, "");
    const trigger = useRef(null);
    const [density, setDensity] = useState();
    const now = options.find((o) => o.value === value);
    return c.frame(_jsxs(Base.Root, { value: value || null, onValueChange: (v) => set(v ?? ""), onOpenChange: () => setDensity(densityOf(trigger.current)), items: options, disabled: disabled, name: name, modal: false, children: [_jsxs(Base.Trigger, { ref: trigger, id: c.id, ...c.aria, ...c.root("ub-select-trigger"), children: [inline && _jsx("span", { className: "ub-select-inline", "aria-hidden": "true", children: label }), _jsxs("span", { className: "ub-select-value", children: [_jsx(Mark, { option: now }), _jsx(Base.Value, { placeholder: placeholder })] }), _jsx(Base.Icon, { className: "ub-select-icon", children: _jsx(Icon, { name: "chevron-down" }) })] }), _jsx(Base.Portal, { children: _jsx(Base.Positioner, { className: "ub-drop-layer", "data-density": density, align: "start", sideOffset: 4, collisionPadding: 8, alignItemWithTrigger: false, children: _jsx(Base.Popup, { className: "ub-drop", "data-fit": "", children: _jsx(Base.List, { className: "ub-listbox ub-scroll-cue", children: grouped(options).map((g, i) => (_jsxs(Base.Group, { className: "ub-listbox-group", children: [g.group && _jsx(Base.GroupLabel, { className: "ub-listbox-head", children: g.group }), g.options.map((o) => (_jsxs(Base.Item, { value: o.value, label: o.label, disabled: o.disabled, className: "ub-option", children: [_jsx(Mark, { option: o }), _jsxs("span", { className: "ub-option-text", children: [_jsx(Base.ItemText, { children: o.label }), o.description && _jsx("span", { className: "ub-option-desc", children: o.description })] }), o.hint && _jsx("span", { className: "ub-option-hint", children: o.hint }), _jsx(Icon, { name: "check", className: "ub-option-tick" })] }, o.value)))] }, i))) }) }) }) })] }));
}
