import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import "ui-baseline/css/form.css";
import { NumberField as Base } from "@base-ui/react/number-field";
import { useControl, useFormValue } from "./field.js";
import { Icon } from "./icon.js";
/** A typed number that can also be nudged: arrows step it, commas are understood, and it is tidied when you leave. */
export function NumberField(props) {
    const { min, max, step = 1, largeStep = step * 10, prefix, suffix, format, locale = "en-NZ", steppers = true, placeholder, required, disabled, name } = props;
    const c = useControl(props);
    const [value, set] = useFormValue(c.id, props, null);
    return c.frame(_jsxs(Base.Root, { ...c.root("ub-number"), id: c.id, value: value, onValueChange: (v) => set(v), min: min, max: max, step: step, largeStep: largeStep, format: format, locale: locale, disabled: disabled, required: required, name: name, children: [prefix && _jsx("span", { className: "ub-input-addon", children: prefix }), _jsx(Base.Input, { ...c.aria, placeholder: placeholder }), suffix && _jsx("span", { className: "ub-input-addon", children: suffix }), steppers && _jsxs(_Fragment, { children: [_jsx(Base.Decrement, { "aria-label": "Less", children: _jsx(Icon, { name: "minus" }) }), _jsx(Base.Increment, { "aria-label": "More", children: _jsx(Icon, { name: "plus" }) })] })] }));
}
