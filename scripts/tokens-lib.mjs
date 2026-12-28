// Small helpers shared by the check scripts: read token files, resolve
// var() and light-dark(), and do the colour maths (sRGB, OKLCH, WCAG contrast).
import { readFileSync } from "node:fs";

export function readTokens(file) {
  const css = readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  const out = {};
  // only declarations inside the first :root block count as the look's tokens
  const root = css.match(/(?:^|\n):root[^{\n]*\{([\s\S]*?)\n\}/);
  if (!root) return out;
  for (const m of root[1].matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) out[m[1]] = m[2].trim();
  return out;
}

// resolve a token to a concrete value for one mode ("light" | "dark")
export function resolve(name, tokens, mode, depth = 0) {
  let v = tokens[name];
  if (v == null || depth > 20) return null;
  v = pickMode(v, mode);
  return v.replace(/var\((--[\w-]+)\)/g, (_, n) => resolve(n, tokens, mode, depth + 1) ?? `var(${n})`);
}

function pickMode(v, mode) {
  // light-dark(a, b) with no nested commas at depth 0 of its arguments
  return v.replace(/light-dark\(/g, "\u0000").replace(/\u0000((?:[^()]|\([^()]*\))*)\)/g, (_, args) => {
    let depth = 0, cut = -1;
    for (let i = 0; i < args.length; i++) {
      const c = args[i];
      if (c === "(") depth++; else if (c === ")") depth--; else if (c === "," && depth === 0) { cut = i; break; }
    }
    const a = args.slice(0, cut).trim(), b = args.slice(cut + 1).trim();
    return mode === "dark" ? b : a;
  });
}

export function hexToRgb(hex) {
  const h = hex.replace("#", "");
  if (!/^[0-9a-f]{6}$/i.test(h)) return null;
  return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
}
const lin = c => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
export function luminance(rgb) { const [r, g, b] = rgb.map(lin); return 0.2126 * r + 0.7152 * g + 0.0722 * b; }
export function contrast(a, b) { const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); }
export function oklch(rgb) {
  const [r, g, b] = rgb.map(lin);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return { L: L * 100, C: Math.hypot(A, B), h: ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360 };
}
