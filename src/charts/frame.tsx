import "ui-baseline/css/chart.css";
import "ui-baseline/css/button.css";
import "ui-baseline/css/table.css";
import "ui-baseline/css/scroll.css";
import { createContext, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { cx } from "../lib/cx.js";
import { formatter, type FormatSpec } from "../lib/format.js";
import { IconButton } from "../ui/button.js";
import { useMounted } from "./use-size.js";

export interface TableColumn { key: string; label: string; /** Set for figures: aligns right and formats. */ format?: FormatSpec }
/** The chart's figures as rows of plain objects, so the table view needs nothing else. */
export interface ChartTableData { columns: TableColumn[]; rows: Record<string, string | number | null | undefined>[]; caption?: string }

export interface ChartFrameProps {
  title?: ReactNode;
  /** What is measured and in what unit: "S$ billion, 2026/27". Don't repeat the title. */
  subtitle?: ReactNode;
  /** Goes under the plot, after "Source: ". */
  source?: ReactNode;
  note?: ReactNode;
  /** Controls for this figure, at the top right. */
  tools?: ReactNode;
  legend?: ReactNode;
  /** row: between title and plot. side: beside the plot. overlay: over the plot's corner. */
  legendPlacement?: "row" | "side" | "overlay";
  /** Adds the chart and table switch. It is a pair of radio buttons and CSS, so it works with no JavaScript. */
  table?: ChartTableData;
  /** Adds a full screen button (shown only where the browser can do it). */
  expand?: boolean;
  /** loading keeps what is drawn and fades it; empty swaps it for a message. */
  state?: "ready" | "loading" | "empty";
  /** The message for an empty chart. */
  emptyText?: ReactNode;
  /** No box: for a chart inside an article or a card. */
  bare?: boolean;
  /** Take the height of the parent, for stage layouts. */
  fill?: boolean;
  className?: string;
  children?: ReactNode;
}

/** The height a chart should take while its frame fills the screen, else null. Only used inside one island. */
export const ExpandedHeight = createContext<number | null>(null);

/** The frame every chart sits in. Order is fixed: title, legend, plot, foot. */
export function ChartFrame({ title, subtitle, source, note, tools, legend, legendPlacement = "row", table, expand, state = "ready", emptyText = "No figures to show for this choice.", bare, fill, className, children }: ChartFrameProps) {
  const id = useId();
  const ref = useRef<HTMLElement>(null);
  const mounted = useMounted();
  const [tall, setTall] = useState<number | null>(null);
  useEffect(() => {
    const change = () => {
      const el = ref.current;
      if (!el || document.fullscreenElement !== el) return setTall(null);
      const plot = el.querySelector<HTMLElement>("[data-view-panel='chart']");
      // what is left under the title and legend, less the foot
      setTall(Math.max(240, window.innerHeight - (el.scrollHeight - (plot?.offsetHeight ?? 0)) - 8));
    };
    document.addEventListener("fullscreenchange", change);
    return () => document.removeEventListener("fullscreenchange", change);
  }, []);
  // drawn hidden until the script runs, so the switch beside it doesn't jump; gone where the browser can't do it
  const canExpand = expand && (!mounted || document.fullscreenEnabled);
  const toggle = () => { if (document.fullscreenElement) void document.exitFullscreen(); else void ref.current?.requestFullscreen(); };
  const hasHead = title || subtitle || tools || table || expand;
  return (
    <figure ref={ref} className={cx("ub-chart-frame", className)} data-bare={bare ? "" : undefined} data-fill={fill ? "" : undefined}
      data-legend={legend && legendPlacement !== "row" ? legendPlacement : undefined} data-state={state === "ready" ? undefined : state}
      aria-labelledby={title ? id : undefined} aria-busy={state === "loading" || undefined}>
      {hasHead && (
        <div className="ub-chart-head">
          <div className="ub-chart-title">{title && <strong id={id}>{title}</strong>}{subtitle && <span>{subtitle}</span>}</div>
          {(tools || table || expand) && (
            <div className="ub-chart-tools" data-density="compact">
              {tools}
              {table && <ViewSwitch name={`${id}-view`} />}
              {canExpand && <IconButton icon={tall ? "collapse" : "expand"} label={tall ? "Exit full screen" : "Show full screen"} size="sm" className={mounted ? undefined : "ub-chart-expand-wait"} disabled={!mounted} onClick={toggle} />}
            </div>
          )}
        </div>
      )}
      {legend && legendPlacement === "row" && legend}
      <div className="ub-chart-body">
        <div className="ub-chart-plot" data-view-panel="chart">
          {state === "empty" ? <p className="ub-chart-empty">{emptyText}</p> : state === "loading" && !children ? <p className="ub-chart-empty" role="status">Loading figures</p>
            : <ExpandedHeight.Provider value={tall}>{children}</ExpandedHeight.Provider>}
          {legendPlacement === "overlay" && legend}
        </div>
        {table && <ChartTable {...table} name={typeof title === "string" ? title : undefined} />}
        {legendPlacement === "side" && legend}
      </div>
      {(source || note) && <figcaption className="ub-chart-foot">{note && <span>{note}</span>}{source && <span>Source: {source}</span>}</figcaption>}
    </figure>
  );
}

function ViewSwitch({ name }: { name: string }) {
  return (
    <span className="ub-chart-switch" role="radiogroup" aria-label="Show as">
      <label className="ub-btn" data-size="sm"><input type="radio" className="ub-sr-only" name={name} value="chart" defaultChecked />Chart</label>
      <label className="ub-btn" data-size="sm"><input type="radio" className="ub-sr-only" name={name} value="table" />Table</label>
    </span>
  );
}

function ChartTable({ columns, rows, caption, name }: ChartTableData & { name?: string }) {
  const fmts = columns.map((c) => (c.format ? formatter(c.format) : null));
  const cell = (v: string | number | null | undefined, f: ((v: number) => string) | null) => (v == null || v === "" ? "–" : f && typeof v === "number" ? f(v) : String(v));
  return (
    <div className="ub-chart-table ub-scroll-cue" data-view-panel="table" tabIndex={0} role="region" aria-label={`Table${name ? `: ${name}` : ""}`}>
      <table className="ub-table" data-density="compact" data-sticky-head="">
        {caption && <caption>{caption}</caption>}
        <thead><tr>{columns.map((c) => <th key={c.key} scope="col" data-num={c.format ? "" : undefined}>{c.label}</th>)}</tr></thead>
        <tbody>
          {rows.map((r, i) => <tr key={i}>{columns.map((c, k) => <td key={c.key} data-num={c.format ? "" : undefined}>{cell(r[c.key], fmts[k]!)}</td>)}</tr>)}
        </tbody>
      </table>
    </div>
  );
}
