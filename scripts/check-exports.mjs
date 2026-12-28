// After a build: every file the package promises exists, and the stylesheet index is complete.
import { readdirSync, existsSync, readFileSync } from "node:fs";
const ls = (d, re) => readdirSync(d).filter((f) => re.test(f));
const bad = [];
for (const dir of ["ui", "charts", "lib", "state", "integration"])
  for (const f of ls(`src/${dir}`, /(?<!\.d)\.tsx?$/)) {
    const b = `dist/${dir}/${f.replace(/\.tsx?$/, "")}`;
    if (!existsSync(`${b}.js`) || !existsSync(`${b}.d.ts`)) bad.push(`${b} is missing: run npm run build`);
  }
const index = readFileSync("src/css/index.css", "utf8");
for (const f of ls("src/css", /\.css$/)) if (f !== "index.css" && !index.includes(`./${f}`)) bad.push(`src/css/index.css doesn't import ${f}`);
console.log(bad.length ? bad.join("\n") : "check-exports: package files are all there"); process.exitCode = bad.length ? 1 : 0;
