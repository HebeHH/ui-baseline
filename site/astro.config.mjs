import { defineConfig } from "astro/config";
import react from "@astrojs/react";
import { fileURLToPath } from "node:url";
import uiBaseline from "../src/integration/index.ts";

const src = fileURLToPath(new URL("../src/", import.meta.url));
// The site runs on the library's source, so an edit in src/ shows straight away.
// examples/consumer is the one that installs the packed package.
export default defineConfig({
  site: "https://hebehh.github.io",
  base: process.env.UB_BASE ?? "/ui-baseline",
  outDir: process.env.UB_OUT ?? "./dist",
  cacheDir: process.env.UB_CACHE ?? "./.astro/cache",
  trailingSlash: "always",
  devToolbar: { enabled: false },
  integrations: [react(), uiBaseline({ look: ["halftone", "linocut"] })],
  vite: {
    cacheDir: process.env.UB_CACHE ? `${process.env.UB_CACHE}/vite` : undefined,
    resolve: {
      alias: [
        { find: /^ui-baseline\/state$/, replacement: `${src}state/index.ts` },
        { find: /^ui-baseline\/(ui|charts|lib|css|tokens|fonts|astro|layouts|scrolly)\//, replacement: `${src}$1/` },
      ],
    },
  },
});
