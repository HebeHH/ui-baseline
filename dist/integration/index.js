import { themeBootScript } from "../lib/theme.js";
/**
 * astro.config.mjs:  integrations: [react(), uiBaseline({ look: "linocut" })]
 *
 * Adds the tokens and fonts to every page, applies a saved light/dark choice
 * before first paint, and tells Vite to process this package's source files.
 * Components bring their own CSS, so a page only ships what it uses.
 */
export default function uiBaseline(options = {}) {
    const looks = [options.look ?? "linocut"].flat();
    return {
        name: "ui-baseline",
        hooks: {
            "astro:config:setup": ({ updateConfig, injectScript }) => {
                updateConfig({
                    vite: {
                        ssr: { noExternal: ["ui-baseline"] },
                        resolve: { dedupe: ["react", "react-dom", "nanostores"] },
                    },
                });
                const css = ["ui-baseline/tokens/base.css", ...looks.map((l) => `ui-baseline/tokens/${l}.css`), ...(options.fonts === false ? [] : looks.map((l) => `ui-baseline/fonts/${l}.css`)), "ui-baseline/css/reset.css", "ui-baseline/css/surface.css"];
                injectScript("page-ssr", css.map((f) => `import "${f}";`).join("\n"));
                injectScript("head-inline", themeBootScript);
            },
        },
    };
}
