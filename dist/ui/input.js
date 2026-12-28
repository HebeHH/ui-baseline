import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import "ui-baseline/css/form.css";
import { useId } from "react";
import { asOptions, useControl, useFormValue, useTyped } from "./field.js";
import { Icon } from "./icon.js";
/** One line of text. Any native type works: email, tel, url, password. */
export function Input(props) {
    const { value: _v, defaultValue: _d, onValueChange: _o, bind: _b, persist: _p, id: _i, label: _l, labelHidden: _lh, hint: _h, error: _e, size: _s, className: _c, numeric, onChange, ...rest } = props;
    const c = useControl(props);
    const [value, set] = useFormValue(c.id, props, "");
    useTyped(c.id, set);
    return c.frame(_jsx("input", { type: "text", ...rest, ...c.aria, ...c.root("ub-input"), id: c.id, "data-numeric": numeric ? "" : undefined, value: value, onChange: (e) => { onChange?.(e); set(e.target.value); } }));
}
export function Textarea(props) {
    const { value: _v, defaultValue: _d, onValueChange: _o, bind: _b, persist: _p, id: _i, label: _l, labelHidden: _lh, hint: _h, error: _e, size: _s, className: _c, onChange, ...rest } = props;
    const c = useControl(props);
    const [value, set] = useFormValue(c.id, props, "");
    useTyped(c.id, set);
    return c.frame(_jsx("textarea", { ...rest, ...c.aria, ...c.root("ub-textarea"), id: c.id, value: value, onChange: (e) => { onChange?.(e); set(e.target.value); } }));
}
/** Filters something as you type. To jump to one result instead, use Combobox. */
export function SearchInput(props) {
    const { value: _v, defaultValue: _d, onValueChange: _o, bind: _b, persist: _p, id: _i, label, labelHidden: _lh, hint: _h, error: _e, size: _s, className: _c, numeric: _n, onChange, onKeyDown, placeholder, ...rest } = props;
    const c = useControl(props);
    const [value, set] = useFormValue(c.id, props, "");
    useTyped(c.id, set);
    return c.frame(_jsxs("span", { ...c.root("ub-search"), children: [_jsx(Icon, { name: "search" }), _jsx("input", { type: "search", autoComplete: "off", spellCheck: false, ...rest, ...c.aria, id: c.id, className: "ub-input", placeholder: placeholder ?? (label ? `${label}…` : "Search…"), value: value, onChange: (e) => { onChange?.(e); set(e.target.value); }, onKeyDown: (e) => { onKeyDown?.(e); if (e.key === "Escape" && value) {
                    e.stopPropagation();
                    e.preventDefault();
                    set("");
                } } }), value && !props.disabled && (_jsx("button", { type: "button", className: "ub-clear", "aria-label": "Clear search", onClick: (e) => { set(""); (e.currentTarget.parentElement?.querySelector("input"))?.focus(); }, children: _jsx(Icon, { name: "close" }) }))] }));
}
function SlotSelect(props) {
    const id = useId();
    const options = asOptions(props.options);
    const [value, set] = useFormValue(id, props, options[0]?.value ?? "");
    const now = options.find((o) => o.value === value) ?? options[0];
    return (_jsxs("span", { className: "ub-select", children: [_jsx("span", { className: "ub-select-short", "aria-hidden": "true", children: now?.short ?? now?.label }), _jsx("select", { id: id, "aria-label": props.label, name: props.name, disabled: props.disabled, value: now?.value ?? "", onChange: (e) => set(e.target.value), children: options.map((o) => _jsx("option", { value: o.value, disabled: o.disabled, children: o.label }, o.value)) }), _jsx(Icon, { name: "chevron-down" })] }));
}
/** An input joined to a unit, a currency or a select, so the pair reads as one control. */
export function InputGroup(props) {
    const { prefix, suffix, select, selectEnd, children, value: _v, defaultValue: _d, onValueChange: _o, bind: _b, persist: _p, id: _i, label: _l, labelHidden: _lh, hint: _h, error: _e, size: _s, className: _c, numeric, onChange, ...rest } = props;
    const c = useControl(props);
    const [value, set] = useFormValue(c.id, props, "");
    useTyped(c.id, set);
    const root = c.root("ub-input-group");
    if (children)
        return c.frame(_jsx("div", { ...root, children: children }));
    return c.frame(_jsxs("div", { ...root, "data-disabled": props.disabled ? "" : undefined, children: [select && _jsx(SlotSelect, { ...select, disabled: props.disabled }), prefix && _jsx("span", { className: "ub-input-addon", children: prefix }), _jsx("input", { type: "text", ...rest, ...c.aria, id: c.id, className: "ub-input", "data-numeric": numeric ? "" : undefined, value: value, onChange: (e) => { onChange?.(e); set(e.target.value); } }), suffix && _jsx("span", { className: "ub-input-addon", children: suffix }), selectEnd && _jsx(SlotSelect, { ...selectEnd, disabled: props.disabled })] }));
}
