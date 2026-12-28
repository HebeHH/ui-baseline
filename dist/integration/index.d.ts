import type { AstroIntegration } from "astro";
export interface UiBaselineOptions {
    /** The look to load. Pass both to let visitors (or a test page) switch. Default "linocut". */
    look?: "linocut" | "halftone" | Array<"linocut" | "halftone">;
    /** Load the look's fonts from your own site. Default true; turn off if you load them another way. */
    fonts?: boolean;
}
/**
 * astro.config.mjs:  integrations: [react(), uiBaseline({ look: "linocut" })]
 *
 * Adds the tokens and fonts to every page, applies a saved light/dark choice
 * before first paint, and tells Vite to process this package's source files.
 * Components bring their own CSS, so a page only ships what it uses.
 */
export default function uiBaseline(options?: UiBaselineOptions): AstroIntegration;
