import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import "ui-baseline/css/form.css";
import { useId } from "react";
import { asOptions, Fieldset, useFormValue } from "./field.js";
/** One from a few, where the differences need reading. For two to four short words, ToggleGroup takes less room. */
export function RadioGroup(props) {
    const { label, labelHidden, hint, error, size, disabled, name, className, layout } = props;
    const own = useId(), id = props.id ?? own;
    const [value, set] = useFormValue(id, props, "");
    return (_jsx(Fieldset, { id: id, label: label, labelHidden: labelHidden, hint: hint, error: error, size: size === "md" ? undefined : size, disabled: disabled, className: className, children: _jsx("div", { className: "ub-check-list", "data-row": layout === "row" ? "" : undefined, style: layout === "columns" ? { "--check-min": "calc(var(--space-16) * 2.5)" } : undefined, children: asOptions(props.options).map((o) => (_jsxs("label", { className: "ub-check", children: [_jsx("input", { type: "radio", name: name ?? own, value: o.value, disabled: o.disabled, checked: value === o.value, onChange: () => set(o.value) }), _jsxs("span", { className: "ub-check-text", children: [o.label, o.hint && _jsx("span", { className: "ub-check-hint", children: o.hint })] })] }, o.value))) }) }));
}
