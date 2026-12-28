import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import "ui-baseline/css/avatar.css";
import { useEffect, useRef, useState } from "react";
import { fill } from "../lib/chart-theme.js";
import { cx } from "../lib/cx.js";
const small = new Set(["of", "the", "and", "for", "de", "van", "der", "&"]);
/** "Ministry of Health" → MH, "Hebe" → H. Skips the joining words. */
export function initials(name) {
    const words = name.split(/[\s-]+/).filter((w) => w && !small.has(w.toLowerCase()));
    const first = words[0]?.[0] ?? "", last = words.length > 1 ? words[words.length - 1][0] : "";
    return (first + last).toUpperCase();
}
/** Loaded with no width means broken, except that some browsers say so of an SVG with no size: decoding settles it. */
function broken(img, yes) {
    if (typeof img.decode === "function")
        img.decode().catch(yes);
    else
        yes();
}
/** A picture over initials: if the picture fails to load, the initials are what is left. (On a page with no islands use Avatar.astro, which watches for that itself.) */
export function Avatar({ name, src, shape = "round", size = "md", series, decorative, className }) {
    const [failed, setFailed] = useState(false);
    const img = useRef(null);
    // a picture from the server's markup can fail before React is listening
    useEffect(() => {
        const el = img.current;
        let same = true;
        if (el?.complete && !el.naturalWidth)
            broken(el, () => { if (same)
                setFailed(true); });
        else
            setFailed(false);
        return () => { same = false; };
    }, [src]);
    const whole = src && (shape === "emblem" || shape === "flag");
    const style = series === undefined ? undefined : { "--avatar-fill": fill(series), "--avatar-ink": "var(--color-on-fill)" };
    return (_jsxs("span", { className: cx("ub-avatar", className), "data-shape": shape, "data-size": size, style: style, role: decorative ? undefined : "img", "aria-label": decorative ? undefined : name, "aria-hidden": decorative || undefined, "data-initials": whole ? initials(name) : undefined, children: [!whole && _jsx("span", { children: initials(name) }), src && _jsx("img", { ref: img, src: src, alt: "", loading: "lazy", decoding: "async", "data-failed": failed ? "" : undefined, onError: () => setFailed(true), onLoad: () => setFailed(false) })] }));
}
export function AvatarGroup({ people, max = 5, size = "md", label, className }) {
    const rest = people.length - max;
    return (_jsxs("span", { className: cx("ub-avatar-group", className), role: "group", "aria-label": label, children: [people.slice(0, max).map((p, i) => _jsx(Avatar, { size: size, ...p }, i)), rest > 0 && _jsxs("span", { className: "ub-avatar-more", children: ["+", rest, " more"] })] }));
}
