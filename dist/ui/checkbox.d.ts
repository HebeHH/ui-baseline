import "ui-baseline/css/form.css";
import "ui-baseline/css/card.css";
import { type ReactNode } from "react";
import type { Option } from "../lib/match.js";
import type { ValueProps } from "../state/index.js";
import { type ControlProps } from "./field.js";
export interface CheckboxProps extends Omit<ControlProps, "size" | "labelHidden">, ValueProps<boolean> {
    label: string;
    /** Neither on nor off: some of what it stands for is on. */
    indeterminate?: boolean;
    required?: boolean;
}
/** One yes or no, sent with a form. For a setting that applies at once, use Switch. */
export declare function Checkbox(props: CheckboxProps): string | number | bigint | boolean | import("react").JSX.Element | Iterable<ReactNode> | Promise<string | number | bigint | boolean | import("react").ReactPortal | import("react").ReactElement<unknown, string | import("react").JSXElementConstructor<any>> | Iterable<ReactNode> | null | undefined> | null | undefined;
export interface CheckOption extends Option {
    swatch?: number;
}
export interface CheckboxGroupProps extends ControlProps, ValueProps<string[]> {
    label: string;
    options: Array<CheckOption | string>;
    /** "row" runs them along one line; "columns" fills columns; default is a list. */
    layout?: "list" | "row" | "columns";
    /** Adds a first box that turns them all on or off, with this label. */
    all?: string;
}
/** Several from a short list, all in view. Above about eight, use MultiSelect. Values are in the order they were ticked. */
export declare function CheckboxGroup(props: CheckboxGroupProps): import("react").JSX.Element;
