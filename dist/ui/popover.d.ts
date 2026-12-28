import "ui-baseline/css/overlay.css";
import { Popover as Base } from "@base-ui/react/popover";
import { type ReactNode } from "react";
import { type OpenProps, type TriggerProp } from "./dialog.js";
export declare const PopoverRoot: typeof Base.Root, PopoverTrigger: Base.Trigger, PopoverClose: import("react").ForwardRefExoticComponent<Omit<import("@base-ui/react/popover").PopoverCloseProps, "ref"> & import("react").RefAttributes<HTMLButtonElement>>, PopoverTitle: import("react").ForwardRefExoticComponent<Omit<import("@base-ui/react/popover").PopoverTitleProps, "ref"> & import("react").RefAttributes<HTMLHeadingElement>>;
/** Where a popup sits against its control. It flips or shifts by itself when there is no room. */
export interface PlaceProps {
    side?: "top" | "right" | "bottom" | "left";
    align?: "start" | "center" | "end"; /** A pointer to the control. Off unless several controls are close together. */
    arrow?: boolean;
}
/** Distance from the control, in CSS pixels, as Base UI wants it: the 6 of --space-1-5. */
export declare const GAP = 6;
export declare const EDGE = 8;
export interface PopoverProps extends OpenProps, PlaceProps {
    trigger: TriggerProp;
    /** Gives it a head with a close button. Without one, pass `label` for screen readers. */
    title?: string;
    label?: string;
    size?: "md" | "lg";
    children?: ReactNode;
    footer?: ReactNode;
    className?: string;
}
/** A small card anchored to a control, for something the reader asked to see. For zero JavaScript, use Popover.astro. */
export declare function Popover({ trigger, title, label, size, side, align, arrow, children, footer, className, ...state }: PopoverProps): import("react").JSX.Element;
