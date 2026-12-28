import "ui-baseline/css/overlay.css";
import { type ReactNode } from "react";
import { type ValueProps } from "../state/index.js";
import { type OpenProps, type PathStep, type TriggerProp } from "./dialog.js";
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
export declare function Sheet({ trigger, title, kind, description, actions, path, side, size, swipe, accent, children, footer, closeLabel, className, ...state }: SheetProps): import("react").JSX.Element;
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
/**
 * A panel that shares the width with a chart and leaves it usable.
 * Put both in <div class="ub-docked">. Give the island client:load or
 * client:idle: it starts hidden, so client:visible would never wake it.
 */
export declare function DockedSheet({ items, path, title, kind, accent, children, actions, footer, stay, closeLabel, className, ...value }: DockedSheetProps): import("react").JSX.Element;
