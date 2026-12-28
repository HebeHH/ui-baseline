import "ui-baseline/css/form.css";
import type { ValueProps } from "../state/index.js";
import { type ControlProps } from "./field.js";
export interface SwitchProps extends Omit<ControlProps, "error" | "size">, ValueProps<boolean> {
    label: string;
    /** Label first and the switch at the far end, for a list of settings. */
    end?: boolean;
}
/** A setting that applies the moment you flip it. In a form with a Submit button, use Checkbox. */
export declare function Switch(props: SwitchProps): import("react").JSX.Element;
