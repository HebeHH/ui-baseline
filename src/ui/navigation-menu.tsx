import "ui-baseline/css/nav.css";
import { NavigationMenu as Base } from "@base-ui/react/navigation-menu";
import { useState, type CSSProperties } from "react";
import { cx } from "../lib/cx.js";
import { useOnFold } from "./dialog.js";
import { Icon } from "./icon.js";
import { EDGE, GAP } from "./popover.js";
import { Sheet } from "./sheet.js";

export interface NavLink { label: string; href: string; /** What is there, in a line. */ note?: string }
export interface NavEntry {
  label: string;
  /** A plain link. Leave it out when there is a panel. */
  href?: string;
  links?: NavLink[];
  columns?: 1 | 2;
  /** One thing worth pointing at, beside the links. */
  feature?: { title: string; text: string; href: string; action: string };
}
export interface NavigationMenuProps {
  items: NavEntry[];
  label?: string;
  /** The page being shown, such as Astro.url.pathname. Marks its link, and the entry it is under. */
  currentHref?: string;
  /** Under 980px, one Menu button that opens a sheet. Default true. */
  collapse?: boolean;
  className?: string;
}
const within = (e: NavEntry, href?: string) => href != null && (e.href === href || !!e.links?.some((l) => l.href === href));

/** The site's main navigation, with panels that say what is behind each part. */
export function NavigationMenu({ items, label = "Main", currentHref, collapse = true, className }: NavigationMenuProps) {
  // one navigation in two forms: when the screen folds or unfolds, what was open belongs to the form that has gone
  const [panel, setPanel] = useState<string | null>(null), [sheet, setSheet] = useState(false);
  useOnFold(980, () => { if (collapse) { setPanel(null); setSheet(false); } });
  const page = (href: string) => (href === currentHref ? "page" : undefined);
  const card = (l: NavLink) => <><strong>{l.label}</strong>{l.note && <span>{l.note}</span>}</>;
  return (
    <div className={cx("ub-navmenu", className)} data-collapse={collapse ? "" : undefined}>
      <Base.Root className="ub-navmenu-full" aria-label={label} value={panel} onValueChange={(next) => setPanel(next as string | null)}>
        <Base.List className="ub-navmenu-list">
          {items.map((e) => (
            <Base.Item key={e.label} value={e.label}>
              {e.links ? (
                <>
                  <Base.Trigger className="ub-navmenu-link" data-current={within(e, currentHref) ? "" : undefined}>{e.label}<Icon name="chevron-down" /></Base.Trigger>
                  <Base.Content className="ub-navmenu-panel">
                    <ul className="ub-navmenu-links" style={{ "--cols": e.columns ?? (e.links.length > 4 ? 2 : 1) } as CSSProperties}>
                      {e.links.map((l) => <li key={l.href}><Base.Link className="ub-navmenu-card" href={l.href} aria-current={page(l.href)} closeOnClick>{card(l)}</Base.Link></li>)}
                    </ul>
                    {e.feature && <div className="ub-navmenu-feature"><strong>{e.feature.title}</strong><p>{e.feature.text}</p><Base.Link href={e.feature.href}>{e.feature.action}</Base.Link></div>}
                  </Base.Content>
                </>
              ) : <Base.Link className="ub-navmenu-link" href={e.href} aria-current={page(e.href ?? "")}>{e.label}</Base.Link>}
            </Base.Item>
          ))}
        </Base.List>
        <Base.Portal>
          <Base.Positioner className="ub-navmenu-positioner" sideOffset={GAP} collisionPadding={EDGE} align="start">
            <Base.Popup className="ub-navmenu-popup"><Base.Viewport className="ub-navmenu-viewport" /></Base.Popup>
          </Base.Positioner>
        </Base.Portal>
      </Base.Root>
      {collapse && (
        <div className="ub-navmenu-compact">
          <Sheet trigger={{ label: "Menu", icon: "menu", variant: "ghost" }} title={label === "Main" ? "Menu" : label} side="left" open={sheet} onOpenChange={setSheet}>
            <nav aria-label={label}>
              {items.map((e) => (
                <div className="ub-navmenu-group" key={e.label}>
                  {e.links ? <strong>{e.label}</strong> : <a data-close="" href={e.href} aria-current={page(e.href ?? "")}>{e.label}</a>}
                  {e.links && <ul>{e.links.map((l) => <li key={l.href}><a className="ub-navmenu-card" data-close="" href={l.href} aria-current={page(l.href)}>{card(l)}</a></li>)}</ul>}
                </div>
              ))}
            </nav>
          </Sheet>
        </div>
      )}
    </div>
  );
}
