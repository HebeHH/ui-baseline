import "ui-baseline/css/form.css";
import { type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from "react";
import type { Option } from "../lib/match.js";
import type { ValueProps } from "../state/index.js";
import { type ControlProps } from "./field.js";
type Taken = keyof ControlProps | keyof ValueProps<string> | "prefix" | "children";
export interface InputProps extends ControlProps, ValueProps<string>, Omit<InputHTMLAttributes<HTMLInputElement>, Taken> {
    /** Figures: the data face, with digits that line up. */
    numeric?: boolean;
}
/** One line of text. Any native type works: email, tel, url, password. */
export declare function Input(props: InputProps): string | number | bigint | boolean | import("react").JSX.Element | Iterable<ReactNode> | Promise<string | number | bigint | boolean | import("react").ReactPortal | import("react").ReactElement<unknown, string | import("react").JSXElementConstructor<any>> | Iterable<ReactNode> | null | undefined> | null | undefined;
export interface TextareaProps extends ControlProps, ValueProps<string>, Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, Taken> {
}
export declare function Textarea(props: TextareaProps): string | number | bigint | boolean | import("react").JSX.Element | Iterable<ReactNode> | Promise<string | number | bigint | boolean | import("react").ReactPortal | import("react").ReactElement<unknown, string | import("react").JSXElementConstructor<any>> | Iterable<ReactNode> | null | undefined> | null | undefined;
/** Filters something as you type. To jump to one result instead, use Combobox. */
export declare function SearchInput(props: InputProps): string | number | bigint | boolean | import("react").JSX.Element | Iterable<ReactNode> | Promise<string | number | bigint | boolean | import("react").ReactPortal | import("react").ReactElement<unknown, string | import("react").JSXElementConstructor<any>> | Iterable<ReactNode> | null | undefined> | null | undefined;
export interface GroupOption extends Option {
    /** Shown in the closed box, when the full label is too long for it: "+64" for "New Zealand +64". */
    short?: string;
}
export interface GroupSelect extends ValueProps<string> {
    /** Read aloud; the box has no room for it. */
    label: string;
    options: Array<GroupOption | string>;
    name?: string;
}
export interface InputGroupProps extends InputProps {
    /** Text before the input: "S$", "https://". */
    prefix?: string;
    /** Text after it: "%", "per year". */
    suffix?: string;
    /** A small select before the input: a country code, a currency. It has its own value or bind. */
    select?: GroupSelect;
    /** The same, after the input: a unit. */
    selectEnd?: GroupSelect;
    /** Compose it yourself instead: Input, NativeSelect, Button and .ub-input-addon all fit. */
    children?: ReactNode;
}
/** An input joined to a unit, a currency or a select, so the pair reads as one control. */
export declare function InputGroup(props: InputGroupProps): string | number | bigint | boolean | import("react").JSX.Element | Iterable<ReactNode> | Promise<string | number | bigint | boolean | import("react").ReactPortal | import("react").ReactElement<unknown, string | import("react").JSXElementConstructor<any>> | Iterable<ReactNode> | null | undefined> | null | undefined;
export {};
