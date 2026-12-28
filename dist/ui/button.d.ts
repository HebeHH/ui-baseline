import "ui-baseline/css/button.css";
import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from "react";
import { type IconName } from "./icon.js";
export type ButtonVariant = "primary" | "secondary" | "default" | "ghost" | "link";
export type ButtonSize = "sm" | "md" | "lg";
interface Own {
    /** primary: the one main action. secondary: big but not main. default: everyday. ghost: toolbars. link: reads as text. */
    variant?: ButtonVariant;
    size?: ButtonSize;
    icon?: IconName;
    iconEnd?: IconName;
    busy?: boolean;
    className?: string;
    children?: ReactNode;
}
type AsButton = Own & Omit<ButtonHTMLAttributes<HTMLButtonElement>, keyof Own> & {
    href?: undefined;
};
type AsLink = Own & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, keyof Own> & {
    href: string;
};
export type ButtonProps = AsButton | AsLink;
/** A button, or a link that looks like one when it has an href. */
export declare function Button({ variant, size, icon, iconEnd, busy, className, children, ...rest }: ButtonProps): import("react").JSX.Element;
export type IconButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "aria-label" | "children"> & {
    icon: IconName;
    /** Read aloud, and shown as the browser's tooltip. Required, because an icon alone doesn't say what it does. */
    label: string;
    variant?: ButtonVariant;
    size?: ButtonSize;
};
/** A square button with only an icon. */
export declare function IconButton({ icon, label, variant, size, className, ...rest }: IconButtonProps): import("react").JSX.Element;
/** Commands that belong together, spaced or joined into one strip. */
export declare function ButtonGroup({ joined, className, children, label }: {
    joined?: boolean;
    className?: string;
    children: ReactNode;
    label?: string;
}): import("react").JSX.Element;
export {};
