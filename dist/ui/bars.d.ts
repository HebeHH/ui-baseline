import "ui-baseline/css/bars.css";
import type { HTMLAttributes, ReactNode } from "react";
import { type FormatSpec } from "../lib/format.js";
import { type ValueProps } from "../state/index.js";
export interface MeterProps extends Omit<HTMLAttributes<HTMLDivElement>, "children"> {
    /** What the share is of: "Of ministry expenditure". */
    label: ReactNode;
    value: number;
    /** The whole. Leave it out when `value` is already a ratio. */
    max?: number;
    /** Words in place of the percentage. */
    valueText?: ReactNode;
    tone?: "ink" | "accent";
    /** Or a chart colour, counting from 0. */
    series?: number;
}
/** One share of a whole, with its words. The bar repeats the words, so screen readers get only those. */
export declare function Meter({ label, value, max, valueText, tone, series, className, style, ...rest }: MeterProps): import("react").JSX.Element;
export interface BarItem {
    /** What `value` and `bind` hold when it is chosen. Default: the label. */
    id?: string;
    label: string;
    value: number;
    href?: string;
    /** A chart colour, counting from 0. */
    series?: number;
    color?: string;
}
export interface BarListProps extends ValueProps<string | null> {
    items: BarItem[];
    format?: FormatSpec;
    /** What a full bar stands for. Default: the largest value. */
    max?: number;
    /** Adds a column with each value's share of this. */
    total?: number;
    /** Rows without an href become buttons that choose one. On by itself when you pass `bind`, `defaultValue` or `onValueChange`. */
    selectable?: boolean;
    label?: string;
    className?: string;
}
/** Ranked items, each with a value and a bar. Rows can be links, choose one, or just be read. */
export declare function BarList({ items, format, max, total, selectable, label, className, ...value }: BarListProps): import("react").JSX.Element;
