import "ui-baseline/css/form.css";
import type { ValueProps } from "../state/index.js";
import { type ControlProps } from "./field.js";
export interface NumberFieldProps extends ControlProps, ValueProps<number | null> {
    min?: number;
    max?: number;
    step?: number;
    /** Shift + arrow, Page Up, Page Down. Default ten steps. */
    largeStep?: number;
    prefix?: string;
    suffix?: string;
    /** How it is written once you leave it. Plain data, e.g. { maximumFractionDigits: 1 }. */
    format?: Intl.NumberFormatOptions;
    locale?: string;
    /** The − and + buttons. Turn them off where the number is typed, not nudged. */
    steppers?: boolean;
    placeholder?: string;
    required?: boolean;
}
/** A typed number that can also be nudged: arrows step it, commas are understood, and it is tidied when you leave. */
export declare function NumberField(props: NumberFieldProps): string | number | bigint | boolean | import("react").JSX.Element | Iterable<import("react").ReactNode> | Promise<string | number | bigint | boolean | import("react").ReactPortal | import("react").ReactElement<unknown, string | import("react").JSXElementConstructor<any>> | Iterable<import("react").ReactNode> | null | undefined> | null | undefined;
