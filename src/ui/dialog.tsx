import "ui-baseline/css/overlay.css";
import "ui-baseline/css/scroll.css";
import "ui-baseline/css/text.css";
import "ui-baseline/css/nav.css";
import { AlertDialog as Alert } from "@base-ui/react/alert-dialog";
import { Dialog as Base } from "@base-ui/react/dialog";
import { isValidElement, useEffect, useRef, useState, type ComponentPropsWithRef, type ElementType, type MouseEvent, type ReactElement, type ReactNode, type Ref, type RefObject, type FormEvent } from "react";
import { cx } from "../lib/cx.js";
import { getShared, setShared, useValue } from "../state/index.js";
import { Button, IconButton, type ButtonSize, type ButtonVariant } from "./button.js";
import type { IconName } from "./icon.js";
import { watchKeyboard } from "./keyboard.js";

/* ------------------------------------------------------------------ *
 * What every overlay shares: its trigger, its head, its scrolling body
 * ------------------------------------------------------------------ */

/** Open state, the same on every overlay. Use one way: controlled, uncontrolled, or shared through `bind`. */
export interface OpenProps {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Share it: `setShared(bind, true)` from any script or island opens it. */
  bind?: string;
}
export const useOpen = ({ open, defaultOpen, onOpenChange, bind }: OpenProps) =>
  useValue<boolean>({ value: open, defaultValue: defaultOpen, onValueChange: onOpenChange, bind }, false);

export interface TriggerSpec { label: string; icon?: IconName; iconEnd?: IconName; variant?: ButtonVariant; size?: ButtonSize; /** Show only the icon; the label is still read aloud. */ iconOnly?: boolean }
/** The button that opens it: its words, a few settings as data, or (inside React) your own element. */
export type TriggerProp = string | TriggerSpec | ReactElement;

/** Slot content handed over by an .astro page. It is markup to show, not an element to turn into a button. */
const isSlot = (el: ReactElement) => typeof el.type === "object" && typeof (el.props as { value?: unknown })?.value === "string";

export function triggerElement(trigger: TriggerProp, defaults: Partial<TriggerSpec> = {}): ReactElement {
  if (isValidElement(trigger)) return isSlot(trigger) ? <Button>{trigger}</Button> : trigger;
  const { label, icon, iconOnly, ...look } = { ...defaults, ...(typeof trigger === "string" ? { label: trigger } : (trigger as TriggerSpec)) };
  return iconOnly && icon ? <IconButton icon={icon} label={label} variant={look.variant ?? "default"} size={look.size} /> : <Button icon={icon} {...look}>{label}</Button>;
}

/**
 * A popup is drawn at the end of <body>, so it would lose a density, mode or
 * look set on a container. This element copies them from where it was opened.
 */
export function Scoped({ from, ...props }: ComponentPropsWithRef<"div"> & { from?: RefObject<Element | null> }) {
  const [attrs] = useState(() => scopeOf(from?.current ?? (typeof document === "undefined" ? null : document.activeElement)));
  return <div {...attrs} {...props} />;
}
function scopeOf(el: Element | null | undefined) {
  const out: Record<string, string> = {};
  for (const name of ["data-density", "data-mode", "data-look"]) {
    const holder = el?.closest(`[${name}]`);
    if (holder && holder !== document.documentElement) out[name] = holder.getAttribute(name)!;
  }
  return out;
}

/** Lets plain markup close the overlay it is in: any [data-close], or a <form method="dialog">. */
export const closers = (close: () => void) => ({
  onClick: (e: MouseEvent) => { if ((e.target as Element).closest?.("[data-close]")) close(); },
  onSubmit: (e: FormEvent) => { if ((e.target as Element).getAttribute("method") === "dialog") { e.preventDefault(); close(); } },
});

const SAME: Record<string, string> = { expenditure: "spending", spend: "spending", outlays: "spending", income: "revenue", programmes: "programme", ministries: "ministry" };
const words = (s: string) => (s.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []).map((w) => SAME[w] ?? w);
/** The quiet words beside a title, or nothing when it would only say the title again ("Development spending" under "Development expenditure"). */
export function kindLine(kind: string | undefined, title: string): string | undefined {
  if (!kind) return undefined;
  const has = new Set(words(title));
  return words(kind).every((w) => has.has(w)) ? undefined : kind;
}

