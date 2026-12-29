import "ui-baseline/css/overlay.css";
import { Tooltip as Base } from "@base-ui/react/tooltip";
import { cloneElement, useEffect, useId, useRef, useState, type MouseEvent, type PointerEvent, type ReactElement, type ReactNode } from "react";
import { cx } from "../lib/cx.js";
import { Scoped, triggerElement, type TriggerProp } from "./dialog.js";
import { EDGE, GAP, type PlaceProps } from "./popover.js";

/** Put it round a toolbar: once one hint has shown, its neighbours show at once. */
export const TooltipGroup = Base.Provider;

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
const HOLD = 500, STAY = 1500;
/** A finger can't hover, so it holds the control down to see the hint, and letting go then doesn't press it. */
function useHold(show: (open: boolean) => void, disabled?: boolean) {
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined), held = useRef(false);
  const after = (ms: number, run: () => void) => { clearTimeout(timer.current); timer.current = setTimeout(run, ms); };
  useEffect(() => () => clearTimeout(timer.current), []);
  const end = (e: PointerEvent) => { if (e.pointerType !== "touch") return; if (held.current) after(STAY, () => show(false)); else clearTimeout(timer.current); };
  return {
    onPointerDown: (e: PointerEvent) => { held.current = false; if (e.pointerType === "touch" && !disabled) after(HOLD, () => { held.current = true; show(true); }); },
    onPointerUp: end,
    onPointerCancel: end, // it became a scroll
    onContextMenu: (e: MouseEvent) => { if (held.current) e.preventDefault(); },
    onClickCapture: (e: MouseEvent) => { if (held.current) { held.current = false; e.preventDefault(); e.stopPropagation(); } },
  };
}

/** A short hint on hover, focus, or a long press. Most people on a touch screen never see it, so don't put anything here that isn't also said elsewhere. */
export function Tooltip({ trigger, text, shortcut, side = "top", align = "center", arrow, delay = 400, disabled, className }: TooltipProps) {
  const [open, setOpen] = useState(false);
  const from = useRef<HTMLButtonElement>(null);
  const id = useId();
  const hold = useHold(setOpen, disabled);
  // an icon button's own title would show a second, slower hint
  const control = cloneElement(triggerElement(trigger) as ReactElement<{ title?: string }>, { title: undefined });
  return (
    <Base.Root open={open} onOpenChange={(next) => setOpen(next)} disabled={disabled}>
      <Base.Trigger ref={from} {...hold} delay={delay} render={control} aria-describedby={open ? id : undefined} />
      <Base.Portal>
        <Base.Positioner className="ub-positioner" side={side} align={align} sideOffset={arrow ? GAP * 1.5 : GAP} collisionPadding={EDGE}>
          <Base.Popup id={id} role="tooltip" className={cx("ub-tooltip-popup", className)} render={<Scoped from={from} />}>
            {arrow && <Base.Arrow className="ub-arrow" />}
            {text}{shortcut && <kbd>{shortcut}</kbd>}
          </Base.Popup>
        </Base.Positioner>
      </Base.Portal>
    </Base.Root>
  );
}
