import "ui-baseline/css/table.css";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { cx } from "../lib/cx.js";
import { formatter, number, type FormatSpec } from "../lib/format.js";
import { norm, type Option } from "../lib/match.js";
import { columnWidths, foldLine, narrowPlan, type Narrow } from "../lib/table-columns.js";
import { getShared, onShared, setShared, useValue, type ValueProps } from "../state/index.js";
import { Button } from "./button.js";
import { Icon, type IconName } from "./icon.js";
import { SearchInput } from "./input.js";
import { MultiSelect } from "./multi-select.js";
import { Pagination } from "./pagination.js";

export type CellValue = string | number | boolean | null | undefined;
export type Row = Record<string, CellValue>;
export type ColumnType = "number" | "category" | "text";

export interface Column {
  key: string;
  label: string;
  /** Worked out from the values. Set it when the guess is wrong. */
  type?: ColumnType;
  /** Overrides the filter that the type gives: number none, category multiselect, text search. With `bind`, false hides the control and still follows the shared value. */
  filter?: "multiselect" | "text" | false;
  /** How a number reads, as data: { kind: "money", symbol: "S$" }. */
  format?: FormatSpec;
  /** Makes the cell a link. {value} is this cell and {any-key} another field of the row: "/ministries/{id}/". */
  href?: string;
  /** Plural, for the filter: "ministries". Default: the label with an s. */
  noun?: string;
  /** The order for sorting and for the filter's list, when the alphabet is wrong: ["Low", "Medium", "High"]. */
  order?: string[];
  /** A bar beside each number, against the biggest in the column. */
  bar?: boolean;
  /** Adds up the rows that show, in a last line. */
  total?: boolean;
  /** Shares this column's filter under a name: the values ([]: all) for a multiselect, the words for a search. One value on its own, as a chart shares it, works too. */
  bind?: string;
  /** When the table is narrow: "keep" the column, "fold" it into a line under the first one, or "hide" it. Default: the first column and two of figures stay, the rest fold. */
  narrow?: Narrow;
  /** For people composing in React. */
  render?: (value: CellValue, row: Row) => ReactNode;
}
export interface Sort { key: string; dir: "asc" | "desc" }
/** What `bind` shares: everything that decides which rows show, and in what order. */
export interface TableState { filters: Record<string, string[] | string>; sort: Sort | null }

export interface DataTableProps extends ValueProps<TableState> {
  columns: Column[];
  rows: Row[];
  /** Names the table for screen readers. */
  caption: string;
  /** What a row is, in the plural: "programmes". */
  noun?: string;
  /** The field that identifies a row. Default "id" if there is one, otherwise its position. */
  rowKey?: string;
  /** Shares the ids of the rows that pass the filters, in the order they show, under this name. */
  bindRows?: string;
  sort?: Sort;
  density?: "compact";
  /** Longer than this and it is split into pages, with a "Show all". 0 never splits. */
  pageSize?: number;
  /** "page": the header sticks as the page scrolls. "box": the table scrolls inside its own height. */
  scroll?: "page" | "box";
  /** No filter bar. */
  plain?: boolean;
  className?: string;
}

type Filter = string[] | string | null | undefined;
const NONE: string[] = [];
const blank = (v: CellValue) => v === null || v === undefined || v === "";
const asNumber = (v: CellValue) => (typeof v === "number" ? v : typeof v === "string" && /^[-−]?[\d,]*\.?\d+$/.test(v.trim()) ? Number(v.replace(/,/g, "").replace("−", "-")) : NaN);
const asText = (v: CellValue) => (typeof v === "boolean" ? (v ? "Yes" : "No") : String(v ?? ""));

/** number: all numbers. category: the values repeat, and there are few enough to list. text: the rest. */
export function guessType(rows: readonly Row[], key: string): ColumnType {
  const values = rows.map((r) => r[key]).filter((v) => !blank(v));
  if (!values.length) return "text";
  if (values.every((v) => !Number.isNaN(asNumber(v)))) return "number";
  const repeat = values.length / new Set(values.map(asText)).size, distinct = values.length / repeat;
  return (distinct <= 12 && repeat >= 1.5) || (distinct <= 60 && repeat >= 2) ? "category" : "text";
}