export interface PathStep { label: string; href?: string; /** Selects this item instead of going to a page (DockedSheet with `bind`). */ value?: string }
/** Where this sits: a trail to the thing in the title, which is left off the end so it isn't said twice. */
export function OverlayPath({ steps, title, onStep }: { steps?: PathStep[]; title?: string; onStep?: (value: string) => void }) {
  const trail = steps?.filter((s, i) => !(i === steps.length - 1 && s.label === title));
  if (!trail?.length) return null;
  return (
    <nav className="ub-overlay-path" aria-label="Where this sits">
      <ol className="ub-breadcrumb" data-sep="chevron">
        {trail.map((s, i) => <li key={i}>{s.href ? <a href={s.href}>{s.label}</a> : s.value != null && onStep ? <button type="button" onClick={() => onStep(s.value!)}>{s.label}</button> : s.label}</li>)}
      </ol>
    </nav>
  );
}

export interface HeadProps {
  title: string;
  /** What sort of thing it is ("Ministry"). Left out when it repeats the title. */
  kind?: string;
  description?: ReactNode;
  path?: PathStep[];
  onStep?: (value: string) => void;
  /** How the title is drawn, so a dialog can register its name. */
  as?: { Title?: ElementType; Description?: ElementType };
  titleId?: string;
  titleRef?: Ref<HTMLHeadingElement>;
  /** Small icon buttons beside the close button: download, open in full. */
  actions?: ReactNode;
  /** The close button. */
  close?: ReactNode;
}
/** Path, title with its kind beside it, description; actions and close at the top right. The same order everywhere, with one title. */
export function OverlayHead({ title, kind, description, path, onStep, as = {}, titleId, titleRef, actions, close }: HeadProps) {
  const Title = as.Title ?? "h2", Description = as.Description ?? "p", quiet = kindLine(kind, title);
  return (
    <header className="ub-overlay-head">
      <OverlayPath steps={path} title={title} onStep={onStep} />
      <div className="ub-overlay-title">
        <Title className="ub-heading" id={titleId} ref={titleRef} tabIndex={titleRef ? -1 : undefined}>{title}</Title>
        {quiet && <p className="ub-overlay-sub">{quiet}</p>}
        {description != null && <Description className="ub-overlay-desc">{description}</Description>}
      </div>
      {(actions || close) && <div className="ub-overlay-tools">{actions}{close}</div>}
    </header>
  );
}

/**
 * The part that scrolls, with a cue at the edge that hides more. Reachable by keyboard when nothing in it is.
 * Its children are spaced evenly; a sentence with links or bold words in it goes in a <p>.
 */
export function OverlayBody({ children, className, ref, ...rest }: ComponentPropsWithRef<"div">) {
  const own = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = own.current;
    if (!el) return;
    const check = () => { if (el.scrollHeight > el.clientHeight && !el.querySelector("a[href],button,input,select,textarea,[tabindex]")) el.tabIndex = 0; else el.removeAttribute("tabindex"); };
    check();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(check);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return <div {...rest} className={cx("ub-overlay-body ub-scroll-cue", className)} ref={(el) => { own.current = el; if (typeof ref === "function") ref(el); else if (ref) ref.current = el; }}><div className="ub-overlay-stack">{children}</div></div>;
}
export const OverlayFoot = ({ children, className }: { children: ReactNode; className?: string }) => <footer className={cx("ub-overlay-foot", className)}>{children}</footer>;

/** Put it in a popup with a fixed place: while that is open, it stays clear of an iPhone's keyboard. */
export function KeyboardWatch() { useEffect(watchKeyboard, []); return null; }

/** Runs when the window passes one of the two widths where layouts fold: a phone being unfolded, a tablet turned. */
export function useOnFold(width: 640 | 980, run: (narrow: boolean) => void) {
  const latest = useRef(run);
  latest.current = run;
  useEffect(() => {
    const query = window.matchMedia?.(`(max-width: ${width}px)`);
    const on = (e: MediaQueryListEvent) => latest.current(e.matches);
    query?.addEventListener("change", on);
    return () => query?.removeEventListener("change", on);
  }, [width]);
}

/** The × at the top right. Pass the Close part of the overlay it belongs to. */
export const closeButton = (Close: ElementType, label = "Close") => <Close render={<IconButton icon="close" label={label} size="sm" />} />;

/* ------------------------------------------------------------------ *
 * Dialog
 * ------------------------------------------------------------------ */

/** For composing inside React: <DialogRoot><DialogTrigger/><DialogContent>…</DialogContent></DialogRoot>. */
export const DialogRoot = Base.Root, DialogTrigger = Base.Trigger, DialogClose = Base.Close, DialogTitle = Base.Title, DialogDescription = Base.Description;

