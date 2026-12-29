import "ui-baseline/css/overlay.css";
import { type ReactNode } from "react";
import { type TriggerProp } from "./dialog.js";
import { type PlaceProps } from "./popover.js";
/** Put it round a toolbar: once one hint has shown, its neighbours show at once. */
export declare const TooltipGroup: import("react").FC<import("@base-ui/react/tooltip").TooltipProviderProps>;
export interface TooltipProps extends PlaceProps {
    /** The control it explains. It needs a name of its own; the tooltip is extra. */
    trigger: TriggerProp;
    text: ReactNode;
    /** Keys that do the same, shown after the text: "⌘K". */
    shortcut?: string;
    /** Milliseconds before it shows. */
    delay?: number;
    disabled?: boolean;
    className?: string;
}
/** A short hint on hover, focus, or a long press. Most people on a touch screen never see it, so don't put anything here that isn't also said elsewhere. */
export declare function Tooltip({ trigger, text, shortcut, side, align, arrow, delay, disabled, className }: TooltipProps): import("react").JSX.Element;
