# ui-baseline

Tokens, primitives, charts, page layouts and scrollytelling for Astro sites. Static pieces ship no JavaScript. Interactive ones are React islands, loaded only on the pages that use them. Islands share state by name, and that state lives outside the components.

One set of components, two looks (**Linocut** and **Halftone**), each in light and dark, roomy and compact. Only the token file changes.

**See it:** [hebehh.github.io/ui-baseline](https://hebehh.github.io/ui-baseline/) · [every component](https://hebehh.github.io/ui-baseline/kitchen/)

## Use it in a project

```sh
npm install github:HebeHH/ui-baseline
npm install @astrojs/react react react-dom   # if the project doesn't have them
```

```js
// astro.config.mjs
import { defineConfig } from "astro/config";
import react from "@astrojs/react";
import uiBaseline from "ui-baseline";

export default defineConfig({
  integrations: [react(), uiBaseline({ look: "linocut" })],
});
```

That loads the tokens and fonts on every page and applies a saved light or dark choice before the page paints. Each component brings its own CSS, so a page only ships the styles it uses.

```astro
---
import Page from "ui-baseline/layouts/Page.astro";
import Button from "ui-baseline/astro/Button.astro";          // HTML only
import { BarChart } from "ui-baseline/charts/bar-chart";       // HTML only too: no client: directive
import { MultiSelect } from "ui-baseline/ui/multi-select";     // an island
---
<Page title="Budget" site={{ name: "Public purse", nav: [{ label: "Home", href: "/" }] }}>
  <Button variant="primary" href="/budget/">Explore the budget</Button>
  <MultiSelect client:visible label="Ministries" options={ministries} bind="budget.ministries" />
  <BarChart client:visible data={rows} label="name" value="amount" bindShow="budget.ministries" />
</Page>
```

To pin a version, add a tag or commit: `github:HebeHH/ui-baseline#v0.1.0`. `examples/consumer` is a complete small project.

### With Tailwind

Add `@tailwindcss/vite` as usual, and in your global stylesheet:

```css
@import "ui-baseline/tailwind.css";   /* instead of @import "tailwindcss" */
```

You get `bg-ground`, `text-ink`, `font-display`, `rounded-card`, `p-4` and so on. Tailwind's own palette, fonts and sizes are deleted, so `bg-blue-500` is not a class any more. Utilities win over component styles.

## Where to import from

| Import | What | JavaScript |
| --- | --- | --- |
| `ui-baseline/astro/Card.astro` | Static components | none, or a few lines of plain script |
| `ui-baseline/ui/multi-select` | React components | only with a `client:` directive |
| `ui-baseline/charts/line-chart` | Charts | same: static without a directive, hover and keys with one |
| `ui-baseline/layouts/Dashboard.astro` | Page, Article, Explorer, Stage, Dashboard, Index, Split, Bench, Embed | none |
| `ui-baseline/ui/bench`, `ui-baseline/ui/drawing` | One interactive thing on its own page: answer, figure, playback, settings; and the kit for drawing it | island |
| `ui-baseline/scrolly/Scrolly.astro` | Scrollytelling | one small script, no React |
| `ui-baseline/state` | Shared state, with React hooks (`/state/store` without) | small |
| `ui-baseline/lib/*` | Money and share formatting, search matching, chart colours, theme | plain functions |

If something exists in both `astro/` and `ui/`, the look is identical. Use the `.astro` one in pages and the React one inside islands.

## Shared state

Astro islands are separate React trees, so they can't share context. They can share a name:

```astro
<MultiSelect client:visible bind="budget.ministries" persist="url" … />
<Treemap     client:visible bindShow="budget.ministries" … />
```

```tsx
import { useShared } from "ui-baseline/state";
const [ministries, setMinistries] = useShared<string[]>("budget.ministries", { initial: [] });
```

Every control takes `value`, `defaultValue`, `onValueChange` or `bind`. `persist` can be `"url"`, `"local"` or `"session"`. Underneath is [Nano Stores](https://github.com/nanostores/nanostores), which Astro's docs recommend for islands.

## Scrollytelling

```astro
<Scrolly bind="story">
  <MyGraphic slot="graphic" client:load />
  <ScrollyStep id="whole">Start with S$100.</ScrollyStep>
  <ScrollyStep id="sources">Companies pay the most.</ScrollyStep>
</Scrolly>
```

The scroll script writes `story.step` and `story.id`; the graphic reads them with `useShared`. Text beside the graphic, cards over it, or pinned on top for upright phones. It reads fine with JavaScript off.

## Looks

`uiBaseline({ look: "halftone" })` swaps the look. Pass both to let people switch, and set `<html data-look="…">`. Set `data-mode="light|dark"` to pin a mode; with neither, the device decides. Put `data-density="compact"` on any container to shrink the controls in it. To make a third look, copy `src/tokens/linocut.css`: `npm run check:tokens` tells you what's missing.

## Working on it

```sh
npm install
npm run dev      # the test pages
npm run check    # tokens, contrast, types, tests, build, package files
```

`DESIGN.md` says what pages should look like and `AGENTS.md` how to build them, for people and agents. `dist/` is committed so that installing from GitHub needs no build: run `npm run build` before you commit. `scripts/deploy-pages.sh` publishes the test pages.

**Publishing to npm** isn't set up. When you want it: choose a name and a licence, change both in `package.json`, then `npm publish`.

## Compared with shadcn/ui

Same idea (headless behaviour from [Base UI](https://base-ui.com), our own styling), but installed as a package instead of copied file by file.

Covered: accordion, alert, alert dialog, aspect ratio, avatar, badge (Tag), breadcrumb, button, button group, calendar, card, carousel, chart, checkbox, code block, collapsible (a one-item accordion), combobox, command, context menu, data table, date picker, dialog, drawer, dropdown menu, empty, field, hover card, input, input group, item, kbd, label, native select, navigation menu, pagination, popover, progress, radio group, resizable, scroll area, select, separator, sheet, sidebar, skeleton, slider, spinner, switch, table, tabs, textarea, toast, toggle, toggle group, tooltip, typography.

Ours, not theirs: multiselect, range and step sliders, docked side panel, stat row, bar list, meter, facts, chart frame, legend, datatip, treemap, dot plot, small multiples, Sankey, page layouts, scrollytelling.

Left out on purpose: the chat and AI pieces (attachment, bubble, marker, message, message scroller, questionnaire, trace), one-time code input, menubar (a desktop-app pattern), and the direction provider (no right-to-left text yet).
