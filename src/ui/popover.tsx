import "ui-baseline/css/overlay.css";
import { Popover as Base } from "@base-ui/react/popover";
import { useRef, type ReactNode } from "react";
import { cx } from "../lib/cx.js";
import { closeButton, closers, OverlayBody, OverlayFoot, OverlayHead, Scoped, triggerElement, useOpen, type OpenProps, type TriggerProp } from "./dialog.js";

export const PopoverRoot = Base.Root, PopoverTrigger = Base.Trigger, PopoverClose = Base.Close, PopoverTitle = Base.Title;

/** Where a popup sits against its control. It flips or shifts by itself when there is no room. */
export interface PlaceProps { side?: "top" | "right" | "bottom" | "left"; align?: "start" | "center" | "end"; /** A pointer to the control. Off unless several controls are close together. */ arrow?: boolean }
/** Distance from the control, in CSS pixels, as Base UI wants it: the 6 of --space-1-5. */
export const GAP = 6;
export const EDGE = 8;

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
export function Popover({ trigger, title, label, size, side = "bottom", align = "start", arrow, children, footer, className, ...state }: PopoverProps) {
  const [open, setOpen] = useOpen(state);
  const from = useRef<HTMLButtonElement>(null);
  return (
    <Base.Root open={!!open} onOpenChange={(next) => setOpen(next)}>
      <Base.Trigger ref={from} render={triggerElement(trigger)} />
      <Base.Portal>
        <Base.Positioner className="ub-positioner" side={side} align={align} sideOffset={arrow ? GAP * 2 : GAP} collisionPadding={EDGE}>
          <Base.Popup className={cx("ub-popover", className)} data-size={size} aria-label={title ? undefined : label} render={<Scoped from={from} />} {...closers(() => setOpen(false))}>
            {arrow && <Base.Arrow className="ub-arrow" />}
            {title && <OverlayHead title={title} as={{ Title: Base.Title }} close={closeButton(Base.Close)} />}
            <OverlayBody>{children}</OverlayBody>
            {footer != null && <OverlayFoot>{footer}</OverlayFoot>}
          </Base.Popup>
        </Base.Positioner>
      </Base.Portal>
    </Base.Root>
  );
}
