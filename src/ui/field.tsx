import "ui-baseline/css/form.css";
import { createContext, useContext, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { cx } from "../lib/cx.js";
import type { Option } from "../lib/match.js";
import { useValue, type ValueProps } from "../state/index.js";

export type ControlSize = "sm" | "md" | "lg";

/** What every control takes to name and explain itself. */
export interface ControlProps {
  id?: string;
  /** Drawn above the control and tied to it. Leave it out inside a Field, which already has one. */
  label?: string;
  /** Keep the label for screen readers only: toolbars, and boxes that say what they are when empty. */
  labelHidden?: boolean;
  hint?: string;
  /** Says what to do about it, and turns the box's border. Replaces the hint. */
  error?: string;
  size?: ControlSize;
  disabled?: boolean;
  /** For a plain form post. */
  name?: string;
  className?: string;
}

interface FieldState { id: string; labelId: string; describedBy?: string; invalid: boolean; size?: ControlSize }
// only reaches controls in the same island; across islands use ids or give the control its own label
const FieldContext = createContext<FieldState | null>(null);

export interface FieldProps {
  label?: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  /** A quiet word at the end of the label line, such as "Optional". */
  note?: ReactNode;
  /** The control's id. Made up if you leave it out. */
  id?: string;
  /** The control is a set of parts that name themselves (a slider, a toggle group), so the label is only drawn. */
  parts?: boolean;
  size?: ControlSize;
  className?: string;
  children?: ReactNode;
}

const messages = (id: string, hint: ReactNode, error: ReactNode) =>
  error ? <p className="ub-field-error" id={`${id}-error`}>{error}</p> : hint ? <p className="ub-field-hint" id={`${id}-hint`}>{hint}</p> : null;
const describe = (id: string, hint: ReactNode, error: ReactNode) => (error ? `${id}-error` : hint ? `${id}-hint` : undefined);

/** A label, one control, and a hint or error. The control inside picks up its id and description by itself. */
export function Field({ label, hint, error, note, id: given, parts, size, className, children }: FieldProps) {
  const own = useId(), id = given ?? own;
  const Tag = parts ? "span" : "label";
  const state: FieldState = { id, labelId: `${id}-label`, describedBy: describe(id, hint, error), invalid: !!error, size };
  return (
    <div className={cx("ub-field", className)} data-size={size} data-invalid={error ? "" : undefined}>
      {label && <Tag className="ub-field-label" id={state.labelId} {...(parts ? {} : { htmlFor: id })}>{label}{note && <span className="ub-field-note">{note}</span>}</Tag>}
      <FieldContext value={state}>{children}</FieldContext>
      {messages(id, hint, error)}
    </div>
  );
}

/** A label over a set of controls (radios, checkboxes, two dates). A real fieldset, so the label is read with each one. */
export function Fieldset({ label, labelHidden, hint, error, note, id: given, size, disabled, className, children }: Omit<FieldProps, "label" | "parts"> & { label: ReactNode; labelHidden?: boolean; disabled?: boolean }) {
  const own = useId(), id = given ?? own;
  return (
    <fieldset className={cx("ub-field", className)} id={id} data-size={size} disabled={disabled} data-invalid={error ? "" : undefined} aria-describedby={describe(id, hint, error)}>
      <legend className={labelHidden ? "ub-sr-only" : "ub-field-label"}>{label}{note && <span className="ub-field-note">{note}</span>}</legend>
      <FieldContext value={null}>{children}</FieldContext>
      {messages(id, hint, error)}
    </fieldset>
  );
}

/** Fields side by side, as many as fit, one column on a phone. */
export const FieldGroup = ({ className, children }: { className?: string; children?: ReactNode }) => <div className={cx("ub-field-group", className)}>{children}</div>;

/** A label on its own, for a control you wire up yourself. */
export const Label = ({ htmlFor, note, children }: { htmlFor: string; note?: ReactNode; children: ReactNode }) =>
  <label className="ub-field-label" htmlFor={htmlFor}>{children}{note && <span className="ub-field-note">{note}</span>}</label>;

/**
 * For control authors: works out the id, the description and the accessible
 * name from the control's own props or the Field around it, and `frame` draws
 * the label, hint and error when the control brings its own.
 */
export function useControl({ id: given, label, labelHidden, hint, error, size, className }: ControlProps) {
  const field = useContext(FieldContext), own = useId();
  const id = given ?? field?.id ?? own;
  const framed = !!((label && !labelHidden) || hint || error);
  const describedBy = describe(id, hint, error) ?? field?.describedBy;
  const invalid = !!error || !!field?.invalid;
  return {
    id,
    /** Spread on the element that takes focus. */
    aria: { "aria-label": label && labelHidden ? label : undefined, "aria-describedby": describedBy, "aria-invalid": invalid || undefined },
    describedBy,
    /** Spread on the control's own outermost element, after its class: root("ub-input"). */
    root: (base: string) => ({ className: cx(base, !framed && className), "data-size": framed || size === "md" ? undefined : size }),
    frame: (control: ReactNode, parts?: boolean) => (framed ? <Field parts={parts} id={id} label={labelHidden ? undefined : label} hint={hint} error={error} size={size === "md" ? undefined : size} className={className}>{control}</Field> : control),
  };
}

/**
 * useValue for anything that can sit in a form: a Reset button puts it back to
 * where it started. `id` is the control's, or that of the set it is in. A
 * control you hold the value of (`value`) is yours to reset.
 */
export function useFormValue<T>(id: string, props: ValueProps<T>, fallback: T): [T, (next: T) => void] {
  const [value, set] = useValue(props, fallback);
  const back = useRef(() => {});
  back.current = () => {
    if (props.value !== undefined) return;
    const start = props.defaultValue ?? fallback, el = document.getElementById(id);
    set(start);
    // the browser's own reset goes to the first option, and React sees no change to correct
    if (el instanceof HTMLSelectElement) el.value = String(start);
  };
  useEffect(() => {
    // after the browser has done its own reset, which would undo ours
    const on = (e: Event) => { const el = document.getElementById(id); if (!e.defaultPrevented && el && (e.target as Element).contains(el)) setTimeout(() => back.current()); };
    document.addEventListener("reset", on);
    return () => document.removeEventListener("reset", on);
  }, [id]);
  return [value, set];
}

/** What a reader has put in a text box that React hasn't taken over yet: the server's text is still its default. */
function typedIn(id: string): string | null {
  if (typeof document === "undefined") return null;
  const el = document.getElementById(id);
  if (!(el instanceof HTMLTextAreaElement || (el instanceof HTMLInputElement && !/^(?:checkbox|radio|range|color|file|hidden)$/.test(el.type)))) return null;
  // a half-typed date or number reads as empty, so there is nothing to keep
  return el.value === el.defaultValue || (!el.value && /^(?:number|date|time|month|week|datetime-local)$/.test(el.type)) ? null : el.value;
}
/**
 * For text boxes: the page is there to type in before its script is. This hands over what was typed by then, once, so
 * waking up doesn't wipe it. `id` is the box's own.
 */
export function useTyped(id: string, take: (text: string, focused: boolean) => void) {
  // read while drawing as well as after: React puts a textarea's first text back in between
  const [early] = useState(() => typedIn(id));
  const latest = useRef(take);
  latest.current = take;
  useLayoutEffect(() => {
    const text = typedIn(id) ?? early;
    if (text !== null) latest.current(text, document.activeElement?.id === id);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
}

/** Options may be plain words. */
export const asOptions = <T extends Option>(options: ReadonlyArray<T | string>): T[] =>
  options.map((o) => (typeof o === "string" ? ({ value: o, label: o } as T) : o));

/** Options sorted into their groups, both in the order they were given. */
export function grouped<T extends Option>(options: readonly T[]): Array<{ group?: string; options: T[] }> {
  const out: Array<{ group?: string; options: T[] }> = [];
  for (const o of options) {
    const at = out.find((g) => g.group === o.group);
    if (at) at.options.push(o); else out.push({ group: o.group, options: [o] });
  }
  return out;
}

/** A dropdown drawn elsewhere in the page can't inherit density, so it copies its control's. */
export const densityOf = (el: Element | null | undefined) => el?.closest<HTMLElement>("[data-density]")?.dataset.density;
