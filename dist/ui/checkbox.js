import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import "ui-baseline/css/form.css";
import "ui-baseline/css/card.css";
import { useEffect, useId, useRef } from "react";
import { cx } from "../lib/cx.js";
import { series } from "../lib/chart-theme.js";
import { asOptions, Fieldset, useControl, useFormValue } from "./field.js";
function Box({ checked, mixed, onChange, label, hint, swatch, className, invalid, describedBy, ...input }) {
    const ref = useRef(null);
    // "some of them" has no HTML attribute, only this property
    useEffect(() => { if (ref.current)
        ref.current.indeterminate = !!mixed; }, [mixed, checked]);
    return (_jsxs("label", { className: cx("ub-check", className), "data-invalid": invalid ? "" : undefined, children: [_jsx("input", { ref: ref, type: "checkbox", ...input, "aria-invalid": invalid || undefined, "aria-describedby": describedBy, checked: checked, onChange: (e) => onChange(e.target.checked) }), swatch !== undefined && _jsx("span", { className: "ub-swatch", style: { background: series(swatch) } }), _jsxs("span", { className: "ub-check-text", children: [label, hint && _jsx("span", { className: "ub-check-hint", children: hint })] })] }));
}
/** One yes or no, sent with a form. For a setting that applies at once, use Switch. */
export function Checkbox(props) {
    const c = useControl({ ...props, label: undefined, hint: undefined });
    const [on, set] = useFormValue(c.id, props, false);
    return c.frame(_jsx(Box, { id: c.id, label: props.label, hint: props.hint, checked: on, mixed: props.indeterminate, onChange: set, name: props.name, disabled: props.disabled, required: props.required, invalid: !!props.error, describedBy: c.describedBy, className: props.error ? undefined : props.className }));
}
const NONE = [];
/** Several from a short list, all in view. Above about eight, use MultiSelect. Values are in the order they were ticked. */
export function CheckboxGroup(props) {
    const { label, labelHidden, hint, error, size, disabled, name, className, layout, all } = props;
    const own = useId(), id = props.id ?? own;
    const options = asOptions(props.options);
    const [value, set] = useFormValue(id, props, NONE);
    const open = options.filter((o) => !o.disabled), every = open.every((o) => value.includes(o.value)), some = open.some((o) => value.includes(o.value));
    return (_jsx(Fieldset, { id: id, label: label, labelHidden: labelHidden, hint: hint, error: error, size: size === "md" ? undefined : size, disabled: disabled, className: className, children: _jsxs("div", { className: "ub-check-list", "data-row": layout === "row" ? "" : undefined, style: layout === "columns" ? { "--check-min": "calc(var(--space-16) * 2.5)" } : undefined, children: [all && _jsx(Box, { className: "ub-check-all", label: all, checked: every, mixed: some && !every, onChange: (on) => set(on ? [...value, ...open.map((o) => o.value).filter((v) => !value.includes(v))] : value.filter((v) => !open.some((o) => o.value === v))) }), options.map((o) => _jsx(Box, { name: name, value: o.value, label: o.label, hint: o.hint, swatch: o.swatch, disabled: o.disabled, checked: value.includes(o.value), onChange: (on) => set(on ? [...value, o.value] : value.filter((v) => v !== o.value)) }, o.value))] }) }));
}
