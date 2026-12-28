import "ui-baseline/css/feedback.css";
import type { HTMLAttributes, ReactNode } from "react";
import type { IconName } from "../lib/icons.js";
export interface SkeletonProps {
    shape?: "text" | "block" | "circle";
    /** text only: this many lines, the last one short. */
    lines?: number;
    /** Token or relative sizes: "60%", "var(--space-16)". */
    width?: string;
    height?: string;
    /** Said to screen readers. Give it to one skeleton of a group, not all of them. */
    label?: string;
    className?: string;
}
/** The shape of what is coming, so the page doesn't jump when it does. */
export declare function Skeleton({ shape, lines, width, height, label, className }: SkeletonProps): import("react").JSX.Element;
/** Waiting, with no idea how long. The words are always there; `hideLabel` keeps them for screen readers only. */
export declare function Spinner({ label, hideLabel, size, className }: {
    label?: string;
    hideLabel?: boolean;
    size?: "sm" | "md" | "lg";
    className?: string;
}): import("react").JSX.Element;
export interface ProgressProps extends Omit<HTMLAttributes<HTMLDivElement>, "children"> {
    label: string;
    /** Leave it out when you don't know how far along it is. */
    value?: number;
    max?: number;
    /** Words in place of the percentage: "12 of 17 tables". */
    valueText?: string;
}
/** How far along a job is. For a share of a total, use Meter. */
export declare function Progress({ label, value, max, valueText, className, ...rest }: ProgressProps): import("react").JSX.Element;
export interface EmptyProps extends Omit<HTMLAttributes<HTMLDivElement>, "title"> {
    /** What is missing: "No programmes match “parks”". */
    title: ReactNode;
    icon?: IconName;
    /** The way out: "Clear filters". */
    actions?: ReactNode;
    size?: "sm" | "md";
}
/** Why there is nothing here, and what to do about it. */
export declare function Empty({ title, icon, actions, size, className, children, ...rest }: EmptyProps): import("react").JSX.Element;