interface Ready extends Column { type: ColumnType; by: "multiselect" | "text" | false; ask: boolean; write: (v: CellValue) => string; max: number; options: Option[] }
function prepare(columns: Column[], rows: Row[]): Ready[] {
  return columns.map((c) => {
    const type = c.type ?? guessType(rows, c.key);
    const numbers = type === "number" ? rows.map((r) => asNumber(r[c.key])).filter((n) => !Number.isNaN(n)) : [];
    const whole = numbers.every(Number.isInteger);
    const spec: FormatSpec | undefined = c.format ?? (type === "number" && whole && /\byear\b/i.test(c.label) ? { kind: "year" } : undefined);
    const fmt = spec ? formatter(spec) : (v: number) => number(v, whole ? 0 : 2);
    const write = (v: CellValue) => (blank(v) ? "–" : type === "number" ? fmt(asNumber(v)) : asText(v));
    const usual = type === "category" ? "multiselect" : type === "text" ? "text" : false;
    const by = c.filter || (c.filter === undefined || c.bind ? usual : false);
    let options: Option[] = [];
    if (by === "multiselect") {
      const tally = new Map<string, number>();
      for (const r of rows) { const v = asText(r[c.key]); tally.set(v, (tally.get(v) ?? 0) + 1); }
      options = [...tally].map(([value, n]) => ({ value, label: value === "" ? "Blank" : type === "number" ? write(value) : value, hint: String(n) })).sort((a, b) => compare({ ...c, type }, a.value, b.value));
    }
    // a filter with one thing to choose is no filter
    const idle = by === "multiselect" && options.length < 2 && c.filter === undefined;
    return { ...c, type, by: idle ? false : by, ask: !!by && !idle && c.filter !== false, write, options, max: Math.max(0, ...numbers.map(Math.abs)) };
  });
}
function compare(c: Pick<Column, "order" | "type">, a: CellValue, b: CellValue): number {
  if (c.type === "number") return asNumber(a) - asNumber(b);
  if (c.order) { const at = (v: CellValue) => { const i = c.order!.indexOf(asText(v)); return i < 0 ? c.order!.length : i; }; if (at(a) !== at(b)) return at(a) - at(b); }
  return asText(a).localeCompare(asText(b), "en", { numeric: true });
}
/** Several of a column's values, or one word a chart shared. */
const picks = (f: Filter) => (Array.isArray(f) ? f : f ? [f] : NONE);
const isOn = (f: Filter) => (Array.isArray(f) ? f.length > 0 : !!norm(f ?? ""));
const plural = (label: string) => { const l = label.toLowerCase(); return l.endsWith("s") ? l : l.endsWith("y") && !/[aeiou]y$/.test(l) ? `${l.slice(0, -1)}ies` : `${l}s`; };
const link = (href: string, row: Row, value: CellValue) => href.replace(/\{([\w-]+)\}/g, (_, k: string) => encodeURIComponent(asText(k === "value" ? value : row[k])));

/** Column widths from all the rows, so filtering, sorting and paging never move them, and what each does when the table is narrow. */
function shapeOf(columns: Ready[], rows: Row[]) {
  const widths = columnWidths(columns.map((c) => {
    const texts = rows.map((r) => c.write(r[c.key]));
    if (c.total) texts.push(c.write(rows.reduce((n, r) => n + (asNumber(r[c.key]) || 0), 0)));
    return { label: c.label, isNumber: c.type === "number", texts };
  }));
  const narrow = narrowPlan(columns.map((c) => ({ label: c.label, isNumber: c.type === "number", narrow: c.narrow })));
  const sum = (of: "fix" | "flex", kept: boolean) => widths.reduce((n, w, i) => (kept && narrow[i] !== "keep" ? n : n + w[of]), 0);
  return {
    narrow,
    cols: widths.map((w, i) => ({ "--fix": w.fix, "--flex": w.flex, "--bar": columns[i]!.bar && columns[i]!.max > 0 ? 1 : 0 }) as React.CSSProperties),
    style: { "--fix-all": sum("fix", false), "--flex-all": sum("flex", false), "--bars": columns.filter((c) => c.bar && c.max > 0).length, "--fix-kept": sum("fix", true), "--flex-kept": sum("flex", true) || 1 } as React.CSSProperties,
  };
}

