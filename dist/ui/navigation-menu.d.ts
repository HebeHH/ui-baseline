import "ui-baseline/css/nav.css";
export interface NavLink {
    label: string;
    href: string; /** What is there, in a line. */
    note?: string;
}
export interface NavEntry {
    label: string;
    /** A plain link. Leave it out when there is a panel. */
    href?: string;
    links?: NavLink[];
    columns?: 1 | 2;
    /** One thing worth pointing at, beside the links. */
    feature?: {
        title: string;
        text: string;
        href: string;
        action: string;
    };
}
export interface NavigationMenuProps {
    items: NavEntry[];
    label?: string;
    /** The page being shown, such as Astro.url.pathname. Marks its link, and the entry it is under. */
    currentHref?: string;
    /** Under 980px, one Menu button that opens a sheet. Default true. */
    collapse?: boolean;
    className?: string;
}
/** The site's main navigation, with panels that say what is behind each part. */
export declare function NavigationMenu({ items, label, currentHref, collapse, className }: NavigationMenuProps): import("react").JSX.Element;
