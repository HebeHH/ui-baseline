import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import "ui-baseline/css/text.css";
import { cx } from "../lib/cx.js";
/** The tag each size gets when you don't say. Pass `as` to fit the page's outline. */
const headingTag = { hero: "h1", page: "h1", section: "h2", sub: "h3", card: "h3" };
export function Heading({ size = "section", as, className, ...rest }) {
    const Tag = as ?? headingTag[size];
    return _jsx(Tag, { className: cx("ub-heading", className), "data-size": size, ...rest });
}
/** The topic a story belongs to, above its title. Leave it out if it would repeat the title. */
export function Kicker({ href, className, children, ...rest }) {
    return _jsx("p", { className: cx("ub-kicker", className), ...rest, children: href ? _jsx("a", { href: href, children: children }) : children });
}
/** One or two sentences under a title. */
export const Dek = ({ className, ...rest }) => _jsx("p", { className: cx("ub-dek", className), ...rest });
/** The opening paragraph, a step larger than the text after it. */
export const Lede = ({ className, ...rest }) => _jsx("p", { className: cx("ub-lede", className), ...rest });
/** Date, author, length, with a dot between. Give `items`, or one element per child. */
export function Meta({ items, className, children, ...rest }) {
    return _jsxs("div", { className: cx("ub-meta", className), ...rest, children: [items?.map((it, i) => _jsx("span", { children: it }, i)), children] });
}
/** Kicker, title, deck and meta, in that order. Children (buttons, tags) go last. */
export function TitleBlock({ title, kicker, kickerHref, dek, meta, size = "page", as, className, children, ...rest }) {
    return (_jsxs("header", { className: cx("ub-title-block", className), "data-size": size, ...rest, children: [kicker && _jsx(Kicker, { href: kickerHref, children: kicker }), _jsx(Heading, { size: size, as: as, children: title }), dek && _jsx(Dek, { children: dek }), meta && _jsx(Meta, { items: meta }), children] }));
}
/** The ruled heading over a column or panel. */
export function SectionLabel({ as: Tag = "h2", weight = "heavy", note, href, linkText, className, children, ...rest }) {
    return (_jsxs("div", { className: cx("ub-section-label", className), "data-weight": weight === "light" ? "light" : undefined, ...rest, children: [_jsx(Tag, { children: children }), note && _jsx("span", { className: "ub-section-label-note", children: note }), href && _jsx("a", { className: "ub-section-label-link", href: href, children: linkText })] }));
}
/** Long reading text. Styles the plain HTML inside it (Markdown output, say) and leaves components alone. */
export function Prose({ size = "md", dropcap, className, ...rest }) {
    return _jsx("div", { className: cx("ub-prose", className), "data-size": size === "sm" ? "sm" : undefined, "data-dropcap": dropcap ? "" : undefined, ...rest });
}
export function List({ items, ordered, marker = "auto", className, children, ...rest }) {
    const Tag = ordered ? "ol" : "ul";
    return (_jsxs(Tag, { className: cx("ub-list", className), "data-marker": marker === "auto" ? undefined : marker, role: marker === "auto" ? undefined : "list", ...rest, children: [items?.map((it, i) => _jsx("li", { children: it }, i)), children] }));
}
/** Numbered themes: "Five things to know", or the latest stories in a rail. */
export function TopicList({ items, className, ...rest }) {
    return (_jsx("ol", { className: cx("ub-topic-list", className), role: "list", ...rest, children: items.map((t, i) => (_jsx("li", { children: _jsxs("div", { children: [t.href ? _jsx("a", { className: "ub-topic-title", href: t.href, children: t.title }) : _jsx("span", { className: "ub-topic-title", children: t.title }), t.meta && _jsx("span", { className: "ub-topic-meta", children: t.meta })] }) }, i))) }));
}
/** A run of items inside a sentence: "a, b and c". The commas are drawn in CSS. Spans, because a <ul> would end the paragraph it is in. */
export function InlineList({ items, className }) {
    return _jsx("span", { className: cx("ub-inline-list", className), role: "list", children: items.map((it, i) => _jsx("span", { role: "listitem", children: it }, i)) });
}
/** Label on the left, value on the right, a line each. */
export function Facts({ items, columns = 1, weight = "heavy", className, ...rest }) {
    return (_jsx("dl", { className: cx("ub-facts", className), "data-columns": columns === 2 ? 2 : undefined, "data-weight": weight === "light" ? "light" : undefined, ...rest, children: items.map((f, i) => _jsxs("div", { children: [_jsx("dt", { children: f.label }), _jsx("dd", { children: f.value }), f.note && _jsx("dd", { className: "ub-facts-note", children: f.note })] }, i)) }));
}
export function Separator({ weight = "hair", space = "md", orientation = "horizontal", decorative, className, ...rest }) {
    const vertical = orientation === "vertical";
    return _jsx("hr", { className: cx("ub-rule", className), "data-weight": weight === "hair" ? undefined : weight, "data-space": space === "md" ? undefined : space, "data-orientation": vertical ? "vertical" : undefined, "aria-orientation": vertical && !decorative ? "vertical" : undefined, "aria-hidden": decorative || undefined, ...rest });
}
/** A change of subject inside reading text: a short ink rule. */
export const SectionBreak = ({ className }) => _jsx("hr", { className: cx("ub-section-break", className) });
export function Kbd({ keys, className, children, ...rest }) {
    if (!keys)
        return _jsx("kbd", { className: cx("ub-kbd", className), ...rest, children: children });
    return _jsx("kbd", { className: cx("ub-keys", className), ...rest, children: keys.map((k) => _jsx("kbd", { className: "ub-kbd", children: k }, k)) });
}
