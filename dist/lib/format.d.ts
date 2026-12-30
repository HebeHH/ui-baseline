export declare const setLocale: (tag: string) => void;
declare const UNIT: {
    readonly bn: 1000000000;
    readonly m: 1000000;
    readonly k: 1000;
    readonly "": 1;
};
export type Unit = keyof typeof UNIT;
export interface MoneyOptions {
    /** "S$", "NZ$", "€". Default "$". */
    symbol?: string;
    /** The unit the value is already in. Default "bn". */
    unit?: Unit;
    /** Keep more digits, for panels and tables. */
    exact?: boolean;
}
/** S$22.5bn, S$480m, S$9.5m, S$750k: two or three significant figures. */
export declare function money(value: number | null | undefined, opts?: MoneyOptions): string;
/** 16%, 9.4%, <0.1%, 0%, or – when the whole is 0. */
export declare function share(part: number, whole: number): string;
/** "1 programme", "12 programmes". */
export declare const count: (n: number, noun: string, plural?: string) => string;
/** A plain number in the site's locale. */
export declare const number: (v: number, digits?: number) => string;
/** +2.4%, −0.8%, 0%: a change with its sign. */
export declare const change: (ratio: number, digits?: number) => string;
/** A time of day from minutes after midnight: 8:52am, 6pm, noon, midnight. Past 24 hours it wraps. */
export declare const clock: (minutes: number) => string;
/** A length of time, always in the same words: 45 s, 1 min 15 s, 14 min, 1 h 10 min, 2 days 3 h. Two units at most; no seconds from ten minutes up. */
export declare function duration(value: number, unit?: "s" | "min" | "h"): string;
/** Serialisable formatter names, so an .astro page can pass one to an island (functions can't cross). */
export type FormatSpec = {
    kind: "money";
    symbol?: string;
    unit?: Unit;
    exact?: boolean;
} | {
    kind: "percent";
    digits?: number;
} | {
    kind: "number";
    digits?: number;
    suffix?: string;
    prefix?: string;
} | {
    kind: "year";
}
/** The value is minutes after midnight. */
 | {
    kind: "clock";
} | {
    kind: "duration";
    unit?: "s" | "min" | "h";
};
export declare function formatter(spec?: FormatSpec): (v: number) => string;
export {};
