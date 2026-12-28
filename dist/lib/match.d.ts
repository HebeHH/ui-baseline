/**
 * The one way every search box ranks and marks matches. Shared by the
 * multiselect, the combobox and the command palette.
 *
 * Ranking: exact label, label starts with it, exact keyword, a word starts
 * with it, a keyword starts with it, label contains it, a keyword contains it.
 * Keywords are the quiet search strings (ISO codes, other names, a parent's name).
 */
export interface Option {
    value: string;
    label: string;
    /** Searchable but never shown: "NZ", "Aotearoa". */
    keywords?: string[];
    /** Shown quietly after the label. */
    hint?: string;
    /** Heading this option sits under. */
    group?: string;
    disabled?: boolean;
}
export declare const norm: (s: string) => string;
/** 0 best … 5 worst, -1 no match. */
export declare function score(option: Pick<Option, "label" | "keywords">, query: string): number;
/** Options that match, best first; ties keep their given order. An empty query returns them all. */
export declare function search<T extends Pick<Option, "label" | "keywords">>(options: readonly T[], query: string): T[];
/** Splits text into [before, match, after] for a <mark>; match is "" when the hit was on a keyword. */
export declare function markParts(text: string, query: string): [string, string, string];