export interface DialogContentProps { size?: "sm" | "md" | "lg"; className?: string; children?: ReactNode; from?: RefObject<Element | null>; onClose?: () => void }
export function DialogContent({ size = "md", className, children, from, onClose }: DialogContentProps) {
  return (
    <Base.Portal>
      <Base.Backdrop className="ub-backdrop" />
      <Base.Viewport className="ub-dialog-viewport">
        <Base.Popup className={cx("ub-dialog", className)} data-size={size} render={<Scoped from={from} />} {...(onClose && closers(onClose))}><KeyboardWatch />{children}</Base.Popup>
      </Base.Viewport>
    </Base.Portal>
  );
}

export interface DialogProps extends OpenProps {
  trigger?: TriggerProp;
  title: string;
  description?: string;
  size?: "sm" | "md" | "lg";
  children?: ReactNode;
  /** Buttons at the foot. In .astro, <Fragment slot="footer">. Anything with data-close closes the dialog. */
  footer?: ReactNode;
  closeLabel?: string;
  className?: string;
}
/** A modal question or form. One island: <Dialog client:visible trigger="Edit filters" title="Filters">…</Dialog>. */
export function Dialog({ trigger, title, description, size, children, footer, closeLabel, className, ...state }: DialogProps) {
  const [open, setOpen] = useOpen(state);
  const from = useRef<HTMLButtonElement>(null);
  return (
    <Base.Root open={!!open} onOpenChange={(next) => setOpen(next)}>
      {trigger && <Base.Trigger ref={from} render={triggerElement(trigger)} />}
      <DialogContent size={size} className={className} from={from} onClose={() => setOpen(false)}>
        <OverlayHead title={title} description={description} as={{ Title: Base.Title, Description: Base.Description }} close={closeButton(Base.Close, closeLabel)} />
        {children != null && <OverlayBody>{children}</OverlayBody>}
        {footer != null && <OverlayFoot>{footer}</OverlayFoot>}
      </DialogContent>
    </Base.Root>
  );
}

/* ------------------------------------------------------------------ *
 * AlertDialog
 * ------------------------------------------------------------------ */

export interface AlertDialogProps extends OpenProps {
  trigger?: TriggerProp;
  /** The question, whole: "Delete this saved view?" */
  title: string;
  /** What will happen. */
  description?: string;
  /** Say the action, not "OK": "Delete view". */
  confirmLabel: string;
  cancelLabel?: string;
  tone?: "default" | "danger";
  onConfirm?: () => void;
  /** For .astro pages: the store with this name goes up by one on each yes. Listen with onShared(). */
  confirmBind?: string;
  children?: ReactNode;
}
/** A yes or no that has to be answered: no ×, and a click outside does nothing. Escape means cancel. */
export function AlertDialog({ trigger, title, description, confirmLabel, cancelLabel = "Cancel", tone = "default", onConfirm, confirmBind, children, ...state }: AlertDialogProps) {
  const [open, setOpen] = useOpen(state);
  const from = useRef<HTMLButtonElement>(null);
  const confirm = () => { onConfirm?.(); if (confirmBind) setShared(confirmBind, (getShared<number>(confirmBind) ?? 0) + 1); };
  return (
    <Alert.Root open={!!open} onOpenChange={(next) => setOpen(next)}>
      {trigger && <Alert.Trigger ref={from} render={triggerElement(trigger)} />}
      <Alert.Portal>
        <Alert.Backdrop className="ub-backdrop" />
        <Alert.Viewport className="ub-dialog-viewport">
          <Alert.Popup className="ub-dialog" data-size="sm" data-alert="" render={<Scoped from={from} />}>
            <KeyboardWatch />
            <OverlayHead title={title} description={description} as={{ Title: Alert.Title, Description: Alert.Description }} />
            {children != null && <OverlayBody>{children}</OverlayBody>}
            <OverlayFoot>
              <Alert.Close render={<Button variant="ghost" />}>{cancelLabel}</Alert.Close>
              <Alert.Close render={<Button variant={tone === "danger" ? "default" : "primary"} data-tone={tone === "danger" ? "danger" : undefined} />} onClick={confirm}>{confirmLabel}</Alert.Close>
            </OverlayFoot>
          </Alert.Popup>
        </Alert.Viewport>
      </Alert.Portal>
    </Alert.Root>
  );
}
/** Change several shared values at once, from data. */
export const applyShared = (set?: Record<string, unknown>) => { if (set) for (const [key, value] of Object.entries(set)) setShared(key, value); };
