import { ContextMenu as Base } from "@base-ui/react/context-menu";
import { useRef, type ReactNode } from "react";
import { cx } from "../lib/cx.js";
import { MenuEntries, MenuPopup, type MenuEntry } from "./dropdown-menu.js";

export interface ContextMenuProps {
  items: MenuEntry[];
  /** What can be right-clicked (or long-pressed). Something in it should take focus, so the menu key works too. */
  children?: ReactNode;
  className?: string;
}
/** Commands on right-click, or by holding a finger down. A shortcut for people who look for one: every command here needs a visible home as well. */
export function ContextMenu({ items, children, className }: ContextMenuProps) {
  const from = useRef<HTMLDivElement>(null);
  return (
    <Base.Root>
      <Base.Trigger ref={from} className={cx("ub-context-area", className)}>{children}</Base.Trigger>
      <MenuPopup from={from} context><MenuEntries items={items} /></MenuPopup>
    </Base.Root>
  );
}
