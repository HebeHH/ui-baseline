/** The shape of a sparkline, shared by the React and Astro versions. */
export declare function spark(values: (number | null)[], { height, zero, pad }?: {
    height?: number;
    zero?: boolean;
    pad?: number;
}): {
    d: string;
    viewBox: string;
    height: number;
    end: {
        cx: string;
        cy: number;
    } | null;
    y: (v: number) => number;
    x: (i: number) => number;
};
/** "From 12 to 18", for people who can't see the line. */
export declare const sparkText: (values: (number | null)[], label: string, fmt: (v: number) => string) => string;
