/**
 * The one place charts get their colours and fonts.
 *
 * SVG charts: use series(i) / fill(i), which return "var(--color-series-N)".
 * They follow look and mode changes with no JavaScript, and render on the server.
 *
 * Canvas or library charts, which need real colour strings: call resolved()
 * in the browser, and onThemeChange(redraw) to redraw when look or mode changes.
 */
export const SERIES_COUNT = 8;
const slot = (i: number) => ((i % SERIES_COUNT) + SERIES_COUNT) % SERIES_COUNT + 1;
/** Lines, dots, thin bars and swatches: 3:1 or better on every ground. */
export const series = (i: number) => `var(--color-series-${slot(i)})`;
/** Large filled areas that carry an ink edge or a label: brighter. Put --color-on-fill text on it. */
export const fill = (i: number) => `var(--color-fill-${slot(i)})`;

const ROLES = ["ink", "ink-muted", "rule", "rule-strong", "surface", "ground", "accent", "chart-grid", "chart-axis", "chart-label", "chart-context", "up", "down", "diverge-neg", "diverge-mid", "diverge-pos"] as const;
export type ChartRole = (typeof ROLES)[number];
export interface ResolvedTheme { series: string[]; fill: string[]; color: Record<ChartRole, string>; font: { ui: string; data: string; display: string }; lineWidth: number }

/** Concrete values. light-dark() only resolves on a real property, so colours are read through a probe element. */
export function resolved(root: HTMLElement = document.documentElement): ResolvedTheme {
  const probe = document.createElement("span");
  probe.style.display = "none";
  root.append(probe);
  const read = (name: string) => { probe.style.color = `var(${name})`; return getComputedStyle(probe).color; };
  const cs = getComputedStyle(root);
  const out: ResolvedTheme = {
    series: Array.from({ length: SERIES_COUNT }, (_, i) => read(`--color-series-${i + 1}`)),
    fill: Array.from({ length: SERIES_COUNT }, (_, i) => read(`--color-fill-${i + 1}`)),
    color: Object.fromEntries(ROLES.map((r) => [r, read(`--color-${r}`)])) as Record<ChartRole, string>,
    font: { ui: cs.getPropertyValue("--font-ui").trim(), data: cs.getPropertyValue("--font-data").trim(), display: cs.getPropertyValue("--font-display").trim() },
    lineWidth: parseFloat(cs.getPropertyValue("--chart-line-width")) || 2,
  };
  probe.remove();
  return out;
}

/** Calls back when the look or the mode changes. Returns the unsubscribe function. */
export function onThemeChange(callback: () => void): () => void {
  const mo = new MutationObserver(callback);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-mode", "data-look", "data-theme"] });
  const mq = matchMedia("(prefers-color-scheme: dark)");
  mq.addEventListener("change", callback);
  return () => { mo.disconnect(); mq.removeEventListener("change", callback); };
}
