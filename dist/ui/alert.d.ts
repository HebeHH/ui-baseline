import "ui-baseline/css/alert.css";
import type { HTMLAttributes, ReactNode } from "react";
import type { IconName } from "../lib/icons.js";
export type AlertTone = "info" | "success" | "warning" | "error";
export interface AlertProps extends Omit<HTMLAttributes<HTMLDivElement>, "title"> {
    tone?: AlertTone;
    title?: ReactNode;
    /** Swap the tone's icon. */
    icon?: IconName;
    /** Buttons or links that deal with it. */
    actions?: ReactNode;
    /** It appears after the page has loaded, so screen readers should announce it. */
    live?: boolean;
}
/** Something to know before going on. For an aside in reading text, use Callout. */
export declare function Alert({ tone, title, icon, actions, live, className, children, ...rest }: AlertProps): import("react").JSX.Element;
export interface CalloutProps extends Omit<HTMLAttributes<HTMLElement>, "title"> {
    title?: ReactNode;
    tone?: "note" | "warn";
    /** On a sunk fill instead of between two hairlines. */
    boxed?: boolean;
}
/** An aside in reading text: a definition, a method note, a revision. */
export declare function Callout({ title, tone, boxed, className, children, ...rest }: CalloutProps): import("react").JSX.Element;
