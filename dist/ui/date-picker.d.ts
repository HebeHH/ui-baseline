import "ui-baseline/css/form.css";
import "ui-baseline/css/combobox.css";
import "ui-baseline/css/calendar.css";
import { type ValueProps } from "../state/index.js";
import { type ControlProps } from "./field.js";
import { type InputProps } from "./input.js";
/** The browser's own date box: best when people know the date and will type it. */
export declare const DateInput: (props: Omit<InputProps, "type" | "numeric">) => import("react").JSX.Element;
/** The browser's own time box. The value is "14:30". */
export declare const TimeInput: (props: Omit<InputProps, "type" | "numeric">) => import("react").JSX.Element;
export declare const addDays: (day: string, n: number) => string;
/** The same day n months on, or that month's last day when it is shorter. */
export declare function addMonths(day: string, n: number): string;
export interface DatePreset {
    label: string;
    from: string;
    to: string;
}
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
export interface CalendarProps extends CalendarOptions, Omit<ControlProps, "error" | "size">, ValueProps<string> {
    label: string;
}
/** A month in the page, for picking one day. */
export declare function Calendar(props: CalendarProps): import("react").JSX.Element;
interface PickerProps extends CalendarOptions, ControlProps {
    label: string;
    placeholder?: string;
}
export interface DatePickerProps extends PickerProps, ValueProps<string> {
}
export interface DateRangePickerProps extends PickerProps, ValueProps<string[]> {
}
/** One day, from a calendar: for "around then", where seeing the week helps. The value is "2026-04-01", or "". */
export declare function DatePicker(props: DatePickerProps): import("react").JSX.Element;
/** A first and last day. The value is ["2026-04-01", "2027-03-31"], or []; it changes only once both ends are picked. */
export declare function DateRangePicker(props: DateRangePickerProps): import("react").JSX.Element;
export {};
