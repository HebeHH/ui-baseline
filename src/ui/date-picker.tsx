import "ui-baseline/css/form.css";
import "ui-baseline/css/combobox.css";
import "ui-baseline/css/calendar.css";
import { useId, useLayoutEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent } from "react";
import { Popover } from "@base-ui/react/popover";
import { useValue, type ValueProps } from "../state/index.js";
import { Button, IconButton } from "./button.js";
import { densityOf, useControl, useFormValue, type ControlProps } from "./field.js";
import { Icon } from "./icon.js";
import { Input, type InputProps } from "./input.js";

/* Dates are "2026-04-01" strings throughout: they sort, compare, go in a URL and mean the same day in every time zone. */

/** The browser's own date box: best when people know the date and will type it. */
export const DateInput = (props: Omit<InputProps, "type" | "numeric">) => <Input {...props} type="date" />;
/** The browser's own time box. The value is "14:30". */
export const TimeInput = (props: Omit<InputProps, "type" | "numeric">) => <Input {...props} type="time" />;

const DAY = 864e5;
const time = (iso: string) => Date.parse(`${iso}T00:00:00Z`);
const iso = (t: number) => new Date(t).toISOString().slice(0, 10);
const isDay = (s: string | undefined): s is string => !!s && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(time(s));
export const addDays = (day: string, n: number) => iso(time(day) + n * DAY);
/** The same day n months on, or that month's last day when it is shorter. */
export function addMonths(day: string, n: number) {
  const [y, m, d] = day.split("-").map(Number) as [number, number, number];
  const last = new Date(Date.UTC(y, m - 1 + n + 1, 0)).getUTCDate();
  return iso(Date.UTC(y, m - 1 + n, Math.min(d, last)));
}
const monthOf = (day: string) => `${day.slice(0, 8)}01`;
const text = (day: string, locale: string, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale, { ...options, timeZone: "UTC" }).format(time(day));
const short = (day: string, locale: string) => text(day, locale, { day: "numeric", month: "short", year: "numeric" });

// the visitor's own today; unknown while the page is being built, so the server and the browser draw the same thing
const localToday = () => { const d = new Date(); return iso(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); };
const useToday = () => useSyncExternalStore(() => () => {}, localToday, () => "");

const PHONE = "(max-width: 640px)"; // check-tokens: ok the documented narrow breakpoint
const useOnPhone = () => useSyncExternalStore(
  (cb) => { const m = window.matchMedia?.(PHONE); m?.addEventListener("change", cb); return () => m?.removeEventListener("change", cb); },
  () => !!window.matchMedia?.(PHONE).matches,
  () => false,
);

export interface DatePreset { label: string; from: string; to: string }
interface CalendarOptions {
  min?: string;
  max?: string;
  /** 0 Sunday, 1 Monday (default), 6 Saturday. */
  weekStart?: number;
  locale?: string;
  /** Months side by side; a phone always gets one. */
  months?: 1 | 2;
  /** Ranges people ask for by name: a financial year, a quarter. */
  presets?: DatePreset[];
}
interface GridProps extends CalendarOptions {
  label: string;
  range: boolean;
  from: string;
  to: string;
  onPick: (from: string, to: string) => void;
  inline?: boolean;
  onDone?: () => void;
}

