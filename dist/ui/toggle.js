import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import "ui-baseline/css/form.css";
import { useId } from "react";
import { useValue } from "../state/index.js";
import { Button } from "./button.js";
import { asOptions, useControl, useFormValue } from "./field.js";
import { Icon } from "./icon.js";
/** A button that stays pressed: bold, a grid overlay, "only changes". */
export function Toggle(props) {
    const { label, icon, iconOnly, size, variant = "default", disabled, className } = props;
    const [on, set] = useValue(props, false);
    return (_jsx(Button, { size: size, variant: variant, icon: icon, disabled: disabled, className: className, "aria-pressed": on, "aria-label": iconOnly ? label : undefined, title: iconOnly ? label : undefined, ...(iconOnly ? { "data-icon-only": "" } : {}), onClick: () => set(!on), children: iconOnly ? null : label }));
}
const NONE = [];
/** Two to five short choices, joined: one of them (a view switch), or with `multiple` any of them. */
export function ToggleGroup(props) {
    const options = asOptions(props.options);
    const group = useId();
    const c = useControl(props);
    const [value, set] = useFormValue(c.id, props, props.multiple ? NONE : options[0]?.value ?? "");
    const has = (v) => (Array.isArray(value) ? value.includes(v) : value === v);
    const pick = (v) => set(Array.isArray(value) ? (value.includes(v) ? value.filter((x) => x !== v) : [...value, v]) : v);
    return c.frame(_jsx("div", { ...c.root("ub-segmented"), id: c.id, role: props.multiple ? "group" : "radiogroup", "aria-label": props.label, "aria-describedby": c.describedBy, children: options.map((o) => (_jsxs("label", { "data-icon-only": props.iconOnly ? "" : undefined, title: props.iconOnly ? o.label : undefined, children: [_jsx("input", { type: props.multiple ? "checkbox" : "radio", name: props.name ?? group, value: o.value, "aria-label": props.iconOnly ? o.label : undefined, disabled: props.disabled || o.disabled, checked: has(o.value), onChange: () => pick(o.value) }), o.icon && _jsx(Icon, { name: o.icon }), props.iconOnly ? null : o.label] }, o.value))) }), true);
}
