import "ui-baseline/css/toolbar.css";
import "ui-baseline/css/overlay.css";
import "ui-baseline/css/sankey.css";
import { useMemo, useRef, type CSSProperties } from "react";
import { fill } from "../lib/chart-theme.js";
import { cx } from "../lib/cx.js";
import { formatter } from "../lib/format.js";
import { useValue } from "../state/index.js";
import { BarList } from "../ui/bars.js";
import { Button } from "../ui/button.js";
import { Combobox } from "../ui/combobox.js";
import { MultiSelect } from "../ui/multi-select.js";
import { DockedSheet } from "../ui/sheet.js";
import { ToggleGroup } from "../ui/toggle.js";
import { isNarrow, Meters, Sankey, useBox, type SankeyProps } from "./sankey.js";
import { buildTree, canOpen, kindLine, nextLevel, openBranch, pathTo, reveal, toggleBranch, type Only, type SankeyMode, type SankeyTree } from "./sankey-layout.js";

export interface SankeyFilter {
  /** "Ministries" */
  label: string;
  /** "ministries", for "All ministries". */
  noun: string;
  /** One option can stand for several boxes (a ministry split across sectors). */
  options: { value: string; label: string; ids: string[]; hint?: string }[];
}
export interface SankeyExplorerProps extends Pick<SankeyProps, "label" | "nodes" | "format" | "titles" | "sides" | "defaultOpen" | "persist" | "className"> {
  /** Share everything under this name: `budget` makes budget.open, budget.selected, budget.mode and budget.filter. */
  bind?: string;
  defaultSelected?: string | null;
  defaultMode?: SankeyMode;
  filter?: SankeyFilter;
  /** What the find box says while empty. */
  find?: string;
  /** "fill" takes its parent's height, "screen" the window's, a number is px. Toolbar included. */
  height?: "fill" | "screen" | number;
}

const NONE: string[] = [];
const MODES = [{ value: "fit", label: "Fit" }, { value: "zoom", label: "Zoom" }];

/** The whole thing in one island: find, filter, fit or zoom, the chart, and a panel about the box you picked. */
export function SankeyExplorer({ bind, nodes, label, format, titles, sides, filter, find = "Find a box", defaultOpen, defaultSelected = null, defaultMode = "fit", height = "fill", persist, className }: SankeyExplorerProps) {
  const key = (name: string) => (bind ? `${bind}.${name}` : undefined);
  const start = useMemo(() => defaultOpen ?? NONE, [defaultOpen]);
  const [open, setOpen] = useValue<string[]>({ defaultValue: start, bind: key("open"), persist }, NONE);
  const [selected, setSelected] = useValue<string | null>({ defaultValue: defaultSelected, bind: key("selected"), persist }, null);
  const [mode, setMode] = useValue<SankeyMode>({ defaultValue: defaultMode, bind: key("mode"), persist }, "fit");
  const [picked, setPicked] = useValue<string[]>({ bind: key("filter"), persist }, NONE);
  const root = useRef<HTMLDivElement>(null);
  const tree = useMemo(() => buildTree(nodes), [nodes]);
  const money = useMemo(() => formatter(format), [format]);
  const size = useBox(root), narrow = size !== null && isNarrow(size);

  const only = useMemo<Only | undefined>(() => filter && { from: filter.options.flatMap((o) => o.ids), show: filter.options.filter((o) => picked.includes(o.value)).flatMap((o) => o.ids) }, [filter, picked]);
  const options = useMemo(() => [...tree.byId.values()].filter((n) => n !== tree.root && n.value > 0).sort((a, b) => a.depth - b.depth || b.value - a.value).map((n) => ({
    value: n.id, label: n.label, hint: money(n.value),
    description: [kindLine(n.kind, n.label), ...pathTo(tree, n.id).slice(1).map((p) => p.label)].filter(Boolean).join(" · "),
    keywords: [...(n.keywords ?? []), ...(n.kind ? [n.kind] : [])],
  })), [tree, money]);

  /** From the find box or the panel: put it on the chart, open it, select it. */
  const goTo = (id: string) => {
    if (!tree.byId.has(id)) return;
    const shown = reveal(tree, open, id);
    setOpen(canOpen(tree, id) ? openBranch(shown, id) : shown);
    setSelected(id);
  };
  const filterTo = (values: string[]) => {
    setPicked(values);
    const ids = filter!.options.filter((o) => values.includes(o.value)).flatMap((o) => o.ids);
    if (ids.length) setOpen(ids.reduce((o, id) => reveal(tree, o, id), open));
  };
  const next = nextLevel(tree, open);
  const same = open.length === start.length && open.every((o) => start.includes(o));
  const pristine = same && !selected && !picked.length && mode === defaultMode;

  return (
    <div ref={root} className={cx("ub-sankey-explorer", className)} data-height={typeof height === "string" ? height : undefined} style={typeof height === "number" ? ({ "--sankey-height": `${height}px` } as CSSProperties) : undefined}>
      <div className="ub-toolbar" data-keep-sheet="" data-density="compact" role="group" aria-label="Chart controls">
        <div className="ub-toolbar-group" data-grow="">
          <Combobox label={find} labelHidden placeholder={find} options={options} mode="jump" onSelect={(o) => goTo(o.value)} />
        </div>
        {filter && (
          <div className="ub-toolbar-group" data-grow="" data-wide-only="">
            <MultiSelect label={filter.label} labelHidden summary="count" noun={filter.noun} options={filter.options} value={picked} onValueChange={filterTo} />
          </div>
        )}
        <div className="ub-toolbar-end">
          {/* first, so it is in sight when the row is too short and slides */}
          <div data-wide-only=""><ToggleGroup label="Layout" labelHidden options={MODES} value={mode} onValueChange={(v) => setMode(v as SankeyMode)} /></div>
          <Button data-wide-only="" size="sm" variant="ghost" icon="layers" disabled={!next.length} title={next.length ? undefined : "Every branch is open"} onClick={() => setOpen(openBranch(open, ...next))}>Open next level</Button>
          <Button data-wide-only="" size="sm" variant="ghost" icon="collapse" disabled={!open.length} onClick={() => { setOpen([]); if (selected && (tree.byId.get(selected)?.depth ?? 0) > 1) setSelected(null); }}>Collapse all</Button>
          <Button size="sm" variant="ghost" icon="undo" disabled={pristine} onClick={() => { setOpen(start); setSelected(null); setPicked([]); setMode(defaultMode); }}>Reset</Button>
        </div>
      </div>
      <div className="ub-docked ub-sankey-main">
        <Sankey label={label} nodes={nodes} format={format} titles={titles} sides={sides} only={only} open={open} onOpenChange={setOpen} selected={selected} onSelectedChange={setSelected} mode={mode} view={size ? (narrow ? "steps" : "chart") : undefined} tapTip={false} />
        <Panel tree={tree} id={narrow ? null : selected} open={open} money={money} format={format} goTo={goTo} close={() => setSelected(null)} toggle={() => { if (selected) setOpen(toggleBranch(tree, open, selected)); }} />
      </div>
    </div>
  );
}

