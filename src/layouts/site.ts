/**
 * What every page of a site has in common. Write it once and hand it to each layout:
 *
 *   // src/site.ts
 *   export const site: Site = { name: "Public purse", home: "/", nav: [{ label: "Budget", href: "/budget/" }] };
 *
 *   <Page site={site} title="Where the money goes"> … </Page>
 */
export interface NavLink { label: string; href: string }
export interface Site {
  name: string;
  /** Default "/". */
  home?: string;
  nav?: NavLink[];
  /** A plain search form: it sends the reader to `action?name=…`, so it needs no JavaScript. */
  search?: { action: string; placeholder?: string; label?: string; name?: string };
  /** One or two sentences: what this site is and where its numbers come from. */
  about?: string;
  footer?: NavLink[];
  look?: "linocut" | "halftone";
  /** Let readers' saved look apply (a test site). Leave out for a site with one look. */
  lookSwitch?: boolean;
  lang?: string;
}

/** What goes in <head> and on <html>. Every layout takes these. */
export interface HeadProps {
  title: string;
  /** For search results and link previews. */
  description?: string;
  /** An absolute URL, for link previews. */
  image?: string;
  canonical?: string;
  noindex?: boolean;
  /** Pin a mode for this page. Leave out and the reader's own setting wins. */
  mode?: "light" | "dark";
  density?: "compact";
}
export interface PageProps extends HeadProps {
  site: Site;
  /** The path to mark in the navigation. Default: this page's own. */
  current?: string;
}

/** One key figure. `value` is already formatted: use money() from ui-baseline/lib/format. */
export interface Figure { label: string; value: string; note?: string }

const trim = (p: string) => p.replace(/[?#].*$/, "").replace(/index\.html$/, "").replace(/\/+$/, "") || "/";
/** "page" for the page itself, "true" for a section the page sits inside, otherwise nothing. */
export function currentMark(href: string, path: string, home = "/"): "page" | "true" | undefined {
  const a = trim(href), b = trim(path);
  if (a === b) return "page";
  return a !== trim(home) && b.startsWith(`${a}/`) ? "true" : undefined;
}
