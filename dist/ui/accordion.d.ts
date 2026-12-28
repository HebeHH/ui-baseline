import "ui-baseline/css/accordion.css";
import { Accordion as Base } from "@base-ui/react/accordion";
import type { ReactNode } from "react";
import { type ValueProps } from "../state/index.js";
export interface AccordionEntry {
    value: string;
    title: string; /** A quiet figure or note at the end of the row. */
    hint?: string;
    disabled?: boolean;
    content?: ReactNode;
}
export interface AccordionProps extends ValueProps<string[]> {
    items: AccordionEntry[];
    /** Let several be open at once. */
    multiple?: boolean;
    /** The heading level each title gets, to keep the page's outline right. */
    level?: 2 | 3 | 4;
    className?: string;
    /** From .astro: <div slot="panel-health"> is what opens under the entry with value "health". */
    [slot: `panel${string}`]: ReactNode;
}
/** Sections that open in place, with the open ones as a value you can set or share. For plain reading, use Accordion.astro: no JavaScript, and it can be searched. */
export declare function Accordion({ items, multiple, level, className, ...rest }: AccordionProps): import("react").JSX.Element;
export declare const AccordionRoot: <Value = any>(props: Base.Root.Props<Value>) => import("react").JSX.Element, AccordionItem: import("react").ForwardRefExoticComponent<Omit<import("@base-ui/react/accordion").AccordionItemProps, "ref"> & import("react").RefAttributes<HTMLDivElement>>, AccordionTrigger: import("react").ForwardRefExoticComponent<Omit<import("@base-ui/react/accordion").AccordionTriggerProps, "ref"> & import("react").RefAttributes<HTMLElement>>, AccordionPanel: import("react").ForwardRefExoticComponent<Omit<import("@base-ui/react/accordion").AccordionPanelProps, "ref"> & import("react").RefAttributes<HTMLDivElement>>;
