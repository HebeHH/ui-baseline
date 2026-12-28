import "ui-baseline/css/avatar.css";
/** "Ministry of Health" → MH, "Hebe" → H. Skips the joining words. */
export declare function initials(name: string): string;
export interface AvatarProps {
    /** Read aloud, and where the initials come from. */
    name: string;
    src?: string;
    /** round: a person. square: an organisation. emblem: a crest or logo, shown whole. flag: 3 to 2. */
    shape?: "round" | "square" | "emblem" | "flag";
    size?: "sm" | "md" | "lg";
    /** A chart colour behind the initials, counting from 0, when the same colour stands for it in a chart. */
    series?: number;
    /** The name is already written beside it. */
    decorative?: boolean;
    className?: string;
}
/** A picture over initials: if the picture fails to load, the initials are what is left. (On a page with no islands use Avatar.astro, which watches for that itself.) */
export declare function Avatar({ name, src, shape, size, series, decorative, className }: AvatarProps): import("react").JSX.Element;
export interface AvatarGroupProps {
    people: AvatarProps[]; /** Show this many, then "+3 more". */
    max?: number;
    size?: AvatarProps["size"];
    label?: string;
    className?: string;
}
export declare function AvatarGroup({ people, max, size, label, className }: AvatarGroupProps): import("react").JSX.Element;