interface PanelProps { tree: SankeyTree; id: string | null; open: string[]; money: (v: number) => string; format?: SankeyProps["format"]; goTo: (id: string) => void; close: () => void; toggle: () => void }

/** About one box, top to bottom: where it sits, its name, how much, how much of what, what it is made of. */
function Panel({ tree, id, open, money, format, goTo, close, toggle }: PanelProps) {
  const node = id === null ? undefined : tree.byId.get(id), hub = node === tree.root;
  const isOpen = !!node && open.includes(node.id), n = node?.kids.length ?? 0, noun = node?.nouns?.[n === 1 ? 0 : 1] ?? (n === 1 ? "part" : "parts");
  const lists = !node ? [] : hub ? [["Comes from", node.kids.filter((k) => k.side === "in")] as const, ["Goes to", node.kids.filter((k) => k.side === "out")] as const] : [["Made up of", node.kids] as const];
  return (
    <DockedSheet className="ub-sankey-panel" value={node ? node.id : null} onValueChange={(v) => { if (typeof v === "string") goTo(v); else close(); }}
      title={node?.label ?? ""} kind={node && kindLine(node.kind, node.label)} path={node && pathTo(tree, node.id).map((p) => ({ label: p.label, value: p.id }))}
      accent={node?.color == null ? undefined : fill(node.color)}
      footer={n > 0 && !hub ? <Button variant="secondary" size="sm" icon={isOpen ? "collapse" : "layers"} onClick={toggle}>{isOpen ? "Close this branch" : `Show its ${n} ${noun} in the chart`}</Button> : undefined}>
      {node && (
        <>
          <p className="ub-sankey-figure">{money(node.value)}</p>
          {!hub && <Meters tree={tree} node={node} />}
          {node.description && <p>{node.description}</p>}
          {lists.map(([title, kids]) => kids.length > 0 && (
            <section key={title}>
              <h3 className="ub-section-label" data-weight="light">{title} <span>{hub ? kids.length : `${n} ${noun}`}</span></h3>
              <BarList format={format} value={null} onValueChange={(v) => { if (v) goTo(v); }} items={[...kids].sort((a, b) => b.value - a.value).map((k) => ({ id: k.id, label: k.label, value: k.value, color: k.color == null ? undefined : fill(k.color) }))} />
            </section>
          ))}
        </>
      )}
    </DockedSheet>
  );
}
