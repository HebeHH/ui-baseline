import "ui-baseline/css/overlay.css";
import { PreviewCard as Base } from "@base-ui/react/preview-card";
import { useRef, type ReactNode } from "react";
import { cx } from "../lib/cx.js";
import { OverlayBody, Scoped } from "./dialog.js";
import { EDGE, GAP, type PlaceProps } from "./popover.js";

export interface HoverCardProps extends PlaceProps {
  /** The page it previews. Touch screens go straight there, so that page must say everything the card does. */
  href: string;
  /** The link's words. */
  label: string;
  children?: ReactNode;
  className?: string;
}
/** A link that shows a preview of where it goes, on hover or keyboard focus. */
export function HoverCard({ href, label, side = "bottom", align = "start", arrow, children, className }: HoverCardProps) {
  const from = useRef<HTMLAnchorElement>(null);
  return (
    <Base.Root>
      <Base.Trigger ref={from} href={href} className="ub-hover-link">{label}</Base.Trigger>
      <Base.Portal>
        <Base.Positioner className="ub-positioner" side={side} align={align} sideOffset={arrow ? GAP * 2 : GAP} collisionPadding={EDGE}>
          <Base.Popup className={cx("ub-popover", className)} render={<Scoped from={from} />}>
            {arrow && <Base.Arrow className="ub-arrow" />}
            <OverlayBody>{children}</OverlayBody>
          </Base.Popup>
        </Base.Positioner>
      </Base.Portal>
    </Base.Root>
  );
}
export const HoverCardRoot = Base.Root, HoverCardTrigger = Base.Trigger;
