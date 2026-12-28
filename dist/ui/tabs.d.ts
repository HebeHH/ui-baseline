import "ui-baseline/css/nav.css";
import type { ReactNode } from "react";
import { type ValueProps } from "../state/index.js";
import { type IconName } from "./icon.js";
export interface Tab {
    value: string;
    label: string;
    icon?: IconName; /** A quiet figure after the label. */
    count?: string | number;
    disabled?: boolean;
    content?: ReactNode;
}
export interface TabsProps extends ValueProps<string> {
    tabs: Tab[];
    /** Names the strip for screen readers: "Spending by". */
    label: string;
    orientation?: "horizontal" | "vertical";
    className?: string;
    /** From .astro: <div slot="panel-health"> is the panel of the tab with value "health". */
    [slot: `panel${string}`]: ReactNode;
}
/** Content an .astro page put in a named slot. The server and the browser spell "panel-health" differently, so try both. */
export declare function slotFor(props: object, prefix: string, value: string): ReactNode;
/**
 * Views of the same thing, one at a time. With `bind` and no panels it is a
 * switch other islands listen to. If nothing outside needs to know, use
 * Tabs.astro, which ships almost no JavaScript.
 */
export declare function Tabs({ tabs, label, orientation, className, ...rest }: TabsProps): import("react").JSX.Element;
