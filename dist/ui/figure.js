import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import "ui-baseline/css/figure.css";
import "ui-baseline/css/surface.css";
import { cx } from "../lib/cx.js";
/** A picture, print or stage with a caption and credit. Give `src`, or put anything inside. For charts, use the chart frame. */
export function Figure({ src, alt = "", width, height, caption, credit, framed, className, children, ...rest }) {
    return (_jsxs("figure", { className: cx("ub-figure", className), "data-framed": framed ? "" : undefined, ...rest, children: [_jsxs("div", { className: "ub-figure-media", children: [src && _jsx("img", { src: src, alt: alt, width: width, height: height, loading: "lazy", decoding: "async" }), children] }), (caption || credit) && _jsxs("figcaption", { children: [caption && _jsx("span", { className: "ub-figure-caption", children: caption }), credit && _jsx("span", { className: "ub-figure-credit", children: credit })] })] }));
}
/** One big number and the sentence that explains it. */
export function PullFigure({ value, className, children, ...rest }) {
    return _jsxs("div", { className: cx("ub-pull-figure ub-on-feature", className), ...rest, children: [_jsx("b", { className: "ub-pull-figure-value", children: value }), _jsx("p", { className: "ub-pull-figure-text", children: children })] });
}
/** Keeps its shape while the picture, map or frame inside it loads. */
export function AspectRatio({ ratio = "16 / 9", fit = "cover", className, style, ...rest }) {
    return _jsx("div", { className: cx("ub-ratio", className), "data-fit": fit === "contain" ? "contain" : undefined, style: { "--ratio": ratio, ...style }, ...rest });
}
