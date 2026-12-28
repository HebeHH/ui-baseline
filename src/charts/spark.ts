import { pct, px } from "./geometry.js";

/** The shape of a sparkline, shared by the React and Astro versions. */
export function spark(values: (number | null)[], { height = 28, zero = false, pad = 4 }: { height?: number; zero?: boolean; pad?: number } = {}) {
  const real = values.filter((v) => v !== null), lo = Math.min(...real, ...(zero ? [0] : [])), hi = Math.max(...real, ...(zero ? [0] : []));
  const y = (v: number) => px(hi === lo ? height / 2 : height - pad - ((v - lo) / (hi - lo)) * (height - 2 * pad));
  const x = (i: number) => (values.length < 2 ? 0.5 : i / (values.length - 1));
  let d = "", pen = false;
  values.forEach((v, i) => { if (v === null) { pen = false; return; } d += `${pen ? "L" : "M"}${px(x(i) * 1000)} ${y(v)}`; pen = true; });
  const n = values.findLastIndex((v) => v !== null);
  return { d, viewBox: `0 0 1000 ${height}`, height, end: n < 0 ? null : { cx: pct(x(n)), cy: y(values[n]!) }, y, x };
}
/** "From 12 to 18", for people who can't see the line. */
export const sparkText = (values: (number | null)[], label: string, fmt: (v: number) => string): string => {
  const real = values.filter((v) => v !== null);
  return real.length ? `${label}: from ${fmt(real[0]!)} to ${fmt(real.at(-1)!)}` : `${label}: no figures`;
};
