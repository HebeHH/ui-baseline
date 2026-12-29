import "ui-baseline/css/sidebar.css";
import "ui-baseline/css/scroll.css";
import { useState, type ReactNode } from "react";
import { cx } from "../lib/cx.js";
import { useValue, type ValueProps } from "../state/index.js";
import { IconButton } from "./button.js";
import { useOnFold } from "./dialog.js";
import { Icon, type IconName } from "./icon.js";
import { Sheet } from "./sheet.js";
import { Tooltip, TooltipGroup } from "./tooltip.js";

export interface SidebarLink { label: string; href: string; icon: IconName; count?: string | number; /** Pages under this one; shown while it or one of them is current. */ links?: { label: string; href: string }[] }
export interface SidebarGroup { title?: string; links: SidebarLink[] }
/** Its value is whether it is folded to icons. Give it bind and persist="local" to remember that. */
export interface SidebarProps extends ValueProps<boolean> {
  title: string;
  href?: string;
  groups: SidebarGroup[];
  /** The page being shown, such as Astro.url.pathname. */
  currentHref?: string;
  footer?: ReactNode;
  className?: string;
}

/** A tool's own navigation. Put it and the page's <main> in <div class="ub-with-sidebar">. */
export function Sidebar({ title, href, groups, currentHref, footer, className, ...value }: SidebarProps) {
  const [folded, setFolded] = useValue<boolean>(value, false);
  // the sheet is for narrow screens; when the screen unfolds the sidebar itself is there again
  const [sheet, setSheet] = useState(false);
  useOnFold(980, (narrow) => { if (!narrow) setSheet(false); });
  const page = (h: string) => (h === currentHref ? "page" : undefined);
  const holds = (l: SidebarLink) => l.href === currentHref || !!l.links?.some((s) => s.href === currentHref);
  const all = groups.flatMap((g) => g.links.flatMap((l) => [l, ...(l.links ?? [])]));
  const now = all.find((l) => l.href === currentHref)?.label;

  const nav = (narrow: boolean) => groups.map((g, i) => (
    <div className="ub-sidebar-group" key={i}>
      {g.title && !narrow && <p className="ub-sidebar-group-title">{g.title}</p>}
      <ul className="ub-sidebar-list" aria-label={g.title}>
        {g.links.map((l) => {
          // data-close: following a link shuts the sheet it may be in. Folded, the icon stands for its sub-pages too
          const link = (
            <a className="ub-sidebar-link" data-close="" href={l.href} aria-current={page(l.href) ?? (narrow && holds(l) ? "true" : undefined)}>
              <Icon name={l.icon} /><span>{l.label}</span>{l.count != null && <span className="ub-sidebar-count">{l.count}</span>}
            </a>
          );
          return (
            <li key={l.href}>
              {narrow ? <Tooltip trigger={link} text={l.label} side="right" delay={0} /> : link}
              {l.links && holds(l) && !narrow && <ul className="ub-sidebar-sub">{l.links.map((s) => <li key={s.href}><a className="ub-sidebar-link" data-close="" href={s.href} aria-current={page(s.href)}><span>{s.label}</span></a></li>)}</ul>}
            </li>
          );
        })}
      </ul>
    </div>
  ));

  return (
    <>
      <div className="ub-sidebar-bar">
        <Sheet trigger={{ label: title, icon: "menu", variant: "ghost", size: "sm" }} title={title} side="left" open={sheet} onOpenChange={setSheet}><nav className="ub-sidebar-nav" aria-label={title}>{nav(false)}</nav></Sheet>
        {now && <span>{now}</span>}
      </div>
      <div className={cx("ub-sidebar", className)} data-collapsed={folded ? "" : undefined}>
        <div className="ub-sidebar-head">
          {href ? <a className="ub-sidebar-title" href={href}>{title}</a> : <span className="ub-sidebar-title">{title}</span>}
          <IconButton icon="panel-left" size="sm" label={folded ? "Show labels" : "Fold to icons"} aria-expanded={!folded} onClick={() => setFolded(!folded)} />
        </div>
        <TooltipGroup><nav className="ub-sidebar-nav ub-scroll-cue" aria-label={title}>{nav(!!folded)}</nav></TooltipGroup>
        {footer != null && <div className="ub-sidebar-foot">{footer}</div>}
      </div>
    </>
  );
}
