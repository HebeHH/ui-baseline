// node scripts/palette-report.mjs
// For each look and mode: the chart series in OKLCH (are they even?) and the
// contrast of the text/background pairs the primitives actually use.
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { readTokens, resolve, hexToRgb, contrast, oklch } from "./tokens-lib.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const base = readTokens(join(here, "../src/tokens/base.css"));
const PAIRS = [
  ["--color-ink", "--color-ground", 4.5], ["--color-ink-muted", "--color-ground", 4.5], ["--color-ink-faint", "--color-ground", 4.5],
  ["--color-ink-faint", "--color-surface", 4.5], ["--color-ink-muted", "--color-surface-sunk", 4.5],
  ["--color-accent-text", "--color-ground", 4.5], ["--color-accent-2", "--color-ground", 4.5], ["--color-link", "--color-surface", 4.5],
  ["--color-on-accent", "--color-accent", 4.5], ["--color-on-masthead", "--color-masthead", 4.5], ["--color-on-masthead-muted", "--color-masthead", 4.5],
  ["--color-on-hero", "--color-hero", 4.5], ["--color-on-hero-action", "--color-hero-action", 4.5],
  ["--color-on-feature", "--color-feature", 4.5], ["--color-on-feature-figure", "--color-feature-figure|--color-feature", 3],
  ["--color-up", "--color-surface", 4.5], ["--color-down", "--color-surface", 4.5], ["--color-warn", "--color-surface", 4.5],
  ["--color-control-edge", "--color-ground", 3], ["--color-control-edge", "--color-surface", 3], ["--color-control-edge", "--color-overlay", 3], ["--color-ink", "--color-overlay", 4.5], ["--color-ink-muted", "--color-overlay", 4.5], ["--color-ink-faint", "--color-overlay", 4.5], ["--color-focus", "--color-ground", 3], ["--color-rule-strong", "--color-ground", 3], ["--color-accent", "--color-ground", 1],
  ["--color-ink", "--color-panel", 4.5], ["--color-ink-muted", "--color-panel", 4.5], ["--color-ink-faint", "--color-panel", 4.5], ["--color-link", "--color-panel", 4.5],
  ["--color-ink-muted", "--color-panel-sunk", 4.5], ["--color-panel-edge", "--color-panel", 3],
];
let fails = 0;
for (const look of ["linocut", "halftone"]) {
  const t = { ...base, ...readTokens(join(here, `../src/tokens/${look}.css`)) };
  for (const mode of ["light", "dark"]) {
    console.log(`\n${look} / ${mode}`);
    const series = [];
    for (let i = 1; i <= 8; i++) {
      const rgb = hexToRgb(resolve(`--color-series-${i}`, t, mode));
      const o = oklch(rgb);
      series.push(o);
    }
    const Ls = series.map(s => s.L), Cs = series.map(s => s.C);
    console.log(`  series L ${Math.min(...Ls).toFixed(1)}–${Math.max(...Ls).toFixed(1)}  C ${Math.min(...Cs).toFixed(3)}–${Math.max(...Cs).toFixed(3)}  hues ${series.map(s => s.h.toFixed(0)).join(" ")}`);
    const ground = hexToRgb(resolve("--color-surface", t, mode));
    const panelStep = contrast(hexToRgb(resolve("--color-panel", t, mode)), hexToRgb(resolve("--color-ground", t, mode)));
    console.log(`  side panel vs chart ground: ${panelStep.toFixed(2)}:1 (a step in tone, not a text pair)`);
    console.log(`  series vs surface: ${series.map((_, i) => contrast(hexToRgb(resolve(`--color-series-${i + 1}`, t, mode)), ground).toFixed(2)).join(" ")}`);
    const pairs = [...PAIRS];
    for (let i = 1; i <= 8; i++) pairs.push([`--color-series-${i}`, "--color-ground", 3], [`--color-series-${i}`, "--color-surface", 3], ["--color-on-fill", `--color-fill-${i}`, 4.5]);
    for (const [fg, bg, min] of pairs) {
      // a background written a|b means "a, or b where a is transparent"; ground is the last resort
      let bgv = "transparent";
      for (const n of [...bg.split("|"), "--color-ground"]) { bgv = resolve(n, t, mode); if (bgv !== "transparent") break; }
      const a = hexToRgb(resolve(fg, t, mode) ?? ""), b = hexToRgb(bgv ?? "");
      if (!a || !b) continue;
      const c = contrast(a, b);
      const bad = c < min;
      if (bad) fails++;
      if (bad || process.argv.includes("--all")) console.log(`  ${bad ? "FAIL" : "ok  "} ${c.toFixed(2)} ${fg} on ${bg} (needs ${min})`);
    }
  }
}
console.log(fails ? `\n${fails} pair(s) under target` : "\nall checked pairs meet their target");
process.exitCode = fails ? 1 : 0;
