import { type ReactNode } from "react";
import { type MenuEntry } from "./dropdown-menu.js";
export interface ContextMenuProps {
    items: MenuEntry[];
    /** What can be right-clicked (or long-pressed). Something in it should take focus, so the menu key works too. */
    children?: ReactNode;
    className?: string;
}
/** Commands on right-click, or by holding a finger down. A shortcut for people who look for one: every command here needs a visible home as well. */
export declare function ContextMenu({ items, children, className }: ContextMenuProps): import("react").JSX.Element;
