import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import "ui-baseline/css/form.css";
import { cx } from "../lib/cx.js";
import { useControl, useFormValue } from "./field.js";
/** A setting that applies the moment you flip it. In a form with a Submit button, use Checkbox. */
export function Switch(props) {
    const { label, labelHidden, hint, end, disabled, name, className } = props;
    const c = useControl({ id: props.id });
    const [on, set] = useFormValue(c.id, props, false);
    return (_jsxs("label", { className: cx("ub-switch", className), "data-end": end ? "" : undefined, children: [_jsx("input", { type: "checkbox", role: "switch", id: c.id, "aria-describedby": c.describedBy, name: name, disabled: disabled, checked: on, onChange: (e) => set(e.target.checked) }), _jsxs("span", { className: labelHidden ? "ub-sr-only" : "ub-check-text", children: [label, hint && _jsx("span", { className: "ub-check-hint", children: hint })] })] }));
}
