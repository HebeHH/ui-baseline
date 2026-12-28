import "ui-baseline/css/accordion.css";
import { Accordion as Base } from "@base-ui/react/accordion";
import type { ReactNode } from "react";
import { cx } from "../lib/cx.js";
import { useValue, type ValueProps } from "../state/index.js";
import { Icon } from "./icon.js";
import { slotFor } from "./tabs.js";

export interface AccordionEntry { value: string; title: string; /** A quiet figure or note at the end of the row. */ hint?: string; disabled?: boolean; content?: ReactNode }
export interface AccordionProps extends ValueProps<string[]> {
  items: AccordionEntry[];
  /** Let several be open at once. */
  multiple?: boolean;
  /** The heading level each title gets, to keep the page's outline right. */
  level?: 2 | 3 | 4;
  className?: string;
  /** From .astro: <div slot="panel-health"> is what opens under the entry with value "health". */
  [slot: `panel${string}`]: ReactNode;
}
/** Sections that open in place, with the open ones as a value you can set or share. For plain reading, use Accordion.astro: no JavaScript, and it can be searched. */
export function Accordion({ items, multiple = false, level = 3, className, ...rest }: AccordionProps) {
  const [open, set] = useValue<string[]>(rest as ValueProps<string[]>, []);
  const Heading = `h${level}` as "h3";
  return (
    <Base.Root className={cx("ub-accordion", className)} value={open} onValueChange={(next) => set(next as string[])} multiple={multiple}>
      {items.map((it) => (
        <Base.Item key={it.value} value={it.value} disabled={it.disabled} className="ub-accordion-item">
          <Base.Header className="ub-accordion-header" render={<Heading />}>
            <Base.Trigger className="ub-accordion-trigger"><span className="ub-accordion-title">{it.title}</span>{it.hint && <span className="ub-disclosure-hint">{it.hint}</span>}<Icon name="chevron-down" /></Base.Trigger>
          </Base.Header>
          <Base.Panel className="ub-accordion-panel"><div className="ub-disclosure-body">{it.content ?? slotFor(rest, "panel", it.value)}</div></Base.Panel>
        </Base.Item>
      ))}
    </Base.Root>
  );
}
export const AccordionRoot = Base.Root, AccordionItem = Base.Item, AccordionTrigger = Base.Trigger, AccordionPanel = Base.Panel;
