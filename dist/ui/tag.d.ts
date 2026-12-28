import "ui-baseline/css/card.css";
import type { HTMLAttributes, ReactNode } from "react";
import { type ValueProps } from "../state/index.js";
import { type IconName } from "./icon.js";
export interface SwatchProps extends Omit<HTMLAttributes<HTMLSpanElement>, "color"> {
    /** Which chart colour, counting from 0. */
    series?: number;
    /** Or any token: "var(--color-chart-context)". */
    color?: string;
    shape?: "square" | "dot" | "line";
}
/** The small colour key beside a name. Decorative: the name does the talking. */
export declare function Swatch({ series, color, shape, className, style, ...rest }: SwatchProps): import("react").JSX.Element;
export interface TagProps extends HTMLAttributes<HTMLSpanElement> {
    /** up, down and warn are for status only. */
    tone?: "neutral" | "accent" | "ink" | "up" | "down" | "warn";
    icon?: IconName;
    series?: number;
}
/** A static label: what kind of thing this is, or its status. */
export declare function Tag({ tone, icon, series, className, children, ...rest }: TagProps): import("react").JSX.Element;
export interface ChipProps extends ValueProps<boolean> {
    /** With an href it is a link (a filter kept in the address), and `current` marks the one you are on. */
    href?: string;
    current?: boolean;
    series?: number;
    count?: ReactNode;
    disabled?: boolean;
    className?: string;
    children?: ReactNode;
}
/** A filter you press on and off. Share its value with other islands through `bind`. */
export declare function Chip({ href, current, series, count, disabled, className, children, ...value }: ChipProps): import("react").JSX.Element;
/** Chips that filter the same thing. */
export declare const ChipRow: ({ label, className, children }: {
    label: string;
    className?: string;
    children: ReactNode;
}) => import("react").JSX.Element;
