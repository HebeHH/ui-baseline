import "ui-baseline/css/sidebar.css";
import "ui-baseline/css/scroll.css";
import { type ReactNode } from "react";
import { type ValueProps } from "../state/index.js";
import { type IconName } from "./icon.js";
export interface SidebarLink {
    label: string;
    href: string;
    icon: IconName;
    count?: string | number; /** Pages under this one; shown while it or one of them is current. */
    links?: {
        label: string;
        href: string;
    }[];
}
export interface SidebarGroup {
    title?: string;
    links: SidebarLink[];
}
/** Its value is whether it is folded to icons. Give it bind and persist="local" to remember that. */
export interface SidebarProps extends ValueProps<boolean> {
    title: string;
    href?: string;
    groups: SidebarGroup[];
    /** The page being shown, such as Astro.url.pathname. */
    currentHref?: string;
    footer?: ReactNode;
    className?: string;
}
/** A tool's own navigation. Put it and the page's <main> in <div class="ub-with-sidebar">. */
export declare function Sidebar({ title, href, groups, currentHref, footer, className, ...value }: SidebarProps): import("react").JSX.Element;
