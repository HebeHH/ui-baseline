import "ui-baseline/css/overlay.css";
import "ui-baseline/css/scroll.css";
import "ui-baseline/css/text.css";
import "ui-baseline/css/nav.css";
import { Dialog as Base } from "@base-ui/react/dialog";
import { type ComponentPropsWithRef, type ElementType, type MouseEvent, type ReactElement, type ReactNode, type Ref, type RefObject, type FormEvent } from "react";
import { type ButtonSize, type ButtonVariant } from "./button.js";
import type { IconName } from "./icon.js";
/** Open state, the same on every overlay. Use one way: controlled, uncontrolled, or shared through `bind`. */
export interface OpenProps {
    open?: boolean;
    defaultOpen?: boolean;
    onOpenChange?: (open: boolean) => void;
    /** Share it: `setShared(bind, true)` from any script or island opens it. */
    bind?: string;
}
export declare const useOpen: ({ open, defaultOpen, onOpenChange, bind }: OpenProps) => [boolean, (next: boolean) => void];
export interface TriggerSpec {
    label: string;
    icon?: IconName;
    iconEnd?: IconName;
    variant?: ButtonVariant;
    size?: ButtonSize; /** Show only the icon; the label is still read aloud. */
    iconOnly?: boolean;
}
/** The button that opens it: its words, a few settings as data, or (inside React) your own element. */
export type TriggerProp = string | TriggerSpec | ReactElement;
export declare function triggerElement(trigger: TriggerProp, defaults?: Partial<TriggerSpec>): ReactElement;
/**
 * A popup is drawn at the end of <body>, so it would lose a density, mode or
 * look set on a container. This element copies them from where it was opened.
 */
export declare function Scoped({ from, ...props }: ComponentPropsWithRef<"div"> & {
    from?: RefObject<Element | null>;
}): import("react").JSX.Element;
/** Lets plain markup close the overlay it is in: any [data-close], or a <form method="dialog">. */
export declare const closers: (close: () => void) => {
    onClick: (e: MouseEvent) => void;
    onSubmit: (e: FormEvent) => void;
};
/** The quiet words beside a title, or nothing when it would only say the title again ("Development spending" under "Development expenditure"). */
export declare function kindLine(kind: string | undefined, title: string): string | undefined;
export interface PathStep {
    label: string;
    href?: string; /** Selects this item instead of going to a page (DockedSheet with `bind`). */
    value?: string;
}
/** Where this sits: a trail to the thing in the title, which is left off the end so it isn't said twice. */
export declare function OverlayPath({ steps, title, onStep }: {
    steps?: PathStep[];
    title?: string;
    onStep?: (value: string) => void;
}): import("react").JSX.Element | null;
export interface HeadProps {
    title: string;
    /** What sort of thing it is ("Ministry"). Left out when it repeats the title. */
    kind?: string;
    description?: ReactNode;
    path?: PathStep[];
    onStep?: (value: string) => void;
    /** How the title is drawn, so a dialog can register its name. */
    as?: {
        Title?: ElementType;
        Description?: ElementType;
    };
    titleId?: string;
    titleRef?: Ref<HTMLHeadingElement>;
    /** Small icon buttons beside the close button: download, open in full. */
    actions?: ReactNode;
    /** The close button. */
    close?: ReactNode;
}
/** Path, title with its kind beside it, description; actions and close at the top right. The same order everywhere, with one title. */
export declare function OverlayHead({ title, kind, description, path, onStep, as, titleId, titleRef, actions, close }: HeadProps): import("react").JSX.Element;
/**
 * The part that scrolls, with a cue at the edge that hides more. Reachable by keyboard when nothing in it is.
 * Its children are spaced evenly; a sentence with links or bold words in it goes in a <p>.
 */
export declare function OverlayBody({ children, className, ref, ...rest }: ComponentPropsWithRef<"div">): import("react").JSX.Element;
export declare const OverlayFoot: ({ children, className }: {
    children: ReactNode;
    className?: string;
}) => import("react").JSX.Element;
/** Put it in a popup with a fixed place: while that is open, it stays clear of an iPhone's keyboard. */
export declare function KeyboardWatch(): null;
/** Runs when the window passes one of the two widths where layouts fold: a phone being unfolded, a tablet turned. */
export declare function useOnFold(width: 640 | 980, run: (narrow: boolean) => void): void;
/** The × at the top right. Pass the Close part of the overlay it belongs to. */
export declare const closeButton: (Close: ElementType, label?: string) => import("react").JSX.Element;
/** For composing inside React: <DialogRoot><DialogTrigger/><DialogContent>…</DialogContent></DialogRoot>. */
export declare const DialogRoot: <Payload>(props: Base.Root.Props<Payload>) => import("react").JSX.Element, DialogTrigger: Base.Trigger, DialogClose: import("react").ForwardRefExoticComponent<Omit<import("@base-ui/react/alert-dialog").AlertDialogCloseProps, "ref"> & import("react").RefAttributes<HTMLButtonElement>>, DialogTitle: import("react").ForwardRefExoticComponent<Omit<import("@base-ui/react/alert-dialog").AlertDialogTitleProps, "ref"> & import("react").RefAttributes<HTMLHeadingElement>>, DialogDescription: import("react").ForwardRefExoticComponent<Omit<import("@base-ui/react/alert-dialog").AlertDialogDescriptionProps, "ref"> & import("react").RefAttributes<HTMLParagraphElement>>;
export interface DialogContentProps {
    size?: "sm" | "md" | "lg";
    className?: string;
    children?: ReactNode;
    from?: RefObject<Element | null>;
    onClose?: () => void;
}
export declare function DialogContent({ size, className, children, from, onClose }: DialogContentProps): import("react").JSX.Element;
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
export declare function Dialog({ trigger, title, description, size, children, footer, closeLabel, className, ...state }: DialogProps): import("react").JSX.Element;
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
export declare function AlertDialog({ trigger, title, description, confirmLabel, cancelLabel, tone, onConfirm, confirmBind, children, ...state }: AlertDialogProps): import("react").JSX.Element;
/** Change several shared values at once, from data. */
export declare const applyShared: (set?: Record<string, unknown>) => void;
