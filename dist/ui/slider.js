import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import "ui-baseline/css/form.css";
import { useId, useLayoutEffect, useRef } from "react";
import { Slider as Base } from "@base-ui/react/slider";
import { formatter } from "../lib/format.js";
import { asOptions, Fieldset, useControl, useFormValue } from "./field.js";
/** Drops the words under the track that would run into each other. Both ends always stay. */
function useRoomyScale(key) {
    const row = useRef(null);
    useLayoutEffect(() => {
        const el = row.current;
        if (!el)
            return;
        const thin = () => {
            const words = [...el.children], at = words.map((w) => w.getBoundingClientRect());
            const last = at.length - 1, gap = parseFloat(getComputedStyle(el).fontSize) / 2 || 0;
            let clear = -Infinity;
            words.forEach((w, i) => {
                const fits = i === 0 || i === last || (at[i].left >= clear + gap && at[i].right + gap <= at[last].left);
                w.toggleAttribute("data-crowded", !fits);
                if (fits)
                    clear = at[i].right;
            });
        };
        thin();
        void document.fonts?.ready.then(thin);
        if (typeof ResizeObserver === "undefined")
            return;
        const watch = new ResizeObserver(thin);
        watch.observe(el);
        return () => watch.disconnect();
    }, [key]);
    return row;
}
/** A number where roughly right is good enough, or, with `range`, a from and a to. */
export function Slider(props) {
    const { min = 0, max = 100, step = 1, format, scale, output = true, disabled, name, label, labelHidden, inline } = props;
    // it draws its own label, on one row with the readout, so the track keeps the full width
    const c = useControl({ ...props, labelHidden: true });
    const [value, set] = useFormValue(c.id, props, props.range ? [min, max] : min);
    const write = formatter(format);
    const ends = Array.isArray(value) ? value : [value];
    const marks = scale === true ? [min, max] : scale || [];
    const row = useRoomyScale(marks.map(write).join());
    const at = (v) => `${((v - min) / (max - min)) * 100}%`;
    const oneLine = inline || labelHidden;
    // on one line it keeps room for the longest it can read, so the track doesn't change length while you drag
    const widest = Math.max(write(min).length, write(max).length) + (props.range ? 0 : 1);
    const readout = output && _jsx("output", { className: "ub-slider-value", children: ends.map(write).join(" – ") });
    const focus = (e) => e.currentTarget.closest(".ub-slider")?.querySelector('input[type="range"]')?.focus({ focusVisible: true });
    const words = _jsx(Base.Label, { className: "ub-slider-label", onClick: focus, children: label });
    return c.frame(_jsxs(Base.Root, { id: c.id, ...c.root("ub-slider"), "data-inline": oneLine ? "" : undefined, "data-range": props.range ? "" : undefined, value: value, onValueChange: (v) => set(Array.isArray(v) ? [...v] : v), min: min, max: max, step: step, largeStep: step * 10, disabled: disabled, name: name, style: { "--slider-value-width": `${props.range ? widest * 2 + 3 : widest}ch` }, children: [oneLine ? _jsxs(_Fragment, { children: [inline && words, readout] }) : _jsxs("div", { className: "ub-slider-head", children: [words, readout] }), _jsx(Base.Control, { className: "ub-slider-control", children: _jsxs(Base.Track, { className: "ub-slider-track", children: [_jsx(Base.Indicator, { className: "ub-slider-fill" }), ends.map((_, i) => (_jsx(Base.Thumb, { index: i, className: "ub-slider-thumb", "aria-describedby": c.describedBy, getAriaLabel: () => (props.range ? `${label}, ${i ? "to" : "from"}` : label), getAriaValueText: (_f, v) => write(v) }, i)))] }) }), marks.length > 0 && (_jsx("div", { ref: row, className: "ub-slider-scale", "aria-hidden": "true", children: marks.map((m) => _jsx("span", { "data-edge": m === min ? "start" : m === max ? "end" : undefined, style: { "--at": at(m) }, children: write(m) }, m)) }))] }), true);
}
/** A place on an ordered scale: much worse to much better, or a row of faces. Starts with nothing chosen. */
export function StepSlider(props) {
    const { label, labelHidden, hint, error, size, disabled, name, className, labels = "all" } = props;
    const options = asOptions(props.options);
    const own = useId(), id = props.id ?? own;
    const [value, set] = useFormValue(id, props, "");
    const hidden = (i) => labels === "ends" && i > 0 && i < options.length - 1;
    return (_jsx(Fieldset, { id: id, label: label, labelHidden: labelHidden, hint: hint, error: error, size: size === "md" ? undefined : size, disabled: disabled, className: className, children: _jsx("div", { className: "ub-step-slider", "data-labels": labels, "data-glyphs": options.some((o) => o.glyph) ? "" : undefined, style: { "--stops": options.length }, children: options.map((o, i) => (_jsxs("label", { title: hidden(i) ? o.label : undefined, children: [_jsx("input", { type: "radio", name: name ?? own, value: o.value, disabled: o.disabled, checked: value === o.value, onChange: () => set(o.value) }), _jsx("span", { className: "ub-stop", "aria-hidden": "true", children: o.glyph }), _jsx("span", { className: hidden(i) ? "ub-sr-only" : "ub-stop-label", children: o.label })] }, o.value))) }) }));
}
