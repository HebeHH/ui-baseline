// The enforcement layer. Fails when:
//   1. a file outside src/tokens writes a literal colour, a px or rem size, or a font name
//   2. a file uses var(--x) that no token file defines and no component sets
//   3. the two look files don't define exactly the same token names
//   4. a Tailwind arbitrary value (bg-[#…], p-[13px]) appears
//   5. a token's value is a bare 0: in calc() that is a number, not a length, and the whole declaration is dropped.
//      Write 0px (or 0em). Values that are numbers anyway (--z-*, --font-weight-*, --leading-*, …opacity) may be 0
// Allowed: the breakpoints (640 and 980 wide, 480 high held sideways) in @media/@container lines, unitless numbers, %, em, ch, fr, vh/vw,
// and plain numbers in SVG geometry. A line ending in "check-tokens: ok <reason>" is skipped.
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { readTokens } from "./tokens-lib.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const LOOKS = ["linocut", "halftone"];
const problems = [];
const walk = (d) => { try { return readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; }); } catch { return []; } };
const files = ["css", "ui", "astro", "charts", "layouts", "scrolly", "lib", "state"].map((d) => join(root, "src", d)).concat(join(root, "site/src"))
  .flatMap(walk).filter((f) => /\.(css|tsx?|astro|html|mdx?)$/.test(f));

const base = readTokens(join(root, "src/tokens/base.css"));
const looks = Object.fromEntries(LOOKS.map((l) => [l, readTokens(join(root, `src/tokens/${l}.css`))]));
for (const a of LOOKS) for (const b of LOOKS) if (a !== b)
  for (const name of Object.keys(looks[a])) if (!(name in looks[b])) problems.push(`src/tokens/${b}.css  missing ${name} (defined in ${a}.css)`);
const defined = new Set([...Object.keys(base), ...LOOKS.flatMap((l) => Object.keys(looks[l]))]);
for (const [file, tokens] of [["base", base], ...Object.entries(looks)])
  for (const [name, value] of Object.entries(tokens)) if (value === "0" && !/^--(?:z|font-weight|leading)-|opacity|strength/.test(name)) problems.push(`src/tokens/${file}.css  ${name} is a bare 0: write 0px, or calc() with it is invalid`);

const local = new Set();
for (const f of files) { const s = readFileSync(f, "utf8"); for (const m of s.matchAll(/["'`]?(--[\w-]+)["'`\]]*\s*:/g)) local.add(m[1]); for (const m of s.matchAll(/setProperty\(["'`](--[\w-]+)/g)) local.add(m[1]); }

const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " ")).replace(/<!--[\s\S]*?-->/g, (m) => m.replace(/[^\n]/g, " "));
for (const f of files) {
  const raw = readFileSync(f, "utf8").split("\n");
  const lines = strip(raw.join("\n")).split("\n");
  const css = f.endsWith(".css");
  let inStyle = css;
  lines.forEach((l, i) => {
    if (/check-tokens: ok/.test(raw[i])) return;
    if (!css && /<style/.test(l)) inStyle = true;
    const line = l.replace(/(^|\s)\/\/.*$/, "");
    const say = (msg) => problems.push(`${relative(root, f)}:${i + 1}  ${msg}`);
    const noRefs = line.replace(/(?:href|to|url|src|id|htmlFor|for|aria-\w+)=(?:"[^"]*"|'[^']*'|\{[^}]*\})|url\([^)]*\)|&#\w+;/g, "");
    const hex = noRefs.match(/(?:^|[\s:(,'"`[])(#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4}))(?![\w-])/);
    if (hex && !/^\s*\{?\s*#/.test(noRefs.replace(hex[1], "")) ) say(`literal colour ${hex[1]}`);
    if (/\b(?:rgba?|hsla?|oklch|oklab|lab|lch)\(/.test(line)) say("literal colour function");
    if (/\b[\w-]+-\[[^\]]+\]/.test((line.match(/class(?:Name|:list)?=(?:"[^"]*"|\{[^}]*\})/g) ?? []).join(" "))) say("Tailwind arbitrary value");
    if (!/@(?:media|container)[^{]*\d+px/.test(line) || !/\((?:max|min)-width:\s*(?:640|980)px\)|\(max-height:\s*480px\) and \(orientation: landscape\)/.test(line)) {
      const target = inStyle ? line : (line.match(/style=(?:"[^"]*"|\{\{.*\}\})/g) ?? []).join(" ") + (line.match(/["'`][^"'`]*\b\d+(?:\.\d+)?(?:px|rem)\b[^"'`]*["'`]/g) ?? []).filter((s) => !/rootMargin|translate|sizes=/.test(line) && !/\$\{[^}]*\}(?:px|rem)/.test(s)).join(" ");
      const size = target.match(/(?<![\w.-])\d*\.?\d+(?:px|rem)\b/);
      if (size && !/^0(?:px|rem)$/.test(size[0])) say(`literal size ${size[0]}`);
    }
    if (inStyle && (/font-family\s*:(?!\s*(?:var\(|inherit))/.test(line) || /font\s*:[^;"]*["'][A-Z]/.test(line))) say("font named outside tokens");
    for (const m of line.matchAll(/var\((--[\w-]+)(\s*,)?/g)) if (!m[2] && !/-$/.test(m[1]) && !defined.has(m[1]) && !local.has(m[1])) say(`unknown token ${m[1]}`);
    if (!css && /<\/style>/.test(l)) inStyle = false;
  });
}
if (problems.length) { console.log(problems.join("\n")); console.log(`\n${problems.length} problem(s)`); process.exitCode = 1; }
else console.log(`check-tokens: ${files.length} files clean, ${Object.keys(looks.linocut).length} look tokens match in both looks`);
