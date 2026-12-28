/**
 * The one place charts get their colours and fonts.
 *
 * SVG charts: use series(i) / fill(i), which return "var(--color-series-N)".
 * They follow look and mode changes with no JavaScript, and render on the server.
 *
 * Canvas or library charts, which need real colour strings: call resolved()
 * in the browser, and onThemeChange(redraw) to redraw when look or mode changes.
 */
export declare const SERIES_COUNT = 8;
/** Lines, dots, thin bars and swatches: 3:1 or better on every ground. */
export declare const series: (i: number) => string;
/** Large filled areas that carry an ink edge or a label: brighter. Put --color-on-fill text on it. */
export declare const fill: (i: number) => string;
declare const ROLES: readonly ["ink", "ink-muted", "rule", "rule-strong", "surface", "ground", "accent", "chart-grid", "chart-axis", "chart-label", "chart-context", "up", "down", "diverge-neg", "diverge-mid", "diverge-pos"];
export type ChartRole = (typeof ROLES)[number];
export interface ResolvedTheme {
    series: string[];
    fill: string[];
    color: Record<ChartRole, string>;
    font: {
        ui: string;
        data: string;
        display: string;
    };
    lineWidth: number;
}
/** Concrete values. light-dark() only resolves on a real property, so colours are read through a probe element. */
export declare function resolved(root?: HTMLElement): ResolvedTheme;
/** Calls back when the look or the mode changes. Returns the unsubscribe function. */
export declare function onThemeChange(callback: () => void): () => void;
export {};
