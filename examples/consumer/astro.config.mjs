import { defineConfig } from "astro/config";
import react from "@astrojs/react";
import tailwindcss from "@tailwindcss/vite";
import uiBaseline from "ui-baseline";
export default defineConfig({ integrations: [react(), uiBaseline({ look: "linocut" })], vite: { plugins: [tailwindcss()] } });
