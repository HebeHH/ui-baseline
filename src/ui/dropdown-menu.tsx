import "ui-baseline/css/overlay.css";
import "ui-baseline/css/menu.css";
import "ui-baseline/css/scroll.css";
import { Menu as Base } from "@base-ui/react/menu";
import { useRef, type ReactNode, type RefObject } from "react";
import { cx } from "../lib/cx.js";
import { useValue, type ValueProps } from "../state/index.js";
import { applyShared, Scoped, triggerElement, useOpen, type OpenProps, type TriggerProp } from "./dialog.js";
import { Icon, type IconName } from "./icon.js";
import { EDGE, GAP, type PlaceProps } from "./popover.js";

export interface MenuCommand {
  type?: "item";
  label: string;
  /** A second, quieter line. */
  note?: string;
  icon?: IconName;
  /** Shown at the end of the row. It only tells; the page has to listen for the keys itself. */
  shortcut?: string;
  /** Goes somewhere. */
  href?: string;
  /** Changes shared state: { "budget.view": "table" }. This is how a menu in an .astro page does something. */
  set?: Record<string, unknown>;
  onSelect?: () => void;
  tone?: "danger";
  disabled?: boolean;
}
/** On or off. Stays open when pressed, so several can be changed at once. */
export interface MenuCheckbox extends ValueProps<boolean> { type: "checkbox"; label: string; note?: string; disabled?: boolean }
/** One of several. */
export interface MenuRadio extends ValueProps<string> { type: "radio"; label?: string; options: { value: string; label: string; note?: string; disabled?: boolean }[] }
export interface MenuGroup { type: "group"; label: string; items: MenuEntry[] }
export interface MenuSubmenu { type: "submenu"; label: string; icon?: IconName; disabled?: boolean; items: MenuEntry[] }
export type MenuEntry = MenuCommand | MenuCheckbox | MenuRadio | MenuGroup | MenuSubmenu | { type: "separator" };

/** The lead column is there for the whole list or for none of it, so labels line up. */
const hasLead = (items: MenuEntry[]): boolean => items.some((i) => i.type === "checkbox" || i.type === "radio" || (i.type === "group" ? hasLead(i.items) : "icon" in i && !!i.icon));
const Label = ({ label, note }: { label: string; note?: string }) => <span className="ub-menu-label">{label}{note && <span className="ub-menu-note">{note}</span>}</span>;
const Lead = ({ show, children }: { show: boolean; children?: ReactNode }) => (show ? <span className="ub-menu-lead" aria-hidden="true">{children}</span> : null);

/** Rows from data. DropdownMenu and ContextMenu both draw theirs with this. */
export function MenuEntries({ items, lead = hasLead(items) }: { items: MenuEntry[]; lead?: boolean }) {
  return <>{items.map((item, i) => <Entry key={i} item={item} lead={lead} />)}</>;
}
function Entry({ item, lead }: { item: MenuEntry; lead: boolean }) {
  switch (item.type) {
    case "separator": return <Base.Separator className="ub-menu-separator" />;
    case "checkbox": return <CheckboxEntry item={item} />;
    case "radio": return <RadioEntry item={item} />;
    case "group": return <Base.Group><Base.GroupLabel className="ub-menu-heading">{item.label}</Base.GroupLabel><MenuEntries items={item.items} lead={lead} /></Base.Group>;
    case "submenu": return (
      <Base.SubmenuRoot>
        <Base.SubmenuTrigger className="ub-menu-item" disabled={item.disabled} label={item.label}>
          <Lead show={lead}>{item.icon && <Icon name={item.icon} />}</Lead><Label label={item.label} /><span className="ub-menu-end"><Icon name="chevron-right" /></span>
        </Base.SubmenuTrigger>
        <MenuPopup side="right" align="start" nested><MenuEntries items={item.items} /></MenuPopup>
      </Base.SubmenuRoot>
    );
    default: {
      const inner = <><Lead show={lead}>{item.icon && <Icon name={item.icon} />}</Lead><Label label={item.label} note={item.note} />{item.shortcut && <kbd className="ub-menu-end">{item.shortcut}</kbd>}</>;
      const act = () => { applyShared(item.set); item.onSelect?.(); };
      const shared = { className: "ub-menu-item", "data-tone": item.tone, label: item.label, onClick: act };
      return item.href && !item.disabled ? <Base.LinkItem {...shared} href={item.href} closeOnClick>{inner}</Base.LinkItem> : <Base.Item {...shared} disabled={item.disabled}>{inner}</Base.Item>;
    }
  }
}
function CheckboxEntry({ item }: { item: MenuCheckbox }) {
  const [on, set] = useValue<boolean>(item, false);
  return (
    <Base.CheckboxItem className="ub-menu-item" checked={!!on} onCheckedChange={(next) => set(next)} disabled={item.disabled} label={item.label}>
      <Lead show><Base.CheckboxItemIndicator><Icon name="check" /></Base.CheckboxItemIndicator></Lead><Label label={item.label} note={item.note} />
    </Base.CheckboxItem>
  );
}
function RadioEntry({ item }: { item: MenuRadio }) {
  const [chosen, set] = useValue<string>(item, item.options[0]?.value ?? "");
  return (
    <Base.RadioGroup value={chosen} onValueChange={(next: string) => set(next)}>
      {item.label && <Base.GroupLabel className="ub-menu-heading">{item.label}</Base.GroupLabel>}
      {item.options.map((o) => (
        <Base.RadioItem key={o.value} value={o.value} className="ub-menu-item" disabled={o.disabled} label={o.label}>
          <Lead show><Base.RadioItemIndicator className="ub-menu-dot" /></Lead><Label label={o.label} note={o.note} />
        </Base.RadioItem>
      ))}
    </Base.RadioGroup>
  );
}

export interface MenuPopupProps extends PlaceProps { children?: ReactNode; className?: string; from?: RefObject<Element | null>; nested?: boolean; context?: boolean }
/** The box the rows sit in. */
export function MenuPopup({ children, className, from, nested, context, side, align, arrow }: MenuPopupProps) {
  return (
    <Base.Portal>
      <Base.Positioner className="ub-positioner" side={side} align={align} sideOffset={context || nested ? 0 : arrow ? GAP * 2 : GAP} collisionPadding={EDGE}>
        <Base.Popup className={cx("ub-menu ub-scroll-cue", className)} render={<Scoped from={from} />}>{children}</Base.Popup>
      </Base.Positioner>
    </Base.Portal>
  );
}

export const MenuRoot = Base.Root, MenuTrigger = Base.Trigger, MenuItem = Base.Item, MenuSeparator = Base.Separator;

export interface DropdownMenuProps extends OpenProps, Omit<PlaceProps, "arrow"> { trigger: TriggerProp; items: MenuEntry[]; className?: string }
/** A button with a list of commands. For choosing a value in a form, use Select instead. */
export function DropdownMenu({ trigger, items, side = "bottom", align = "start", className, ...state }: DropdownMenuProps) {
  const [open, setOpen] = useOpen(state);
  const from = useRef<HTMLButtonElement>(null);
  return (
    <Base.Root open={!!open} onOpenChange={(next) => setOpen(next)} modal={false}>
      <Base.Trigger ref={from} render={triggerElement(trigger, { iconEnd: "chevron-down" })} />
      <MenuPopup side={side} align={align} from={from} className={className}><MenuEntries items={items} /></MenuPopup>
    </Base.Root>
  );
}
