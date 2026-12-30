# Working on ui-baseline

A UI library for Astro sites with React islands. Tokens → primitives → layouts; each layer only uses the one below.

**Read [`DESIGN.md`](DESIGN.md) before you design a page, a drawing or anything interactive.** It settles where things go, how they are drawn, what orange means and how times are written, so that separate people's pages match. This file is about how to build.

## The rules

1. **Values live in `src/tokens/` only.** No hex, `rgb()`, `oklch()`, px, rem or font name anywhere else. If a value is missing, use the nearest token; add a token only if two components need it, and add it to *both* looks (or `base.css`). `npm run check:tokens` fails otherwise.
2. **Two looks, one component.** Never write `[data-look="…"]` in a component. A look differs only through tokens.
3. **Looks live in `src/css/*.css`, one file per family,** inside `@layer ui { … }`, first line `@layer theme, base, ui, components, utilities;`. Classes start with `ub-`; variants are data attributes (`data-variant`, `data-size`, `data-tone`), state is ARIA or `data-*` first (`aria-selected`, `data-open`).
4. **A component imports its own CSS** by package path: `import "ui-baseline/css/button.css";`. Relative imports inside `src/` end in `.js` in `.ts`/`.tsx` files (`../lib/cx.js`) and have no ending in `.astro` files.
5. **No JavaScript unless something moves.** If HTML and CSS can do it (`<details>`, `[popover]`, `<dialog>`, `position: sticky`), it is an `.astro` component or a React component that renders the same markup with no hooks. Anything with state is a React component that works as a single island.
6. **State is separate.** A control with a value calls `useValue(props, fallback)` from `../state/index.js`, so it supports `value`, `defaultValue`, `onValueChange`, and `bind="some.name"` to share it with other islands. Never add React context that has to cross two islands.
7. **Island props are data.** Everything an `.astro` page must pass is serialisable. No function is required: use `format={{ kind: "money", symbol: "S$" }}` (`lib/format.ts`), hrefs with a `{value}` placeholder, or `bind`. Function props may exist for people composing inside React.
8. **Behaviour comes from `@base-ui/react`** where it has the part (focus trap, typeahead, positioning). Style it through our classes. Portalled content must keep the tokens (they are on `:root`) and density.
9. **Colour in charts** comes from `lib/chart-theme.ts`: `series(i)` for lines, dots and thin marks (3:1 on paper), `fill(i)` for large areas that carry an ink edge or a label, `--color-on-fill` for text on them. Status colours (`--color-up/down/warn`) never stand for a series.
10. **Both densities.** Size controls from `--size-control`, `--pad-control-x`, `--text-control`, `--gap-control`, so `data-density="compact"` on any ancestor works.

## Taste

Serious, not boring, not trying hard. Dense: a lot of information, clearly ranked, using the width of the screen. One focal point per view. Swiss grid, not a column of left-aligned things and not a wall of equal tiles. Flat colour, real rules, no gradients, no soft drop shadows, no pill badges, no decorative eyebrows in capitals. Sentence case. Text says what happens ("Download CSV"), never "Learn more".

Faults that have come back before, so check for them: a panel with no visible close button; controls that overlap or have a stray mark beside them; the same words in two headings; `+`/`−` badges eating label room; light and dark that look the same; type too large for its job; a scrolling box that doesn't show it scrolls.

## Phones, foldables, tablets

Every page has to work at 320 to 1376 wide, upright and sideways, and while it changes from one to another. Look at it on `/devices/` in the test site (real sizes in frames, a finger as the pointer, buttons that open a fold, turn the screen and open a keyboard); "Measure every page" there lists small targets, cut names and sideways scrolling. The frames can't show a real finger, keyboard, browser bar or hinge.

1. **640 to 980 wide is its own layout,** not a stretched phone and not a squeezed desktop: an open foldable (about 620 to 930) and an upright tablet live there. Use two columns, or a figure with its words beside it.
2. **A phone held sideways is 250 to 400px high.** Under `@media (max-height: 480px) and (orientation: landscape)` the figure gets most of the height: titles and tools on one line, words beside the graphic, nothing tall pinned. Never write a height only in `vh`; give it a floor and let the page scroll.
3. **The first screen shows the point of the page.** On a phone, a header, a title, six figures, a filter and a key is a screen with no chart on it.
4. **A panel never covers what was just chosen.** From 640 up the chart makes room beside it. Under that it is a bottom sheet with its × in view.
5. **Changing size changes nothing else.** What is open, picked, typed, filtered and zoomed survives, and the reader stays at the same place (a scrolly puts them back at the same step). Don't leave a backdrop or a locked page behind.
6. **A finger needs 32px, 44 for the main controls.** Sizes come from `--size-control*`, which grow by themselves under `(pointer: coarse)`. When the mark should stay small, grow the area with `--hit-inset` or `--hit-pad`. Text you type is at least `--text-input-min`, or iPhones zoom the page.
7. **Nothing is only on hover.** A tap shows the same card or name, clear of the finger, until a tap elsewhere. Hover styles go inside `@media (hover: hover)`, or they stick after a tap. Say "choose", not "click".
8. **The page always scrolls.** A swipe up or down that starts on a chart moves the page (`touch-action: pan-y`); sliding sideways reads values. Only a zoomed-in chart takes the finger, and it lets go at its edge.
9. **Text beside text wraps before it squeezes.** A heading with a note beside it needs `flex-wrap`, so the heading never breaks inside a word. Column heads wrap; figures don't leave the screen.
10. **A drawing measures its box and stays in it.** If it doesn't fit, use more columns or fewer labels; never fall back to an unlimited height.

## Accessibility floor

Keyboard for everything, visible focus (the global `:focus-visible`), names on icon buttons, targets ≥ 24px (32px under a finger), `prefers-reduced-motion` respected (durations are already 0 there), 320px wide without sideways page scroll, text contrast 4.5:1 and marks 3:1 (`npm run check:palette`).

## Files

| Where | What |
| --- | --- |
| `src/tokens` | `base.css` (shared), `linocut.css`, `halftone.css`, `tailwind.css` (generated) |
| `src/css` | styles, one file per family |
| `src/ui` | React components, one kebab-case file per family: `ui-baseline/ui/data-table` |
| `src/astro` | zero-JavaScript components, PascalCase: `ui-baseline/astro/Card.astro` |
| `src/charts` | charts, and the frame and legend they share |
| `src/layouts`, `src/scrolly` | page layouts and scrollytelling (`.astro`) |
| `src/ui/bench.tsx`, `src/ui/drawing.tsx`, `src/layouts/Bench.astro` | the parts of an interactive page, and how things are drawn |
| `src/state` | shared state between islands |
| `src/lib` | plain TypeScript: format, match, chart-theme, theme, icons |
| `site` | the test pages. `site/src/demos/<area>.astro` is that area's part of the kitchen sink |
| `test` | vitest + Testing Library |

`npm run check` runs everything. `npm run site` builds the test pages; add `UB_OUT=./out UB_CACHE=./out-cache` to build somewhere of your own. Keep it inside the repo: from outside, the build can't find `react`.
