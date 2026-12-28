import type { Site } from "../../../src/layouts/site.js";

const base = import.meta.env.BASE_URL.replace(/\/$/, "");
/** What every test page has in common: name, navigation, footer. */
export const site: Site = {
  name: "Public purse",
  home: `${base}/`,
  nav: [
    { label: "Home", href: `${base}/` },
    { label: "Budget", href: `${base}/budget/` },
    { label: "Story", href: `${base}/story/` },
    { label: "Dashboard", href: `${base}/dashboard/` },
    { label: "Article", href: `${base}/article/` },
    { label: "Compare", href: `${base}/compare/` },
    { label: "Kitchen sink", href: `${base}/kitchen/` },
  ],
  about: "Test pages for ui-baseline. Figures are Singapore's original Budget 2026 estimates for April 2026 to March 2027, from the Ministry of Finance.",
  lookSwitch: true,
};
