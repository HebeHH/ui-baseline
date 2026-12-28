import "ui-baseline/css/overlay.css";
import { PreviewCard as Base } from "@base-ui/react/preview-card";
import { type ReactNode } from "react";
import { type PlaceProps } from "./popover.js";
export interface HoverCardProps extends PlaceProps {
    /** The page it previews. Touch screens go straight there, so that page must say everything the card does. */
    href: string;
    /** The link's words. */
    label: string;
    children?: ReactNode;
    className?: string;
}
/** A link that shows a preview of where it goes, on hover or keyboard focus. */
export declare function HoverCard({ href, label, side, align, arrow, children, className }: HoverCardProps): import("react").JSX.Element;
export declare const HoverCardRoot: <Payload>(props: Base.Root.Props<Payload>) => import("react").JSX.Element, HoverCardTrigger: Base.Trigger;