/** A heading and its sort mark, which stays with the word it stands next to when the heading wraps: the last one, or the first over figures. */
function SortLabel({ text, before, icon }: { text: string; before: boolean; icon: IconName }) {
  const words = text.trim().split(/\s+/), word = before ? words.shift() : words.pop(), rest = words.join(" ");
  return before ? <><span><Icon name={icon} />{word}</span>{rest && ` ${rest}`}</> : <>{rest && `${rest} `}<span>{word}<Icon name={icon} /></span></>;
}

/** The columns whose filter lives in a shared store, read live. */
function useLinkedFilters(columns: Ready[]) {
  const [linked, setLinked] = useState<TableState["filters"]>({});
  const key = columns.map((c) => `${c.key}=${c.bind ?? ""}`).join();
  useEffect(() => {
    const offs = columns.filter((c) => c.bind && c.by).map((c) => onShared<Filter>(c.bind!, (v) => setLinked((was) => ({ ...was, [c.key]: v ?? "" }))));
    return () => offs.forEach((off) => off());
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  return linked;
}

/**
 * A table that supplies its own sorting and filters. Numbers sort, columns
 * whose values repeat get a multiselect, and the rest get a search; a column
 * can say otherwise.
 */
export function DataTable(props: DataTableProps) {
  const { rows, caption, noun = "rows", rowKey, bindRows, sort: firstSort, density, pageSize = 25, scroll = "page", plain, className } = props;
  const columns = useMemo(() => prepare(props.columns, rows), [props.columns, rows]);
  const [fallback] = useState<TableState>(() => ({ filters: {}, sort: firstSort ?? null }));
  const [held, setState] = useValue(props, fallback);
  // another island may have put something else under this name; that is no reason to fall over
  const state: TableState = held && typeof held === "object" && !Array.isArray(held) ? { filters: held.filters ?? {}, sort: held.sort ?? null } : fallback;
  const linked = useLinkedFilters(columns);
  const filters: TableState["filters"] = { ...state.filters, ...linked };
  const sort = state.sort;

  const active = columns.filter((c) => c.by && isOn(filters[c.key]));
  const filterKey = JSON.stringify([active.map((c) => [c.key, filters[c.key]]), sort]);
  const shown = useMemo(() => {
    const kept = rows.map((row, i) => ({ row, i, id: String(row[rowKey ?? "id"] ?? i) })).filter(({ row }) => active.every((c) => {
      const f = filters[c.key]!;
      if (c.by === "multiselect" || Array.isArray(f)) return picks(f).includes(asText(row[c.key]));
      const cell = norm(`${asText(row[c.key])} ${c.write(row[c.key])}`);
      return norm(f).split(/\s+/).every((word) => cell.includes(word));
    }));
    const by = sort && columns.find((c) => c.key === sort.key);
    if (by) kept.sort((a, b) => {
      const x = a.row[by.key], y = b.row[by.key];
      if (blank(x) || blank(y)) return Number(blank(x)) - Number(blank(y)) || a.i - b.i; // blanks last, whichever way
      return compare(by, x, y) * (sort.dir === "asc" ? 1 : -1) || a.i - b.i;
    });
    return kept;
  }, [rows, columns, filterKey, rowKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const idKey = bindRows ? shown.map((r) => r.id).join("\n") : "";
  useEffect(() => { if (bindRows) setShared(bindRows, shown.map((r) => r.id)); }, [bindRows, idKey]); // eslint-disable-line react-hooks/exhaustive-deps

  // a new filter or sort starts again at page one
  const [paging, setPaging] = useState({ key: "", page: 1 });
  const [all, setAll] = useState(false);
  const paged = pageSize > 0 && shown.length > pageSize && !all;
  const pages = Math.ceil(shown.length / (pageSize || 1)), page = paging.key === filterKey ? Math.min(paging.page, pages) : 1;
  const view = paged ? shown.slice((page - 1) * pageSize, page * pageSize) : shown;

  const wrap = useRef<HTMLDivElement>(null), body = useRef<HTMLDivElement>(null);
  const [fits, setFits] = useState(false);
  // the tallest it has been at this width: a filter or a short last page doesn't pull the page up from under the reader
  const tallest = useRef({ of: "", height: 0 });
  const hold = () => {
    const el = body.current;
    if (!el) return;
    const of = `${el.clientWidth} ${all} ${pageSize} ${rows.length}`;
    if (tallest.current.of !== of) { el.style.removeProperty("--hold"); tallest.current = { of, height: 0 }; }
    tallest.current.height = Math.max(tallest.current.height, el.offsetHeight);
    el.style.setProperty("--hold", `${tallest.current.height}px`);
  };
  const latestHold = useRef(hold);
  latestHold.current = hold;
  useLayoutEffect(hold);
  useLayoutEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const check = () => { setFits((el.firstElementChild as HTMLElement).offsetWidth <= el.clientWidth + 1); latestHold.current(); };
    check();
    void document.fonts?.ready.then(() => { tallest.current.of = ""; latestHold.current(); });
    if (typeof ResizeObserver === "undefined") return;
    const watch = new ResizeObserver(check);
    watch.observe(el); watch.observe(el.firstElementChild!);
    return () => watch.disconnect();
  }, []);

  // two boxes typed in before the script came report in one go, so the second builds on the first
  const now = useRef(state);
  now.current = state;
  const setFilter = (key: string, f: string[] | string) => {
    const next = { ...now.current.filters };
    if (isOn(f)) next[key] = f; else delete next[key];
    now.current = { ...now.current, filters: next };
    setState(now.current);
  };
  // a chart that shared one word, or null, is given the same back
  const share = (c: Ready, f: string[] | string) => {
    const was = getShared<Filter>(c.bind!), single = c.by === "multiselect" && (was === null || typeof was === "string");
    setShared<Filter>(c.bind!, single && f.length < 2 ? f[0] ?? null : f);
  };
  const clear = () => {
    for (const c of columns) if (c.bind && c.by) share(c, c.by === "multiselect" ? [] : "");
    setState({ ...state, filters: {} });
  };
  // numbers start with the biggest, words with A; a third press goes back to the given order
  const press = (c: Ready) => {
    const first = c.type === "number" ? "desc" : "asc", second = first === "asc" ? "desc" : "asc";
    setState({ ...state, sort: sort?.key !== c.key ? { key: c.key, dir: first } : sort.dir === first ? { key: c.key, dir: second } : null });
  };

  const totals = columns.some((c) => c.total);
  const cell = (c: Ready, row: Row) => {
    const v = row[c.key];
    if (c.render) return c.render(v, row);
    return c.href && !blank(v) ? <a href={link(c.href, row, v)}>{c.write(v)}</a> : c.write(v);
  };
  const filterable = plain ? [] : columns.filter((c) => c.ask);
  const shape = useMemo(() => shapeOf(columns, rows), [columns, rows]);
  const step = (c: Ready, i: number) => ({ "data-num": c.type === "number" ? "" : undefined, "data-bar": c.bar && c.max > 0 ? "" : undefined, "data-narrow": shape.narrow[i] === "keep" ? undefined : shape.narrow[i] });
  // a filter box that names one value says it for every row, so the line under each needn't
  const said = (c: Ready) => c.by === "multiselect" && c.ask && !plain && picks(filters[c.key]).length === 1;
  const folded = columns.filter((c, i) => shape.narrow[i] === "fold" && !said(c));
  const under = (row: Row) => foldLine(folded.map((c) => ({ label: c.label, isNumber: c.type === "number", text: blank(row[c.key]) ? "" : c.write(row[c.key]) }))) || undefined;
  const clearable = active.length > 0 && !plain;
  // room for the longest it can say, so a filter doesn't nudge the boxes beside it
  const words = String(number(rows.length)).length * 2 + noun.length + 5 + (filterable.length ? 15 : 0);

  return (
    <div className={cx("ub-dt", className)} data-density={density}>
      {(filterable.length > 0 || rows.length > 0) && (
        <div className="ub-dt-bar" data-density="compact">
          {filterable.length > 0 && (
            <div className="ub-dt-filters" role="search" aria-label={`Filter ${noun}`} style={{ "--filters": filterable.length } as React.CSSProperties}>
              {filterable.map((c) => {
                const f = filters[c.key], change = (v: string[] | string) => (c.bind ? share(c, v) : setFilter(c.key, v));
                if (c.by === "multiselect") return <MultiSelect key={c.key} label={c.label} noun={c.noun ?? plural(c.label)} options={c.options} value={picks(f)} onValueChange={change} />;
                return <SearchInput key={c.key} label={c.label} placeholder={`Search ${c.noun ?? plural(c.label)}…`} value={Array.isArray(f) ? f.join(" ") : f ?? ""} onValueChange={change} />;
              })}
            </div>
          )}
          <div className="ub-dt-status" style={{ "--words": words } as React.CSSProperties}>
            <span aria-live="polite"><strong>{number(shown.length)}</strong>{shown.length !== rows.length && ` of ${number(rows.length)}`} {noun}</span>
            {clearable && <Button size="sm" variant="link" onClick={clear}>Clear filters</Button>}
          </div>
        </div>
      )}
      <div ref={body} className="ub-dt-body">
        <div ref={wrap} className="ub-table-wrap" data-fixed="" data-scroll={scroll === "box" ? "box" : undefined} data-fits={fits && scroll !== "box" ? "" : undefined} role="region" aria-label={caption} tabIndex={fits && scroll !== "box" ? undefined : 0}>
          <table className="ub-table" data-sticky-head="" style={shape.style}>
            <caption className="ub-sr-only">{caption}</caption>
            <colgroup>{columns.map((c, i) => <col key={c.key} data-narrow={step(c, i)["data-narrow"]} style={shape.cols[i]} />)}</colgroup>
            <thead><tr>{columns.map((c, i) => {
              const on = sort?.key === c.key;
              return <th key={c.key} scope="col" {...step(c, i)} aria-sort={on ? (sort.dir === "asc" ? "ascending" : "descending") : undefined}><button type="button" className="ub-dt-sort" onClick={() => press(c)}><SortLabel text={c.label} before={c.type === "number"} icon={on ? (sort.dir === "asc" ? "sort-asc" : "sort-desc") : "sort"} /></button></th>;
            })}</tr></thead>
            <tbody>
              {view.map(({ row, id }) => (
                <tr key={id} data-row={id}>{columns.map((c, i) => (
                  <td key={c.key} {...step(c, i)} data-fold={i === 0 ? under(row) : undefined}>
                    {cell(c, row)}
                    {c.bar && c.max > 0 && <span className="ub-bar" aria-hidden="true"><span style={{ "--share": `${(Math.abs(asNumber(row[c.key])) || 0) / c.max * 100}%` } as React.CSSProperties} /></span>}
                  </td>
                ))}</tr>
              ))}
              {!shown.length && <tr className="ub-dt-empty"><td colSpan={columns.length}><p>{rows.length ? `No ${noun} match these filters.` : `No ${noun} yet.`}</p>{active.length > 0 && <Button size="sm" onClick={clear}>Clear filters</Button>}</td></tr>}
            </tbody>
            {totals && shown.length > 0 && (
              <tfoot><tr>{columns.map((c, i) => <td key={c.key} {...step(c, i)}>{c.total ? c.write(shown.reduce((n, r) => n + (asNumber(r.row[c.key]) || 0), 0)) : i === 0 ? (active.length ? `Total of these ${number(shown.length)}` : "Total") : null}</td>)}</tr></tfoot>
            )}
          </table>
        </div>
        {pageSize > 0 && shown.length > pageSize && (
          <div className="ub-dt-foot">
            <span>{paged ? `${number((page - 1) * pageSize + 1)}–${number(Math.min(page * pageSize, shown.length))} of ${number(shown.length)}` : `All ${number(shown.length)} shown`} <Button size="sm" variant="link" onClick={() => setAll(!all)}>{all ? `Show ${pageSize} at a time` : "Show all"}</Button></span>
            {paged && <Pagination count={pages} label={`Pages of ${noun}`} value={page} onValueChange={(n) => { setPaging({ key: filterKey, page: n }); if ((wrap.current?.getBoundingClientRect().top ?? 0) < 0) wrap.current?.scrollIntoView?.({ block: "start" }); }} />}
          </div>
        )}
      </div>
    </div>
  );
}
