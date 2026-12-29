import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import "ui-baseline/css/datatip.css";
import "ui-baseline/css/card.css";
import { useEffect, useLayoutEffect, useRef } from "react";
import { cx } from "../lib/cx.js";
import { placeTip } from "./geometry.js";
const swatch = (color) => ({ "--swatch": color });
/** The part of the window that isn't cut off by a scrolling or clipping box around `box`, in the box's own px. */
function roomFor(box) {
    const at = box.getBoundingClientRect(), seen = { x0: 0, y0: 0, x1: window.innerWidth, y1: window.innerHeight };
    for (let el = box.parentElement; el && el !== document.body; el = el.parentElement) {
        if (getComputedStyle(el).overflow === "visible")
            continue;
        const r = el.getBoundingClientRect();
        seen.x0 = Math.max(seen.x0, r.left);
        seen.y0 = Math.max(seen.y0, r.top);
        seen.x1 = Math.min(seen.x1, r.right);
        seen.y1 = Math.min(seen.y1, r.bottom);
    }
    return { x0: seen.x0 - at.left, y0: seen.y0 - at.top, x1: seen.x1 - at.left, y1: seen.y1 - at.top };
}
/**
 * A card opened by a tap has no "leave" to close it: the next tap outside `ref` does. It listens for the finger
 * coming up, which a swipe that scrolls the page never reports, so the card stays while the reader scrolls to see it.
 */
export function useTapAway(ref, open, close) {
    const latest = useRef(close);
    latest.current = close;
    useEffect(() => {
        if (!open)
            return;
        const up = (e) => { if (!ref.current?.contains(e.target))
            latest.current(); };
        document.addEventListener("pointerup", up);
        return () => document.removeEventListener("pointerup", up);
    }, [ref, open]);
}
/**
 * The hover card for a mark. Put it inside the chart's positioned box: it sits
 * below right of the point and flips to stay in that box; under a finger it goes above. It is a picture of what the
 * keyboard's announcement already says, so it is hidden from screen readers.
 */
export function Datatip({ content, x, y, beside, touch, className }) {
    const ref = useRef(null);
    useLayoutEffect(() => {
        const el = ref.current, box = el?.offsetParent;
        if (!el || !box || !content)
            return;
        const [left, top] = placeTip(x, y, el.offsetWidth, el.offsetHeight, box.clientWidth, box.clientHeight, { beside, touch, room: roomFor(box) });
        el.style.translate = `${left}px ${top}px`;
    });
    return (_jsxs("div", { ref: ref, className: cx("ub-datatip", className), "data-show": content ? "" : undefined, hidden: !content, "aria-hidden": "true", children: [content?.kicker && _jsxs("span", { className: "ub-datatip-kicker", children: [content.swatch && _jsx("span", { className: "ub-swatch", style: swatch(content.swatch) }), content.kicker] }), content?.title && _jsxs("strong", { className: "ub-datatip-title", children: [!content.kicker && content.swatch && _jsx("span", { className: "ub-swatch", style: swatch(content.swatch) }), content.title] }), content?.figure && _jsx("span", { className: "ub-datatip-figure", children: content.figure }), !!content?.facts?.length && (_jsx("dl", { className: "ub-datatip-facts", children: content.facts.map((f, i) => (_jsxs("div", { "data-strong": f.strong ? "" : undefined, children: [_jsxs("dt", { children: [f.color && _jsx("span", { className: "ub-swatch", "data-shape": "line", style: swatch(f.color) }), f.label] }), _jsx("dd", { children: f.value })] }, i))) })), content?.hint && _jsx("span", { className: "ub-datatip-hint", children: content.hint })] }));
}
/** The card's words as one sentence, for the live region. */
export const tipText = (c) => [c.kicker, c.title, c.figure, ...(c.facts ?? []).map((f) => `${f.label} ${f.value}`), c.hint].filter(Boolean).join(". ");
