import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import "ui-baseline/css/accordion.css";
import { Accordion as Base } from "@base-ui/react/accordion";
import { cx } from "../lib/cx.js";
import { useValue } from "../state/index.js";
import { Icon } from "./icon.js";
import { slotFor } from "./tabs.js";
/** Sections that open in place, with the open ones as a value you can set or share. For plain reading, use Accordion.astro: no JavaScript, and it can be searched. */
export function Accordion({ items, multiple = false, level = 3, className, ...rest }) {
    const [open, set] = useValue(rest, []);
    const Heading = `h${level}`;
    return (_jsx(Base.Root, { className: cx("ub-accordion", className), value: open, onValueChange: (next) => set(next), multiple: multiple, children: items.map((it) => (_jsxs(Base.Item, { value: it.value, disabled: it.disabled, className: "ub-accordion-item", children: [_jsx(Base.Header, { className: "ub-accordion-header", render: _jsx(Heading, {}), children: _jsxs(Base.Trigger, { className: "ub-accordion-trigger", children: [_jsx("span", { className: "ub-accordion-title", children: it.title }), it.hint && _jsx("span", { className: "ub-disclosure-hint", children: it.hint }), _jsx(Icon, { name: "chevron-down" })] }) }), _jsx(Base.Panel, { className: "ub-accordion-panel", children: _jsx("div", { className: "ub-disclosure-body", children: it.content ?? slotFor(rest, "panel", it.value) }) })] }, it.value))) }));
}
export const AccordionRoot = Base.Root, AccordionItem = Base.Item, AccordionTrigger = Base.Trigger, AccordionPanel = Base.Panel;
