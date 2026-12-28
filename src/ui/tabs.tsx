import "ui-baseline/css/nav.css";
import { Tabs as Base } from "@base-ui/react/tabs";
import type { ReactNode } from "react";
import { cx } from "../lib/cx.js";
import { useValue, type ValueProps } from "../state/index.js";
import { Icon, type IconName } from "./icon.js";

export interface Tab { value: string; label: string; icon?: IconName; /** A quiet figure after the label. */ count?: string | number; disabled?: boolean; content?: ReactNode }
export interface TabsProps extends ValueProps<string> {
  tabs: Tab[];
  /** Names the strip for screen readers: "Spending by". */
  label: string;
  orientation?: "horizontal" | "vertical";
  className?: string;
  /** From .astro: <div slot="panel-health"> is the panel of the tab with value "health". */
  [slot: `panel${string}`]: ReactNode;
}

/** Content an .astro page put in a named slot. The server and the browser spell "panel-health" differently, so try both. */
export function slotFor(props: object, prefix: string, value: string): ReactNode {
  const name = `${prefix}-${value}`, bag = props as Record<string, ReactNode>;
  return bag[name] ?? bag[name.replace(/[-_]([a-z])/g, (_, c: string) => c.toUpperCase())];
}

/**
 * Views of the same thing, one at a time. With `bind` and no panels it is a
 * switch other islands listen to. If nothing outside needs to know, use
 * Tabs.astro, which ships almost no JavaScript.
 */
export function Tabs({ tabs, label, orientation = "horizontal", className, ...rest }: TabsProps) {
  const [current, set] = useValue<string>(rest, tabs.find((t) => !t.disabled)?.value ?? "");
  const panels = tabs.map((t) => [t.value, t.content ?? slotFor(rest, "panel", t.value)] as const).filter(([, content]) => content != null);
  return (
    <Base.Root className={cx("ub-tabs", className)} value={current} onValueChange={(next) => set(next as string)} orientation={orientation}>
      <Base.List className="ub-tabs-list" aria-label={label} activateOnFocus>
        {tabs.map((t) => (
          <Base.Tab key={t.value} value={t.value} disabled={t.disabled} className="ub-tab">
            {t.icon && <Icon name={t.icon} size="sm" />}{t.label}{t.count != null && <span className="ub-tab-count">{t.count}</span>}
          </Base.Tab>
        ))}
      </Base.List>
      {panels.length > 0 && <div>{panels.map(([value, content]) => <Base.Panel key={value} value={value} className="ub-tab-panel">{content}</Base.Panel>)}</div>}
    </Base.Root>
  );
}
