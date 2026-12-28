import "ui-baseline/css/overlay.css";
import "ui-baseline/css/menu.css";
import "ui-baseline/css/scroll.css";
import { Menu as Base } from "@base-ui/react/menu";
import { type ReactNode, type RefObject } from "react";
import { type ValueProps } from "../state/index.js";
import { type OpenProps, type TriggerProp } from "./dialog.js";
import { type IconName } from "./icon.js";
import { type PlaceProps } from "./popover.js";
export interface MenuCommand {
    type?: "item";
    label: string;
    /** A second, quieter line. */
    note?: string;
    icon?: IconName;
    /** Shown at the end of the row. It only tells; the page has to listen for the keys itself. */
    shortcut?: string;
    /** Goes somewhere. */
    href?: string;
    /** Changes shared state: { "budget.view": "table" }. This is how a menu in an .astro page does something. */
    set?: Record<string, unknown>;
    onSelect?: () => void;
    tone?: "danger";
    disabled?: boolean;
}
/** On or off. Stays open when pressed, so several can be changed at once. */
export interface MenuCheckbox extends ValueProps<boolean> {
    type: "checkbox";
    label: string;
    note?: string;
    disabled?: boolean;
}
/** One of several. */
export interface MenuRadio extends ValueProps<string> {
    type: "radio";
    label?: string;
    options: {
        value: string;
        label: string;
        note?: string;
        disabled?: boolean;
    }[];
}
export interface MenuGroup {
    type: "group";
    label: string;
    items: MenuEntry[];
}
export interface MenuSubmenu {
    type: "submenu";
    label: string;
    icon?: IconName;
    disabled?: boolean;
    items: MenuEntry[];
}
export type MenuEntry = MenuCommand | MenuCheckbox | MenuRadio | MenuGroup | MenuSubmenu | {
    type: "separator";
};
/** Rows from data. DropdownMenu and ContextMenu both draw theirs with this. */
export declare function MenuEntries({ items, lead }: {
    items: MenuEntry[];
    lead?: boolean;
}): import("react").JSX.Element;
export interface MenuPopupProps extends PlaceProps {
    children?: ReactNode;
    className?: string;
    from?: RefObject<Element | null>;
    nested?: boolean;
    context?: boolean;
}
/** The box the rows sit in. */
export declare function MenuPopup({ children, className, from, nested, context, side, align, arrow }: MenuPopupProps): import("react").JSX.Element;
export declare const MenuRoot: typeof Base.Root, MenuTrigger: Base.Trigger, MenuItem: import("react").ForwardRefExoticComponent<Omit<import("@base-ui/react/menu").MenuItemProps, "ref"> & import("react").RefAttributes<HTMLElement>>, MenuSeparator: import("react").ForwardRefExoticComponent<Omit<import("@base-ui/react").SeparatorProps, "ref"> & import("react").RefAttributes<HTMLDivElement>>;
export interface DropdownMenuProps extends OpenProps, Omit<PlaceProps, "arrow"> {
    trigger: TriggerProp;
    items: MenuEntry[];
    className?: string;
}
/** A button with a list of commands. For choosing a value in a form, use Select instead. */
export declare function DropdownMenu({ trigger, items, side, align, className, ...state }: DropdownMenuProps): import("react").JSX.Element;
