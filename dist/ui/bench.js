import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import "ui-baseline/css/bench.css";
import { useCallback, useEffect, useRef, useState } from "react";
import { cx } from "../lib/cx.js";
import { formatter } from "../lib/format.js";
import { Button, IconButton } from "./button.js";
import { Slider } from "./slider.js";
import { ToggleGroup } from "./toggle.js";
/**
 * One interactive thing on a page of its own: answer on top, figure, the bar that drives it, settings on the right.
 * It folds itself for tablets, phones and phones held sideways. DESIGN.md has the reasons.
 */
export function Bench({ answer, figure, pair, bar, rail, className }) {
    return (_jsxs("div", { className: cx("ub-bench", className), children: [_jsx("div", { className: "ub-bench-answer", children: answer }), _jsx("div", { className: "ub-bench-figure", "data-pair": pair ? "" : undefined, children: figure }), bar && _jsx("div", { className: "ub-bench-bar", children: bar }), rail && _jsx("div", { className: "ub-bench-rail", children: rail })] }));
}
/** A named part of the rail: "Your tea", "Words so far". Controls go straight in and are spaced for you. */
export function BenchGroup({ label, note, children }) {
    return _jsxs("section", { className: "ub-bench-group", children: [_jsxs("h2", { children: [label, note && _jsx("small", { children: note })] }), _jsx("div", { className: "ub-bench-fields", children: children })] });
}
/** What it comes to, said as a sentence that starts with the key figure. The same place and form before, during and after. */
export function Answer({ figure, children, detail, action, live = true }) {
    return (_jsxs("div", { className: "ub-answer", children: [_jsxs("div", { className: "ub-answer-words", role: "status", "aria-live": live ? "polite" : "off", children: [_jsxs("p", { className: "ub-answer-line", children: [_jsx("b", { className: "ub-answer-figure", children: figure }), " ", children] }), detail && _jsx("p", { className: "ub-answer-detail", children: detail })] }), action] }));
}
/** The bar under a figure that doesn't run in time: the main button first, then what goes with it. */
export const BenchBar = ({ children, className }) => _jsx("div", { className: cx("ub-playback", className), children: children });
/** Play, the value now, the track, then speed: the one way to run something through time. Pair it with usePlayback. */
export function Playback({ playing, onPlayingChange, label = "Play", icon = "play", at, onAtChange, min = 0, max, step = 1, track, format, scale, speeds, speed, onSpeedChange, steps, onRestart, children }) {
    const write = formatter(format), done = at >= max && !playing;
    const wide = Math.max(write(min).length, write(max).length, write((min + max) / 2 + step).length);
    const move = (by) => onAtChange(Math.min(max, Math.max(min, at + by)));
    return (_jsxs("div", { className: "ub-playback", role: "group", "aria-label": track, children: [_jsx(Button, { className: "ub-playback-go", variant: "primary", icon: playing ? "pause" : icon, onClick: () => { if (done)
                    onAtChange(min); onPlayingChange(!playing); }, children: playing ? "Pause" : done ? `${label} again` : label }), steps && _jsxs("span", { className: "ub-playback-steps ub-playback-end", children: [_jsx(IconButton, { icon: "chevron-left", label: "One step back", variant: "default", disabled: at <= min, onClick: () => move(-step) }), _jsx(IconButton, { icon: "chevron-right", label: "One step on", variant: "default", disabled: at >= max, onClick: () => move(step) })] }), _jsx("output", { className: "ub-playback-now", style: { "--now-width": `${wide}ch` }, children: write(at) }), _jsx("div", { className: "ub-playback-track", children: _jsx(Slider, { label: track, labelHidden: true, output: false, min: min, max: max, step: step, value: Math.min(max, Math.max(min, at)), onValueChange: (v) => { onPlayingChange(false); onAtChange(v); }, format: format, scale: scale }) }), (speeds || onRestart || children) && _jsxs("span", { className: "ub-playback-end", children: [speeds && _jsx(ToggleGroup, { label: "Speed", labelHidden: true, size: "sm", options: speeds, value: speed ?? speeds[0], onValueChange: onSpeedChange }), onRestart && _jsx(IconButton, { icon: "undo", label: "Back to the start", onClick: onRestart }), children] })] }));
}
/** Runs a value from `from` to `to`. With reduced motion, play goes straight to the end. It stops when the tab is hidden. */
export function usePlayback({ from = 0, to, seconds, rate = 1, start = from }) {
    const [at, show] = useState(start), [playing, setPlaying] = useState(false);
    const now = useRef(start);
    const setAt = useCallback((next) => { now.current = next; show(next); }, []);
    useEffect(() => {
        if (!playing)
            return;
        if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
            setAt(to);
            setPlaying(false);
            return;
        }
        let frame = 0, last = performance.now();
        const tick = (t) => {
            const next = Math.min(to, now.current + ((to - from) / (seconds * 1000)) * rate * Math.min(100, t - last));
            last = t;
            setAt(next);
            if (next >= to)
                setPlaying(false);
            else
                frame = requestAnimationFrame(tick);
        };
        const hide = () => { if (document.hidden)
            setPlaying(false); };
        frame = requestAnimationFrame(tick);
        document.addEventListener("visibilitychange", hide);
        return () => { cancelAnimationFrame(frame); document.removeEventListener("visibilitychange", hide); };
    }, [playing, from, to, seconds, rate, setAt]);
    const restart = useCallback(() => { setPlaying(false); setAt(from); }, [from, setAt]);
    return { at, setAt, playing, setPlaying, restart };
}
