import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import "ui-baseline/css/datatip.css";
import "ui-baseline/css/card.css";
import { useLayoutEffect, useRef } from "react";
import { cx } from "../lib/cx.js";
import { placeTip } from "./geometry.js";
const swatch = (color) => ({ "--swatch": color });
/**
 * The hover card for a mark. Put it inside the chart's positioned box: it sits
 * below right of the point and flips to stay in that box. It is a picture of what the
 * keyboard's announcement already says, so it is hidden from screen readers.
 */
export function Datatip({ content, x, y, beside, className }) {
    const ref = useRef(null);
    useLayoutEffect(() => {
        const el = ref.current, box = el?.offsetParent;
        if (!el || !box || !content)
            return;
        const [left, top] = placeTip(x, y, el.offsetWidth, el.offsetHeight, box.clientWidth, box.clientHeight, { beside });
        el.style.translate = `${left}px ${top}px`;
    });
    return (_jsxs("div", { ref: ref, className: cx("ub-datatip", className), "data-show": content ? "" : undefined, hidden: !content, "aria-hidden": "true", children: [content?.kicker && _jsxs("span", { className: "ub-datatip-kicker", children: [content.swatch && _jsx("span", { className: "ub-swatch", style: swatch(content.swatch) }), content.kicker] }), content?.title && _jsxs("strong", { className: "ub-datatip-title", children: [!content.kicker && content.swatch && _jsx("span", { className: "ub-swatch", style: swatch(content.swatch) }), content.title] }), content?.figure && _jsx("span", { className: "ub-datatip-figure", children: content.figure }), !!content?.facts?.length && (_jsx("dl", { className: "ub-datatip-facts", children: content.facts.map((f, i) => (_jsxs("div", { "data-strong": f.strong ? "" : undefined, children: [_jsxs("dt", { children: [f.color && _jsx("span", { className: "ub-swatch", "data-shape": "line", style: swatch(f.color) }), f.label] }), _jsx("dd", { children: f.value })] }, i))) })), content?.hint && _jsx("span", { className: "ub-datatip-hint", children: content.hint })] }));
}
/** The card's words as one sentence, for the live region. */
export const tipText = (c) => [c.kicker, c.title, c.figure, ...(c.facts ?? []).map((f) => `${f.label} ${f.value}`), c.hint].filter(Boolean).join(". ");
