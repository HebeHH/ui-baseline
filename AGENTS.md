# Working on ui-baseline

A UI library for Astro sites with React islands. Tokens → primitives → layouts; each layer only uses the one below.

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

## Accessibility floor

Keyboard for everything, visible focus (the global `:focus-visible`), names on icon buttons, targets ≥ 24px, `prefers-reduced-motion` respected (durations are already 0 there), 360px wide without sideways page scroll, text contrast 4.5:1 and marks 3:1 (`npm run check:palette`).

## Files

| Where | What |
| --- | --- |
| `src/tokens` | `base.css` (shared), `linocut.css`, `halftone.css`, `tailwind.css` (generated) |
| `src/css` | styles, one file per family |
| `src/ui` | React components, one kebab-case file per family: `ui-baseline/ui/data-table` |
| `src/astro` | zero-JavaScript components, PascalCase: `ui-baseline/astro/Card.astro` |
| `src/charts` | charts, and the frame and legend they share |
| `src/layouts`, `src/scrolly` | page layouts and scrollytelling (`.astro`) |
| `src/state` | shared state between islands |
| `src/lib` | plain TypeScript: format, match, chart-theme, theme, icons |
| `site` | the test pages. `site/src/demos/<area>.astro` is that area's part of the kitchen sink |
| `test` | vitest + Testing Library |

`npm run check` runs everything. `npm run site` builds the test pages; add `UB_OUT=/tmp/x UB_CACHE=/tmp/x-cache` to build somewhere of your own.
