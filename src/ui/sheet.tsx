import "ui-baseline/css/overlay.css";
import { Dialog as Base } from "@base-ui/react/dialog";
import { Drawer as Swipe } from "@base-ui/react/drawer";
import { useEffect, useId, useLayoutEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { cx } from "../lib/cx.js";
import { useValue, type ValueProps } from "../state/index.js";
import { IconButton } from "./button.js";
import { closeButton, closers, KeyboardWatch, OverlayBody, OverlayFoot, OverlayHead, Scoped, triggerElement, useOpen, type OpenProps, type PathStep, type TriggerProp } from "./dialog.js";
import { watchKeyboard } from "./keyboard.js";

const accentStyle = (accent?: string) => (accent ? ({ "--sheet-accent": accent } as CSSProperties) : undefined);

/* ------------------------------------------------------------------ *
 * Sheet: modal
 * ------------------------------------------------------------------ */

export interface SheetProps extends OpenProps {
  trigger?: TriggerProp;
  title: string;
  /** A quiet word or two beside the title; left out when it repeats it. */
  kind?: string;
  description?: string;
  /** Small icon buttons beside the close button. In .astro, slot="actions". */
  actions?: ReactNode;
  path?: PathStep[];
  /** On phones every sheet comes from the bottom. */
  side?: "right" | "left" | "bottom";
  size?: "md" | "lg";
  /** A bottom sheet with a grip that can be swiped away. */
  swipe?: boolean;
  /** A colour for the strip along its top, such as series(2). */
  accent?: string;
  children?: ReactNode;
  footer?: ReactNode;
  closeLabel?: string;
  className?: string;
}
/** A modal side panel for filters and longer forms: <Sheet client:visible trigger="Filters" title="Filters">…</Sheet>. */
export function Sheet({ trigger, title, kind, description, actions, path, side = "right", size = "md", swipe, accent, children, footer, closeLabel, className, ...state }: SheetProps) {
  const [open, setOpen] = useOpen(state);
  const from = useRef<HTMLButtonElement>(null);
  const button = trigger && triggerElement(trigger);
  const Part = swipe ? Swipe : Base;
  const inner = (
    <>
      <KeyboardWatch />
      <OverlayHead title={title} kind={kind} description={description} path={path} actions={actions} as={{ Title: Part.Title, Description: Part.Description }} close={closeButton(Part.Close, closeLabel)} />
      <OverlayBody>{children}</OverlayBody>
      {footer != null && <OverlayFoot>{footer}</OverlayFoot>}
    </>
  );
  const box = { className: cx("ub-sheet", className), style: accentStyle(accent), render: <Scoped from={from} />, ...closers(() => setOpen(false)) };
  if (swipe) return (
    <Swipe.Root open={!!open} onOpenChange={(next) => setOpen(next)}>
      {button && <Swipe.Trigger ref={from} render={button} />}
      <Swipe.Portal>
        <Swipe.Backdrop className="ub-backdrop" />
        <Swipe.Viewport className="ub-drawer-viewport">
          <Swipe.Popup {...box} data-drawer="">
            <span className="ub-drawer-grip" aria-hidden="true" />
            <Swipe.Content className="ub-drawer-content">{inner}</Swipe.Content>
          </Swipe.Popup>
        </Swipe.Viewport>
      </Swipe.Portal>
    </Swipe.Root>
  );
  return (
    <Base.Root open={!!open} onOpenChange={(next) => setOpen(next)}>
      {button && <Base.Trigger ref={from} render={button} />}
      <Base.Portal>
        <Base.Backdrop className="ub-backdrop" />
        <Base.Popup {...box} data-modal="" data-side={side} data-size={size}>{inner}</Base.Popup>
      </Base.Portal>
    </Base.Root>
  );
}

/* ------------------------------------------------------------------ *
 * DockedSheet: beside a chart
 * ------------------------------------------------------------------ */

export interface DockedItem {
  /** Where it sits, top first: [{ label: "Spending", value: "all" }, …]. Leave the item itself off. */
  path?: PathStep[];
  title: string;
  /** What sort of thing it is ("Ministry"). Left out when it repeats the title. */
  kind?: string;
  /** Its colour in the chart, such as series(2). */
  accent?: string;
}
/** Which item is open. null (or "" or false) is closed; `true` opens a sheet that only has one thing to show. */
export type DockedValue = string | boolean | null;
export interface DockedSheetProps extends Partial<DockedItem>, ValueProps<DockedValue> {
  /** The head for each item it can show, by id. Without it, the head comes from path, title, kind and accent. */
  items?: Record<string, DockedItem>;
  /**
   * Its content. Inside React, a function gets the open id. From .astro, put every item's
   * content in as <div data-item="health">…</div>; only the open one shows.
   */
  children?: ReactNode | ((open: string) => ReactNode);
  /** Small icon buttons beside the close button, such as a download. They cost no height, unlike a footer. In .astro, slot="actions". */
  actions?: ReactNode;
  footer?: ReactNode;
  /** Keep it open when the page is clicked. × and Escape still close it. */
  stay?: boolean;
  closeLabel?: string;
  className?: string;
}

/** A click on these is not a click "outside": popups, toasts, and anything marked data-keep-sheet (zoom buttons, legends). */
const KEEP = "[data-base-ui-portal], [data-keep-sheet], [popover], dialog, .ub-toast-region";
const DRAG = 5; // a pan ends in a click too; this far apart it isn't one

/**
 * A panel that shares the width with a chart and leaves it usable.
 * Put both in <div class="ub-docked">. Give the island client:load or
 * client:idle: it starts hidden, so client:visible would never wake it.
 */
export function DockedSheet({ items, path, title, kind, accent, children, actions, footer, stay, closeLabel = "Close panel", className, ...value }: DockedSheetProps) {
  const [current, set] = useValue<DockedValue>(value, null);
  const key = current === true ? "open" : current || null;
  const item: DockedItem | undefined = (key != null && items?.[key]) || (title != null ? { path, title, kind, accent } : undefined);
  const shown = key != null && (item != null || items == null);
  // while it slides out, it still shows what it held
  const now = { key, item, children, actions, footer }, kept = useRef(now);
  if (shown) kept.current = now;
  const view = kept.current;

  const aside = useRef<HTMLElement>(null), heading = useRef<HTMLHeadingElement>(null), body = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLElement | SVGElement | null>(null);
  const latest = useRef(key);
  latest.current = key;
  const setRef = useRef(set);
  setRef.current = set;
  const titleId = useId();

  // focus: in when it was opened from the keyboard, back to where it came from when it closes
  const was = useRef(false);
  useLayoutEffect(() => {
    const active = document.activeElement as HTMLElement | null, inside = !!aside.current?.contains(active);
    if (shown && !was.current) {
      opener.current = active && active !== document.body && !inside ? active : null;
      if (opener.current && isKeyboardFocus(opener.current)) heading.current?.focus({ preventScroll: true });
    } else if (!shown && was.current) {
      if ((inside || !active || active === document.body) && opener.current?.isConnected) opener.current.focus({ preventScroll: true });
      opener.current = null;
    }
    was.current = shown;
  }, [shown]);

  useEffect(() => (shown ? watchKeyboard() : undefined), [shown]);

  // content written in an .astro page holds every item; show the open one, from its top
  useLayoutEffect(() => {
    const box = body.current;
    if (!box || key == null) return;
    box.querySelectorAll<HTMLElement>(":scope > .ub-overlay-stack > [data-item], :scope > .ub-overlay-stack > astro-slot > [data-item]").forEach((el) => { el.hidden = el.dataset.item !== key; });
    box.scrollTop = 0;
  }, [key]);

  useEffect(() => {
    if (!shown) return;
    const close = () => setRef.current(null);
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      const t = e.target as Element | null;
      if (t?.closest?.(KEEP) || (!aside.current?.contains(t) && t?.closest?.("input, textarea, select, [aria-expanded='true']"))) return;
      e.preventDefault();
      close();
    };
    let down: { x: number; y: number } | null = null;
    const onDown = (e: PointerEvent) => { down = { x: e.clientX, y: e.clientY }; };
    const onClick = (e: globalThis.MouseEvent) => {
      const start = down, t = e.target as Element;
      down = null;
      // no press seen: it began before this item was open, or it came from the keyboard
      if (!start || Math.hypot(e.clientX - start.x, e.clientY - start.y) > DRAG) return;
      if (aside.current?.contains(t) || !t.isConnected || t.closest(KEEP)) return;
      // a click on another mark changes the item; let that happen first, and close only if nothing did
      setTimeout(() => { if (latest.current === key) close(); });
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown, true);
    if (!stay) document.addEventListener("click", onClick);
    return () => { document.removeEventListener("keydown", onKey); document.removeEventListener("pointerdown", onDown, true); document.removeEventListener("click", onClick); };
  }, [shown, key, stay]);

  return (
    <aside ref={aside} className={cx("ub-sheet", className)} data-docked="" hidden={!shown} inert={!shown} style={accentStyle(view.item?.accent)} aria-labelledby={titleId} {...closers(() => set(null))}>
      <OverlayHead title={view.item?.title ?? ""} kind={view.item?.kind} path={view.item?.path} onStep={set} titleId={titleId} titleRef={heading} actions={view.actions}
        close={<IconButton icon="close" label={closeLabel} size="sm" onClick={() => set(null)} />} />
      <OverlayBody ref={body}>{typeof view.children === "function" ? view.key != null && view.children(view.key) : view.children}</OverlayBody>
      {view.footer != null && <OverlayFoot>{view.footer}</OverlayFoot>}
    </aside>
  );
}
function isKeyboardFocus(el: Element) { try { return el.matches(":focus-visible"); } catch { return false; } }
