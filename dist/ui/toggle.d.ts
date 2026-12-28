import "ui-baseline/css/form.css";
import type { Option } from "../lib/match.js";
import { type ValueProps } from "../state/index.js";
import { type ButtonProps } from "./button.js";
import { type ControlProps } from "./field.js";
import { type IconName } from "./icon.js";
export interface ToggleProps extends ValueProps<boolean> {
    label: string;
    icon?: IconName;
    /** Show only the icon; the label is read aloud and shown on hover. */
    iconOnly?: boolean;
    size?: ButtonProps["size"];
    variant?: ButtonProps["variant"];
    disabled?: boolean;
    className?: string;
}
/** A button that stays pressed: bold, a grid overlay, "only changes". */
export declare function Toggle(props: ToggleProps): import("react").JSX.Element;
export interface ToggleOption extends Option {
    icon?: IconName;
}
interface GroupProps extends ControlProps {
    label: string;
    options: Array<ToggleOption | string>;
    /** Show icons without words; every option then needs an icon. Its label is read aloud and shown on hover. */
    iconOnly?: boolean;
}
export interface ToggleGroupProps extends GroupProps, ValueProps<string> {
    multiple?: false;
}
export interface ToggleGroupMultipleProps extends GroupProps, ValueProps<string[]> {
    multiple: true;
}
/** Two to five short choices, joined: one of them (a view switch), or with `multiple` any of them. */
export declare function ToggleGroup(props: ToggleGroupProps | ToggleGroupMultipleProps): string | number | bigint | boolean | import("react").JSX.Element | Iterable<import("react").ReactNode> | Promise<string | number | bigint | boolean | import("react").ReactPortal | import("react").ReactElement<unknown, string | import("react").JSXElementConstructor<any>> | Iterable<import("react").ReactNode> | null | undefined> | null | undefined;
export {};
