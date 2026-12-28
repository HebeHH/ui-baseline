import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import "ui-baseline/css/form.css";
import { createContext, useContext, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { cx } from "../lib/cx.js";
import { useValue } from "../state/index.js";
// only reaches controls in the same island; across islands use ids or give the control its own label
const FieldContext = createContext(null);
const messages = (id, hint, error) => error ? _jsx("p", { className: "ub-field-error", id: `${id}-error`, children: error }) : hint ? _jsx("p", { className: "ub-field-hint", id: `${id}-hint`, children: hint }) : null;
const describe = (id, hint, error) => (error ? `${id}-error` : hint ? `${id}-hint` : undefined);
/** A label, one control, and a hint or error. The control inside picks up its id and description by itself. */
export function Field({ label, hint, error, note, id: given, parts, size, className, children }) {
    const own = useId(), id = given ?? own;
    const Tag = parts ? "span" : "label";
    const state = { id, labelId: `${id}-label`, describedBy: describe(id, hint, error), invalid: !!error, size };
    return (_jsxs("div", { className: cx("ub-field", className), "data-size": size, "data-invalid": error ? "" : undefined, children: [label && _jsxs(Tag, { className: "ub-field-label", id: state.labelId, ...(parts ? {} : { htmlFor: id }), children: [label, note && _jsx("span", { className: "ub-field-note", children: note })] }), _jsx(FieldContext, { value: state, children: children }), messages(id, hint, error)] }));
}
/** A label over a set of controls (radios, checkboxes, two dates). A real fieldset, so the label is read with each one. */
export function Fieldset({ label, labelHidden, hint, error, note, id: given, size, disabled, className, children }) {
    const own = useId(), id = given ?? own;
    return (_jsxs("fieldset", { className: cx("ub-field", className), id: id, "data-size": size, disabled: disabled, "data-invalid": error ? "" : undefined, "aria-describedby": describe(id, hint, error), children: [_jsxs("legend", { className: labelHidden ? "ub-sr-only" : "ub-field-label", children: [label, note && _jsx("span", { className: "ub-field-note", children: note })] }), _jsx(FieldContext, { value: null, children: children }), messages(id, hint, error)] }));
}
/** Fields side by side, as many as fit, one column on a phone. */
export const FieldGroup = ({ className, children }) => _jsx("div", { className: cx("ub-field-group", className), children: children });
/** A label on its own, for a control you wire up yourself. */
export const Label = ({ htmlFor, note, children }) => _jsxs("label", { className: "ub-field-label", htmlFor: htmlFor, children: [children, note && _jsx("span", { className: "ub-field-note", children: note })] });
/**
 * For control authors: works out the id, the description and the accessible
 * name from the control's own props or the Field around it, and `frame` draws
 * the label, hint and error when the control brings its own.
 */
export function useControl({ id: given, label, labelHidden, hint, error, size, className }) {
    const field = useContext(FieldContext), own = useId();
    const id = given ?? field?.id ?? own;
    const framed = !!((label && !labelHidden) || hint || error);
    const describedBy = describe(id, hint, error) ?? field?.describedBy;
    const invalid = !!error || !!field?.invalid;
    return {
        id,
        /** Spread on the element that takes focus. */
        aria: { "aria-label": label && labelHidden ? label : undefined, "aria-describedby": describedBy, "aria-invalid": invalid || undefined },
        describedBy,
        /** Spread on the control's own outermost element, after its class: root("ub-input"). */
        root: (base) => ({ className: cx(base, !framed && className), "data-size": framed || size === "md" ? undefined : size }),
        frame: (control, parts) => (framed ? _jsx(Field, { parts: parts, id: id, label: labelHidden ? undefined : label, hint: hint, error: error, size: size === "md" ? undefined : size, className: className, children: control }) : control),
    };
}
/**
 * useValue for anything that can sit in a form: a Reset button puts it back to
 * where it started. `id` is the control's, or that of the set it is in. A
 * control you hold the value of (`value`) is yours to reset.
 */
export function useFormValue(id, props, fallback) {
    const [value, set] = useValue(props, fallback);
    const back = useRef(() => { });
    back.current = () => {
        if (props.value !== undefined)
            return;
        const start = props.defaultValue ?? fallback, el = document.getElementById(id);
        set(start);
        // the browser's own reset goes to the first option, and React sees no change to correct
        if (el instanceof HTMLSelectElement)
            el.value = String(start);
    };
    useEffect(() => {
        // after the browser has done its own reset, which would undo ours
        const on = (e) => { const el = document.getElementById(id); if (!e.defaultPrevented && el && e.target.contains(el))
            setTimeout(() => back.current()); };
        document.addEventListener("reset", on);
        return () => document.removeEventListener("reset", on);
    }, [id]);
    return [value, set];
}
/** What a reader has put in a text box that React hasn't taken over yet: the server's text is still its default. */
function typedIn(id) {
    if (typeof document === "undefined")
        return null;
    const el = document.getElementById(id);
    if (!(el instanceof HTMLTextAreaElement || (el instanceof HTMLInputElement && !/^(?:checkbox|radio|range|color|file|hidden)$/.test(el.type))))
        return null;
    // a half-typed date or number reads as empty, so there is nothing to keep
    return el.value === el.defaultValue || (!el.value && /^(?:number|date|time|month|week|datetime-local)$/.test(el.type)) ? null : el.value;
}
/**
 * For text boxes: the page is there to type in before its script is. This hands over what was typed by then, once, so
 * waking up doesn't wipe it. `id` is the box's own.
 */
export function useTyped(id, take) {
    // read while drawing as well as after: React puts a textarea's first text back in between
    const [early] = useState(() => typedIn(id));
    const latest = useRef(take);
    latest.current = take;
    useLayoutEffect(() => {
        const text = typedIn(id) ?? early;
        if (text !== null)
            latest.current(text, document.activeElement?.id === id);
    }, []); // eslint-disable-line react-hooks/exhaustive-deps
}
/** Options may be plain words. */
export const asOptions = (options) => options.map((o) => (typeof o === "string" ? { value: o, label: o } : o));
/** Options sorted into their groups, both in the order they were given. */
export function grouped(options) {
    const out = [];
    for (const o of options) {
        const at = out.find((g) => g.group === o.group);
        if (at)
            at.options.push(o);
        else
            out.push({ group: o.group, options: [o] });
    }
    return out;
}
/** A dropdown drawn elsewhere in the page can't inherit density, so it copies its control's. */
export const densityOf = (el) => el?.closest("[data-density]")?.dataset.density;
