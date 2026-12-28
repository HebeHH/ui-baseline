import "ui-baseline/css/form.css";
import type { Option } from "../lib/match.js";
import type { ValueProps } from "../state/index.js";
import { type ControlProps } from "./field.js";
export interface RadioGroupProps extends ControlProps, ValueProps<string> {
    label: string;
    options: Array<Option | string>;
    layout?: "list" | "row" | "columns";
}
/** One from a few, where the differences need reading. For two to four short words, ToggleGroup takes less room. */
export declare function RadioGroup(props: RadioGroupProps): import("react").JSX.Element;
