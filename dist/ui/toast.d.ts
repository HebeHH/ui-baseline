import "ui-baseline/css/overlay.css";
export type ToastTone = "info" | "success" | "warning" | "error";
export interface ToastOptions {
    /** Send the same id again to change a toast that is still up. */
    id?: string;
    /** What happened, in a few words: "CSV downloaded". */
    title: string;
    description?: string;
    tone?: ToastTone;
    /** Milliseconds. 0 stays until closed. Errors stay; toasts with an action get longer to be pressed. */
    timeout?: number;
    /** One thing to do about it: go somewhere, change shared state, or run a function. */
    action?: {
        label: string;
        href?: string;
        set?: Record<string, unknown>;
        onClick?: () => void;
    };
}
/** Show a brief message. Returns its id. */
export declare function toast(message: string | ToastOptions): string;
export declare namespace toast {
    var close: (id: string) => void;
}
export interface ToasterProps {
    position?: "bottom-start" | "bottom-end" | "bottom" | "top"; /** How many show at once. */
    limit?: number;
    timeout?: number;
}
/** Put one on the page, with client:idle. It draws every toast. */
export declare function Toaster({ position, limit, timeout }: ToasterProps): import("react").JSX.Element;