function MonthGrid({ label, range, from, to, onPick, onDone, inline, min, max, weekStart = 1, locale = "en-NZ", months: asked = 1, presets }: GridProps) {
  const months = useOnPhone() ? 1 : asked;
  const today = useToday();
  const root = useRef<HTMLDivElement>(null);
  const [month, setMonth] = useState<string | null>(null);
  const [cursor, setCursor] = useState<string | null>(null);
  // the first end of a range, until the second is picked; nothing is reported half done
  const [start, setStart] = useState<string | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const refocus = useRef(false), had = useRef(months);

  const clamp = (d: string) => (min && d < min ? min : max && d > max ? max : d);
  const home = isDay(from) ? from : clamp(today || min || "2026-01-01");
  const view = month ?? monthOf(home);
  const last = addMonths(view, months - 1);
  const shows = (d: string) => monthOf(d) >= view && monthOf(d) <= last;
  const focusDay = cursor && shows(cursor) ? cursor : shows(home) ? home : view;
  const ends = start ? [start, over ?? start].sort() as [string, string] : [from, to] as [string, string];

  useLayoutEffect(() => {
    // the screen folded or unfolded, so there is one month or two: stay with the day being looked at, and with the focus on it
    if (had.current !== months) {
      had.current = months;
      if (!inline && (!document.activeElement || document.activeElement === document.body)) refocus.current = true;
      if (cursor && !shows(cursor)) { setMonth(monthOf(cursor)); return; }
    }
    if (!refocus.current) return;
    refocus.current = false;
    root.current?.querySelector<HTMLElement>(`[data-day="${focusDay}"]`)?.focus();
  });
  const show = (m: string) => setMonth(monthOf(min && m < monthOf(min) ? min : max && m > monthOf(max) ? max : m));
  const moveTo = (d: string) => {
    const next = clamp(d);
    setCursor(next); setOver(next); refocus.current = true;
    if (monthOf(next) < view) setMonth(monthOf(next));
    else if (monthOf(next) > last) setMonth(addMonths(monthOf(next), 1 - months));
  };
  const pick = (d: string) => {
    setCursor(d);
    if (!range) { onPick(d, d); onDone?.(); return; }
    if (!start) { setStart(d); setOver(d); return; }
    const [a, b] = [start, d].sort() as [string, string];
    setStart(null); setOver(null); onPick(a, b); onDone?.();
  };
  const onKeyDown = (e: KeyboardEvent) => {
    const d = (e.target as HTMLElement).dataset.day;
    if (!d) return;
    const column = (new Date(time(d)).getUTCDay() - weekStart + 7) % 7;
    const to = { ArrowLeft: () => addDays(d, -1), ArrowRight: () => addDays(d, 1), ArrowUp: () => addDays(d, -7), ArrowDown: () => addDays(d, 7), Home: () => addDays(d, -column), End: () => addDays(d, 6 - column), PageUp: () => addMonths(d, e.shiftKey ? -12 : -1), PageDown: () => addMonths(d, e.shiftKey ? 12 : 1) }[e.key];
    if (to) { e.preventDefault(); moveTo(to()); }
    else if (e.key === "Escape" && start) { e.preventDefault(); e.stopPropagation(); setStart(null); setOver(null); }
  };

  const year = Number(view.slice(0, 4));
  const firstYear = Math.min(year, min ? Number(min.slice(0, 4)) : year - 15), lastYear = Math.max(year, max ? Number(max.slice(0, 4)) : year + 10);
  const goTo = (y: number, m: number) => show(iso(Date.UTC(y, m, 1)));
  const count = isDay(ends[0]) && isDay(ends[1]) ? Math.round((time(ends[1]) - time(ends[0])) / DAY) + 1 : 0;

  const titleOf = (first: string) => text(first, locale, { month: "long", year: "numeric" });
  const forward = <IconButton size="sm" icon="chevron-right" label="Next month" disabled={!!max && last >= monthOf(max)} onClick={() => show(addMonths(view, 1))} />;
  const grid = (first: string) => {
    const lead = (new Date(time(first)).getUTCDay() - weekStart + 7) % 7;
    const days = new Date(time(addMonths(first, 1)) - DAY).getUTCDate();
    return (
      <table key={first} className="ub-cal-month" role="grid" aria-label={titleOf(first)}>
        <thead><tr>{Array.from({ length: 7 }, (_, i) => { const d = addDays(first, i - lead); return <th key={i} scope="col" abbr={text(d, locale, { weekday: "long" })}>{text(d, locale, { weekday: "short" }).slice(0, 2)}</th>; })}</tr></thead>
        {/* always six weeks, so the box keeps its height from month to month */}
        <tbody>{Array.from({ length: 6 }, (_, w) => (
          <tr key={w}>{Array.from({ length: 7 }, (_, i) => {
            const n = w * 7 + i - lead;
            if (n < 0 || n >= days) return <td key={i} />;
            const d = addDays(first, n), edge = isDay(ends[0]) && (d === ends[0] || d === ends[1]);
            return (
              <td key={i} role="gridcell" aria-selected={edge} data-within={range && isDay(ends[0]) && d >= ends[0] && d <= ends[1] && ends[0] !== ends[1] ? "" : undefined}>
                <button type="button" className="ub-cal-day" data-day={d} data-today={d === today ? "" : undefined} aria-current={d === today ? "date" : undefined} tabIndex={d === focusDay ? 0 : -1} disabled={!!((min && d < min) || (max && d > max))}
                  aria-label={text(d, locale, { weekday: "long", day: "numeric", month: "long", year: "numeric" })} onClick={() => pick(d)} onMouseEnter={() => { if (start) setOver(d); }}>{n + 1}</button>
              </td>
            );
          })}</tr>
        ))}</tbody>
      </table>
    );
  };

  return (
    <div ref={root} className="ub-cal" data-inline={inline ? "" : undefined} role="group" aria-label={label} onKeyDown={onKeyDown}>
      {presets && presets.length > 0 && (
        <div className="ub-cal-presets">{presets.map((p) => (
          <Button key={p.label} size="sm" aria-pressed={!start && p.from === from && p.to === to} onClick={() => { setStart(null); setMonth(monthOf(p.from)); onPick(p.from, p.to); }}>{p.label}</Button>
        ))}</div>
      )}
      {/* over each month its name, once: the first is the one you can change */}
      <div className="ub-cal-head"><div className="ub-cal-bar">
        <IconButton size="sm" icon="chevron-left" label="Previous month" disabled={!!min && view <= monthOf(min)} onClick={() => show(addMonths(view, -1))} />
        <div>
          <span className="ub-select"><select aria-label="Month" value={Number(view.slice(5, 7)) - 1} onChange={(e) => goTo(year, Number(e.target.value))}>{Array.from({ length: 12 }, (_, m) => <option key={m} value={m}>{text(iso(Date.UTC(2026, m, 1)), locale, { month: "long" })}</option>)}</select><Icon name="chevron-down" /></span>
          <span className="ub-select"><select aria-label="Year" value={year} onChange={(e) => goTo(Number(e.target.value), Number(view.slice(5, 7)) - 1)}>{Array.from({ length: lastYear - firstYear + 1 }, (_, i) => <option key={i} value={firstYear + i}>{firstYear + i}</option>)}</select><Icon name="chevron-down" /></span>
        </div>
        {months === 1 && forward}
      </div>{months > 1 && <div className="ub-cal-bar"><strong aria-hidden="true">{titleOf(last)}</strong>{forward}</div>}</div>
      <div className="ub-cal-months">{Array.from({ length: months }, (_, i) => grid(addMonths(view, i)))}</div>
      {(range || isDay(from)) && (
        <div className="ub-cal-foot">
          <span aria-live="polite">{start ? "Now pick the other end" : count && range ? `${count} ${count === 1 ? "day" : "days"}` : range ? "Pick the first day" : short(from, locale)}</span>
          {isDay(from) && !start && <Button size="sm" variant="ghost" onClick={() => { setMonth(view); onPick("", ""); }}>Clear</Button>}
        </div>
      )}
    </div>
  );
}

