import "ui-baseline/css/reset.css";
import type { SVGProps } from "react";
import { type IconName } from "../lib/icons.js";
export type { IconName };
export interface IconProps extends Omit<SVGProps<SVGSVGElement>, "name"> {
    name: IconName;
    size?: "sm" | "md";
    /** Only when the icon carries meaning on its own; otherwise it is hidden from screen readers. */
    label?: string;
}
/** An inline icon. Its stroke weight and line caps come from the look. */
export declare function Icon({ name, size, label, className, ...rest }: IconProps): import("react").JSX.Element;
