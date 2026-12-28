import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import "ui-baseline/css/form.css";
import { Fragment } from "react";
import { asOptions, grouped, useControl, useFormValue } from "./field.js";
import { Icon } from "./icon.js";
/** The browser's own select, in our box. The default choice: it works without JavaScript and opens the phone's own picker. */
export function NativeSelect(props) {
    const { value: _v, defaultValue: _d, onValueChange: _o, bind: _b, persist: _p, id: _i, label, labelHidden, hint: _h, error: _e, size: _s, className: _c, options: given, placeholder, inline, onChange, ...rest } = props;
    const options = asOptions(given);
    const c = useControl({ ...props, labelHidden: labelHidden || inline });
    const [value, set] = useFormValue(c.id, props, placeholder ? "" : options[0]?.value ?? "");
    return c.frame(_jsxs("span", { ...c.root("ub-select"), children: [inline && _jsx("span", { className: "ub-select-inline", "aria-hidden": "true", children: label }), _jsxs("select", { ...rest, ...c.aria, id: c.id, value: value, onChange: (e) => { onChange?.(e); set(e.target.value); }, children: [placeholder && _jsx("option", { value: "", children: placeholder }), grouped(options).map((g, i) => {
                        const items = g.options.map((o) => _jsxs("option", { value: o.value, disabled: o.disabled, children: [o.label, o.hint ? ` (${o.hint})` : ""] }, o.value));
                        return g.group ? _jsx("optgroup", { label: g.group, children: items }, i) : _jsx(Fragment, { children: items }, i);
                    })] }), _jsx(Icon, { name: "chevron-down" })] }));
}