const EMPTY: string[] = [];
export interface CalendarProps extends CalendarOptions, Omit<ControlProps, "error" | "size">, ValueProps<string> { label: string }
/** A month in the page, for picking one day. */
export function Calendar(props: CalendarProps) {
  const [value, set] = useValue(props, "");
  return <MonthGrid {...props} inline range={false} from={value} to={value} onPick={(d) => set(d)} />;
}

interface PickerProps extends CalendarOptions, ControlProps { label: string; placeholder?: string }
export interface DatePickerProps extends PickerProps, ValueProps<string> {}
export interface DateRangePickerProps extends PickerProps, ValueProps<string[]> {}

function Picker({ shown, picker, ...grid }: { shown: string; picker: PickerProps } & Pick<GridProps, "range" | "from" | "to" | "onPick" | "months">) {
  const c = useControl(picker);
  const own = useId();
  const [open, setOpen] = useState(false);
  const [density, setDensity] = useState<string>();
  const trigger = useRef<HTMLButtonElement>(null);
  return c.frame(
    <Popover.Root open={open} onOpenChange={(next) => { setDensity(densityOf(trigger.current)); setOpen(next); }}>
      <Popover.Trigger ref={trigger} {...c.root("ub-date")} id={c.id} {...c.aria} aria-label={`${picker.label}: ${shown || "none chosen"}`} disabled={picker.disabled} data-empty={shown ? undefined : ""}>
        <span>{shown || (picker.placeholder ?? "Any date")}</span><Icon name="calendar" />
      </Popover.Trigger>
      {picker.name && (grid.range ? [grid.from, grid.to] : [grid.from]).map((v, i) => <input key={`${own}${i}`} type="hidden" name={picker.name} value={v} />)}
      <Popover.Portal>
        <Popover.Positioner className="ub-drop-layer" data-density={density} align="start" sideOffset={4} collisionPadding={8}>
          <Popover.Popup className="ub-drop ub-cal-drop" aria-label={picker.label} initialFocus={() => document.querySelector<HTMLElement>('.ub-cal-drop [data-day][tabindex="0"]')}>
            <MonthGrid {...grid} label={picker.label} min={picker.min} max={picker.max} weekStart={picker.weekStart} locale={picker.locale} presets={picker.presets} onDone={() => setOpen(false)} />
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>,
  );
}

/** One day, from a calendar: for "around then", where seeing the week helps. The value is "2026-04-01", or "". */
export function DatePicker(props: DatePickerProps) {
  const { id } = useControl(props);
  const [value, set] = useFormValue(id, props, "");
  return <Picker picker={{ ...props, id }} range={false} from={value} to={value} onPick={(d) => set(d)} months={props.months ?? 1} shown={isDay(value) ? short(value, props.locale ?? "en-NZ") : ""} />;
}

/** A first and last day. The value is ["2026-04-01", "2027-03-31"], or []; it changes only once both ends are picked. */
export function DateRangePicker(props: DateRangePickerProps) {
  const { id } = useControl(props);
  const [value, set] = useFormValue(id, props, EMPTY);
  const [from = "", to = ""] = value, locale = props.locale ?? "en-NZ";
  return <Picker picker={{ ...props, id }} range from={from} to={to} onPick={(a, b) => set(a ? [a, b] : EMPTY)} months={props.months ?? 2} shown={isDay(from) && isDay(to) ? `${short(from, locale)} – ${short(to, locale)}` : ""} />;
}
