import "ui-baseline/css/form.css";
import { type ReactNode } from "react";
import type { Option } from "../lib/match.js";
import { type ValueProps } from "../state/index.js";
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
/** A label, one control, and a hint or error. The control inside picks up its id and description by itself. */
export declare function Field({ label, hint, error, note, id: given, parts, size, className, children }: FieldProps): import("react").JSX.Element;
/** A label over a set of controls (radios, checkboxes, two dates). A real fieldset, so the label is read with each one. */
export declare function Fieldset({ label, labelHidden, hint, error, note, id: given, size, disabled, className, children }: Omit<FieldProps, "label" | "parts"> & {
    label: ReactNode;
    labelHidden?: boolean;
    disabled?: boolean;
}): import("react").JSX.Element;
/** Fields side by side, as many as fit, one column on a phone. */
export declare const FieldGroup: ({ className, children }: {
    className?: string;
    children?: ReactNode;
}) => import("react").JSX.Element;
/** A label on its own, for a control you wire up yourself. */
export declare const Label: ({ htmlFor, note, children }: {
    htmlFor: string;
    note?: ReactNode;
    children: ReactNode;
}) => import("react").JSX.Element;
/**
 * For control authors: works out the id, the description and the accessible
 * name from the control's own props or the Field around it, and `frame` draws
 * the label, hint and error when the control brings its own.
 */
export declare function useControl({ id: given, label, labelHidden, hint, error, size, className }: ControlProps): {
    id: string;
    /** Spread on the element that takes focus. */
    aria: {
        "aria-label": string | undefined;
        "aria-describedby": string | undefined;
        "aria-invalid": true | undefined;
    };
    describedBy: string | undefined;
    /** Spread on the control's own outermost element, after its class: root("ub-input"). */
    root: (base: string) => {
        className: string;
        "data-size": "sm" | "lg" | undefined;
    };
    frame: (control: ReactNode, parts?: boolean) => string | number | bigint | boolean | import("react").JSX.Element | Iterable<ReactNode> | Promise<string | number | bigint | boolean | import("react").ReactPortal | import("react").ReactElement<unknown, string | import("react").JSXElementConstructor<any>> | Iterable<ReactNode> | null | undefined> | null | undefined;
};
/**
 * useValue for anything that can sit in a form: a Reset button puts it back to
 * where it started. `id` is the control's, or that of the set it is in. A
 * control you hold the value of (`value`) is yours to reset.
 */
export declare function useFormValue<T>(id: string, props: ValueProps<T>, fallback: T): [T, (next: T) => void];
/**
 * For text boxes: the page is there to type in before its script is. This hands over what was typed by then, once, so
 * waking up doesn't wipe it. `id` is the box's own.
 */
export declare function useTyped(id: string, take: (text: string, focused: boolean) => void): void;
/** Options may be plain words. */
export declare const asOptions: <T extends Option>(options: ReadonlyArray<T | string>) => T[];
/** Options sorted into their groups, both in the order they were given. */
export declare function grouped<T extends Option>(options: readonly T[]): Array<{
    group?: string;
    options: T[];
}>;
/** A dropdown drawn elsewhere in the page can't inherit density, so it copies its control's. */
export declare const densityOf: (el: Element | null | undefined) => string | undefined;
