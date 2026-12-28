import "ui-baseline/css/form.css";
import { type SelectHTMLAttributes } from "react";
import type { Option } from "../lib/match.js";
import type { ValueProps } from "../state/index.js";
import { type ControlProps } from "./field.js";
/** What both selects take. */
export interface SelectShared extends ControlProps, ValueProps<string> {
    /** Shown while nothing is chosen. */
    placeholder?: string;
    /** Puts the label inside the box, before the value: "Sort by  Largest first". Good in toolbars. */
    inline?: boolean;
}
export interface NativeSelectProps extends SelectShared, Omit<SelectHTMLAttributes<HTMLSelectElement>, keyof ControlProps | keyof ValueProps<string> | "children"> {
    options: Array<Option | string>;
}
/** The browser's own select, in our box. The default choice: it works without JavaScript and opens the phone's own picker. */
export declare function NativeSelect(props: NativeSelectProps): string | number | bigint | boolean | import("react").JSX.Element | Iterable<import("react").ReactNode> | Promise<string | number | bigint | boolean | import("react").ReactPortal | import("react").ReactElement<unknown, string | import("react").JSXElementConstructor<any>> | Iterable<import("react").ReactNode> | null | undefined> | null | undefined;
