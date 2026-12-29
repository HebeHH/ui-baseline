import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import "ui-baseline/css/form.css";
import "ui-baseline/css/combobox.css";
import "ui-baseline/css/calendar.css";
import { useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { Popover } from "@base-ui/react/popover";
import { useValue } from "../state/index.js";
import { Button, IconButton } from "./button.js";
import { densityOf, useControl, useFormValue } from "./field.js";
import { Icon } from "./icon.js";
import { Input } from "./input.js";
/* Dates are "2026-04-01" strings throughout: they sort, compare, go in a URL and mean the same day in every time zone. */
/** The browser's own date box: best when people know the date and will type it. */
export const DateInput = (props) => _jsx(Input, { ...props, type: "date" });
/** The browser's own time box. The value is "14:30". */
export const TimeInput = (props) => _jsx(Input, { ...props, type: "time" });
const DAY = 864e5;
const time = (iso) => Date.parse(`${iso}T00:00:00Z`);
const iso = (t) => new Date(t).toISOString().slice(0, 10);
const isDay = (s) => !!s && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(time(s));
export const addDays = (day, n) => iso(time(day) + n * DAY);
/** The same day n months on, or that month's last day when it is shorter. */
export function addMonths(day, n) {
    const [y, m, d] = day.split("-").map(Number);
    const last = new Date(Date.UTC(y, m - 1 + n + 1, 0)).getUTCDate();
    return iso(Date.UTC(y, m - 1 + n, Math.min(d, last)));
}
const monthOf = (day) => `${day.slice(0, 8)}01`;
const text = (day, locale, options) => new Intl.DateTimeFormat(locale, { ...options, timeZone: "UTC" }).format(time(day));
const short = (day, locale) => text(day, locale, { day: "numeric", month: "short", year: "numeric" });
// the visitor's own today; unknown while the page is being built, so the server and the browser draw the same thing
const localToday = () => { const d = new Date(); return iso(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); };
const useToday = () => useSyncExternalStore(() => () => { }, localToday, () => "");
const PHONE = "(max-width: 640px)"; // check-tokens: ok the documented narrow breakpoint
const useOnPhone = () => useSyncExternalStore((cb) => { const m = window.matchMedia?.(PHONE); m?.addEventListener("change", cb); return () => m?.removeEventListener("change", cb); }, () => !!window.matchMedia?.(PHONE).matches, () => false);
function MonthGrid({ label, range, from, to, onPick, onDone, inline, min, max, weekStart = 1, locale = "en-NZ", months: asked = 1, presets }) {
    const months = useOnPhone() ? 1 : asked;
    const today = useToday();
    const root = useRef(null);
    const [month, setMonth] = useState(null);
    const [cursor, setCursor] = useState(null);
    // the first end of a range, until the second is picked; nothing is reported half done
    const [start, setStart] = useState(null);
    const [over, setOver] = useState(null);
    const refocus = useRef(false), had = useRef(months);
    const clamp = (d) => (min && d < min ? min : max && d > max ? max : d);
    const home = isDay(from) ? from : clamp(today || min || "2026-01-01");
    const view = month ?? monthOf(home);
    const last = addMonths(view, months - 1);
    const shows = (d) => monthOf(d) >= view && monthOf(d) <= last;
    const focusDay = cursor && shows(cursor) ? cursor : shows(home) ? home : view;
    const ends = start ? [start, over ?? start].sort() : [from, to];
    useLayoutEffect(() => {
        // the screen folded or unfolded, so there is one month or two: stay with the day being looked at, and with the focus on it
        if (had.current !== months) {
            had.current = months;
            if (!inline && (!document.activeElement || document.activeElement === document.body))
                refocus.current = true;
            if (cursor && !shows(cursor)) {
                setMonth(monthOf(cursor));
                return;
            }
        }
        if (!refocus.current)
            return;
        refocus.current = false;
        root.current?.querySelector(`[data-day="${focusDay}"]`)?.focus();
    });
    const show = (m) => setMonth(monthOf(min && m < monthOf(min) ? min : max && m > monthOf(max) ? max : m));
    const moveTo = (d) => {
        const next = clamp(d);
        setCursor(next);
        setOver(next);
        refocus.current = true;
        if (monthOf(next) < view)
            setMonth(monthOf(next));
        else if (monthOf(next) > last)
            setMonth(addMonths(monthOf(next), 1 - months));
    };
    const pick = (d) => {
        setCursor(d);
        if (!range) {
            onPick(d, d);
            onDone?.();
            return;
        }
        if (!start) {
            setStart(d);
            setOver(d);
            return;
        }
        const [a, b] = [start, d].sort();
        setStart(null);
        setOver(null);
        onPick(a, b);
        onDone?.();
    };
    const onKeyDown = (e) => {
        const d = e.target.dataset.day;
        if (!d)
            return;
        const column = (new Date(time(d)).getUTCDay() - weekStart + 7) % 7;
        const to = { ArrowLeft: () => addDays(d, -1), ArrowRight: () => addDays(d, 1), ArrowUp: () => addDays(d, -7), ArrowDown: () => addDays(d, 7), Home: () => addDays(d, -column), End: () => addDays(d, 6 - column), PageUp: () => addMonths(d, e.shiftKey ? -12 : -1), PageDown: () => addMonths(d, e.shiftKey ? 12 : 1) }[e.key];
        if (to) {
            e.preventDefault();
            moveTo(to());
        }
        else if (e.key === "Escape" && start) {
            e.preventDefault();
            e.stopPropagation();
            setStart(null);
            setOver(null);
        }
    };
    const year = Number(view.slice(0, 4));
    const firstYear = Math.min(year, min ? Number(min.slice(0, 4)) : year - 15), lastYear = Math.max(year, max ? Number(max.slice(0, 4)) : year + 10);
    const goTo = (y, m) => show(iso(Date.UTC(y, m, 1)));
    const count = isDay(ends[0]) && isDay(ends[1]) ? Math.round((time(ends[1]) - time(ends[0])) / DAY) + 1 : 0;
    const titleOf = (first) => text(first, locale, { month: "long", year: "numeric" });
    const forward = _jsx(IconButton, { size: "sm", icon: "chevron-right", label: "Next month", disabled: !!max && last >= monthOf(max), onClick: () => show(addMonths(view, 1)) });
    const grid = (first) => {
        const lead = (new Date(time(first)).getUTCDay() - weekStart + 7) % 7;
        const days = new Date(time(addMonths(first, 1)) - DAY).getUTCDate();
        return (_jsxs("table", { className: "ub-cal-month", role: "grid", "aria-label": titleOf(first), children: [_jsx("thead", { children: _jsx("tr", { children: Array.from({ length: 7 }, (_, i) => { const d = addDays(first, i - lead); return _jsx("th", { scope: "col", abbr: text(d, locale, { weekday: "long" }), children: text(d, locale, { weekday: "short" }).slice(0, 2) }, i); }) }) }), _jsx("tbody", { children: Array.from({ length: 6 }, (_, w) => (_jsx("tr", { children: Array.from({ length: 7 }, (_, i) => {
                            const n = w * 7 + i - lead;
                            if (n < 0 || n >= days)
                                return _jsx("td", {}, i);
                            const d = addDays(first, n), edge = isDay(ends[0]) && (d === ends[0] || d === ends[1]);
                            return (_jsx("td", { role: "gridcell", "aria-selected": edge, "data-within": range && isDay(ends[0]) && d >= ends[0] && d <= ends[1] && ends[0] !== ends[1] ? "" : undefined, children: _jsx("button", { type: "button", className: "ub-cal-day", "data-day": d, "data-today": d === today ? "" : undefined, "aria-current": d === today ? "date" : undefined, tabIndex: d === focusDay ? 0 : -1, disabled: !!((min && d < min) || (max && d > max)), "aria-label": text(d, locale, { weekday: "long", day: "numeric", month: "long", year: "numeric" }), onClick: () => pick(d), onMouseEnter: () => { if (start)
                                        setOver(d); }, children: n + 1 }) }, i));
                        }) }, w))) })] }, first));
    };
    return (_jsxs("div", { ref: root, className: "ub-cal", "data-inline": inline ? "" : undefined, role: "group", "aria-label": label, onKeyDown: onKeyDown, children: [presets && presets.length > 0 && (_jsx("div", { className: "ub-cal-presets", children: presets.map((p) => (_jsx(Button, { size: "sm", "aria-pressed": !start && p.from === from && p.to === to, onClick: () => { setStart(null); setMonth(monthOf(p.from)); onPick(p.from, p.to); }, children: p.label }, p.label))) })), _jsxs("div", { className: "ub-cal-head", children: [_jsxs("div", { className: "ub-cal-bar", children: [_jsx(IconButton, { size: "sm", icon: "chevron-left", label: "Previous month", disabled: !!min && view <= monthOf(min), onClick: () => show(addMonths(view, -1)) }), _jsxs("div", { children: [_jsxs("span", { className: "ub-select", children: [_jsx("select", { "aria-label": "Month", value: Number(view.slice(5, 7)) - 1, onChange: (e) => goTo(year, Number(e.target.value)), children: Array.from({ length: 12 }, (_, m) => _jsx("option", { value: m, children: text(iso(Date.UTC(2026, m, 1)), locale, { month: "long" }) }, m)) }), _jsx(Icon, { name: "chevron-down" })] }), _jsxs("span", { className: "ub-select", children: [_jsx("select", { "aria-label": "Year", value: year, onChange: (e) => goTo(Number(e.target.value), Number(view.slice(5, 7)) - 1), children: Array.from({ length: lastYear - firstYear + 1 }, (_, i) => _jsx("option", { value: firstYear + i, children: firstYear + i }, i)) }), _jsx(Icon, { name: "chevron-down" })] })] }), months === 1 && forward] }), months > 1 && _jsxs("div", { className: "ub-cal-bar", children: [_jsx("strong", { "aria-hidden": "true", children: titleOf(last) }), forward] })] }), _jsx("div", { className: "ub-cal-months", children: Array.from({ length: months }, (_, i) => grid(addMonths(view, i))) }), (range || isDay(from)) && (_jsxs("div", { className: "ub-cal-foot", children: [_jsx("span", { "aria-live": "polite", children: start ? "Now pick the other end" : count && range ? `${count} ${count === 1 ? "day" : "days"}` : range ? "Pick the first day" : short(from, locale) }), isDay(from) && !start && _jsx(Button, { size: "sm", variant: "ghost", onClick: () => { setMonth(view); onPick("", ""); }, children: "Clear" })] }))] }));
}
const EMPTY = [];
/** A month in the page, for picking one day. */
export function Calendar(props) {
    const [value, set] = useValue(props, "");
    return _jsx(MonthGrid, { ...props, inline: true, range: false, from: value, to: value, onPick: (d) => set(d) });
}
function Picker({ shown, picker, ...grid }) {
    const c = useControl(picker);
    const own = useId();
    const [open, setOpen] = useState(false);
    const [density, setDensity] = useState();
    const trigger = useRef(null);
    return c.frame(_jsxs(Popover.Root, { open: open, onOpenChange: (next) => { setDensity(densityOf(trigger.current)); setOpen(next); }, children: [_jsxs(Popover.Trigger, { ref: trigger, ...c.root("ub-date"), id: c.id, ...c.aria, "aria-label": `${picker.label}: ${shown || "none chosen"}`, disabled: picker.disabled, "data-empty": shown ? undefined : "", children: [_jsx("span", { children: shown || (picker.placeholder ?? "Any date") }), _jsx(Icon, { name: "calendar" })] }), picker.name && (grid.range ? [grid.from, grid.to] : [grid.from]).map((v, i) => _jsx("input", { type: "hidden", name: picker.name, value: v }, `${own}${i}`)), _jsx(Popover.Portal, { children: _jsx(Popover.Positioner, { className: "ub-drop-layer", "data-density": density, align: "start", sideOffset: 4, collisionPadding: 8, children: _jsx(Popover.Popup, { className: "ub-drop ub-cal-drop", "aria-label": picker.label, initialFocus: () => document.querySelector('.ub-cal-drop [data-day][tabindex="0"]'), children: _jsx(MonthGrid, { ...grid, label: picker.label, min: picker.min, max: picker.max, weekStart: picker.weekStart, locale: picker.locale, presets: picker.presets, onDone: () => setOpen(false) }) }) }) })] }));
}
/** One day, from a calendar: for "around then", where seeing the week helps. The value is "2026-04-01", or "". */
export function DatePicker(props) {
    const { id } = useControl(props);
    const [value, set] = useFormValue(id, props, "");
    return _jsx(Picker, { picker: { ...props, id }, range: false, from: value, to: value, onPick: (d) => set(d), months: props.months ?? 1, shown: isDay(value) ? short(value, props.locale ?? "en-NZ") : "" });
}
/** A first and last day. The value is ["2026-04-01", "2027-03-31"], or []; it changes only once both ends are picked. */
export function DateRangePicker(props) {
    const { id } = useControl(props);
    const [value, set] = useFormValue(id, props, EMPTY);
    const [from = "", to = ""] = value, locale = props.locale ?? "en-NZ";
    return _jsx(Picker, { picker: { ...props, id }, range: true, from: from, to: to, onPick: (a, b) => set(a ? [a, b] : EMPTY), months: props.months ?? 2, shown: isDay(from) && isDay(to) ? `${short(from, locale)} – ${short(to, locale)}` : "" });
}
