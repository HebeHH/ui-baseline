import "ui-baseline/css/item.css";
import type { HTMLAttributes, ReactNode } from "react";
export interface ItemProps extends Omit<HTMLAttributes<HTMLElement>, "title"> {
    title: ReactNode;
    description?: ReactNode;
    /** Left: an icon, an avatar, a swatch, a thumbnail. */
    media?: ReactNode;
    /** Right, in figures: an amount, a date, a size. Drops under the text when the row is narrow. */
    meta?: ReactNode;
    /** Far right: buttons. */
    actions?: ReactNode;
    /** Makes the whole row a link, named by its title. */
    href?: string;
    /** The one you are on. */
    current?: boolean;
    size?: "sm" | "md";
    variant?: "plain" | "boxed";
    /** li inside an ItemGroup, div on its own. */
    as?: "li" | "div";
}
/** One row that stands for one thing: a ministry, a file, a source. */
export declare function Item({ title, description, media, meta, actions, href, current, size, variant, as: Tag, className, children, ...rest }: ItemProps): import("react").JSX.Element;
export interface ItemGroupProps extends HTMLAttributes<HTMLUListElement> {
    items?: Omit<ItemProps, "as">[];
    /** No line above the first row, for a group straight under a SectionLabel. */
    flush?: boolean;
}
export declare function ItemGroup({ items, flush, className, children, ...rest }: ItemGroupProps): import("react").JSX.Element;
