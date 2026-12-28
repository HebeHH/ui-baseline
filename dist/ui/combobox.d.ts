import "ui-baseline/css/form.css";
import "ui-baseline/css/combobox.css";
import "ui-baseline/css/scroll.css";
import { type RefObject } from "react";
import { type Option } from "../lib/match.js";
import type { ValueProps } from "../state/index.js";
import { type ControlProps } from "./field.js";
/** The label with the part that was typed marked. */
export declare function Marked({ text, query }: {
    text: string;
    query: string;
}): import("react").JSX.Element;
/** Left edges in line; right edges in line when that runs off the screen; the middle ground when neither fits. */
export declare function dropX(control: {
    left: number;
    right: number;
}, width: number, screen: number): number;
/**
 * Hangs a dropdown on its control while focus stays in the control. The
 * dropdown stays where it is in the page, so it keeps its density, but is
 * drawn in the browser's top layer, so nothing can clip or cover it.
 * Give the dropdown popover="manual" and data-anchored.
 */
export declare function useAnchored(open: boolean, control: RefObject<HTMLElement | null>, drop: RefObject<HTMLElement | null>): void;
/** Scrolls only the list, never the page, just enough to show a row. */
export declare function reveal(list: HTMLElement | null, row: Element | null | undefined): void;
/** True only when the pointer itself moved, not when a row slid under it. */
export declare function usePointerMoved(): (e: {
    clientX: number;
    clientY: number;
}) => boolean;
/** A key that focuses something from anywhere on the page, except while typing. */
export declare function useShortcut(key: string | undefined, run: () => void): void;
export interface ComboboxOption extends Option {
    /** A second, quieter line: a path, a parent. */
    description?: string;
}
export interface ComboboxProps extends ControlProps, ValueProps<string> {
    label: string;
    options: Array<ComboboxOption | string>;
    /**
     * "choose" holds its value and shows it in the box, like a select you can type in.
     * "jump" goes to one thing: the list waits for typing, and the box clears after a pick.
     */
    mode?: "choose" | "jump";
    /** Rows drawn at most; the foot says how many more there are. */
    limit?: number;
    /** A key that focuses the box from anywhere, usually "/". */
    shortcut?: string;
    /** Go to a page on picking: "/ministries/{value}/". */
    href?: string;
    placeholder?: string;
    /** Every pick, even of the same thing twice. */
    onSelect?: (option: ComboboxOption) => void;
}
/** Finds one thing by name, by its quiet keywords, or by part of either. */
export declare function Combobox(props: ComboboxProps): string | number | bigint | boolean | import("react").JSX.Element | Iterable<import("react").ReactNode> | Promise<string | number | bigint | boolean | import("react").ReactPortal | import("react").ReactElement<unknown, string | import("react").JSXElementConstructor<any>> | Iterable<import("react").ReactNode> | null | undefined> | null | undefined;
