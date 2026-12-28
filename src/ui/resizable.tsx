import "ui-baseline/css/resizable.css";
import "ui-baseline/css/scroll.css";
import { useId, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cx } from "../lib/cx.js";
import { useValue, type ValueProps } from "../state/index.js";
import { Icon } from "./icon.js";

/** Its value is the first pane's share, 0 to 100. */
export interface ResizableProps extends ValueProps<number> {
  /** The first pane. In .astro: <div slot="start">. */
  start?: ReactNode;
  /** The second pane. In .astro: <div slot="end">. */
  end?: ReactNode;
  /** What the bar changes, for screen readers: "Width of the table". */
  label: string;
  direction?: "horizontal" | "vertical";
  min?: number;
  max?: number;
  /** A set height. Without one it fills what it is in. */
  size?: "md" | "lg";
  className?: string;
}
/**
 * Two panes that share a space, with a bar between them. Drag it; or focus it
 * and use the arrow keys (Shift for bigger steps), Home and End. Double-click or
 * Enter puts it back. Side by side, the panes stack on phones.
 */
export function Resizable({ start, end, label, direction = "horizontal", min = 20, max = 80, size, className, ...value }: ResizableProps) {
  const [share, setShare] = useValue<number>(value, 50);
  const root = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);
  const id = useId();
  const flat = direction === "horizontal";
  const home = value.defaultValue ?? 50;
  const at = Math.min(max, Math.max(min, share));
  const move = (next: number) => setShare(Math.round(Math.min(max, Math.max(min, next)) * 10) / 10);

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => { if (e.button !== 0) return; e.preventDefault(); e.currentTarget.focus(); e.currentTarget.setPointerCapture?.(e.pointerId); setDragging(true); };
  const onPointerMove = (e: PointerEvent) => {
    const box = root.current?.getBoundingClientRect();
    if (!dragging || !box) return;
    move(flat ? ((e.clientX - box.left) / box.width) * 100 : ((e.clientY - box.top) / box.height) * 100);
  };
  const stop = () => setDragging(false);
  const onKeyDown = (e: KeyboardEvent) => {
    const step = e.shiftKey ? 10 : 2;
    const next = { [flat ? "ArrowLeft" : "ArrowUp"]: at - step, [flat ? "ArrowRight" : "ArrowDown"]: at + step, Home: min, End: max, Enter: home }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    move(next);
  };
  return (
    <div ref={root} className={cx("ub-resizable", className)} data-direction={direction} data-size={size} data-dragging={dragging ? "" : undefined} style={{ "--split": `${at}%` } as CSSProperties}>
      <div className="ub-resizable-pane ub-scroll-cue" id={id}>{start}</div>
      <div className="ub-resizable-bar" role="separator" tabIndex={0} aria-label={label} aria-controls={id} aria-orientation={flat ? "vertical" : "horizontal"}
        aria-valuenow={Math.round(at)} aria-valuemin={min} aria-valuemax={max} aria-valuetext={`${Math.round(at)}%`} data-dragging={dragging ? "" : undefined}
        onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={stop} onPointerCancel={stop} onLostPointerCapture={stop} onDoubleClick={() => move(home)} onKeyDown={onKeyDown}>
        <span className="ub-resizable-grip" aria-hidden="true"><Icon name="grip" /></span>
      </div>
      <div className="ub-resizable-pane ub-scroll-cue">{end}</div>
    </div>
  );
}
