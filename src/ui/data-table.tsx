import "ui-baseline/css/table.css";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { cx } from "../lib/cx.js";
import { formatter, number, type FormatSpec } from "../lib/format.js";
import { norm, type Option } from "../lib/match.js";
import { onShared, setShared, useValue, type ValueProps } from "../state/index.js";
import { Button } from "./button.js";
import { Icon } from "./icon.js";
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
  /** Overrides the filter that the type gives: number none, category multiselect, text search. */
  filter?: "multiselect" | "text" | false;
  /** How a number reads, as data: { kind: "money", symbol: "S$" }. */
  format?: FormatSpec;
  /** Makes the cell a link. {value} is this cell and {any-key} another field of the row: "/ministries/{id}/". */
  href?: string;
  /** Plural, for the filter: "ministries". Default: the label with an s. */
  noun?: string;
  /** The order for sorting and for the filter's list, when the alphabet is wrong: ["Low", "Medium", "High"]. */
  order?: string[];
  /** A bar under each number, against the biggest in the column. */
  bar?: boolean;
  /** Adds up the rows that show, in a last line. */
  total?: boolean;
  /** Shares this column's filter under a name: the values ([]: all) for a multiselect, the words for a search. */
  bind?: string;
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

interface Ready extends Column { type: ColumnType; by: "multiselect" | "text" | false; write: (v: CellValue) => string; max: number; options: Option[] }
function prepare(columns: Column[], rows: Row[]): Ready[] {
  return columns.map((c) => {
    const type = c.type ?? guessType(rows, c.key);
    const numbers = type === "number" ? rows.map((r) => asNumber(r[c.key])).filter((n) => !Number.isNaN(n)) : [];
    const whole = numbers.every(Number.isInteger);
    const spec: FormatSpec | undefined = c.format ?? (type === "number" && whole && /\byear\b/i.test(c.label) ? { kind: "year" } : undefined);
    const fmt = spec ? formatter(spec) : (v: number) => number(v, whole ? 0 : 2);
    const write = (v: CellValue) => (blank(v) ? "–" : type === "number" ? fmt(asNumber(v)) : asText(v));
    const by = c.filter ?? (type === "category" ? "multiselect" : type === "text" ? "text" : false);
    let options: Option[] = [];
    if (by === "multiselect") {
      const tally = new Map<string, number>();
      for (const r of rows) { const v = asText(r[c.key]); tally.set(v, (tally.get(v) ?? 0) + 1); }
      options = [...tally].map(([value, n]) => ({ value, label: value === "" ? "Blank" : type === "number" ? write(value) : value, hint: String(n) })).sort((a, b) => compare({ ...c, type }, a.value, b.value));
    }
    // a filter with one thing to choose is no filter
    return { ...c, type, by: by === "multiselect" && options.length < 2 && c.filter === undefined ? false : by, write, options, max: Math.max(0, ...numbers.map(Math.abs)) };
  });
}
function compare(c: Pick<Column, "order" | "type">, a: CellValue, b: CellValue): number {
  if (c.type === "number") return asNumber(a) - asNumber(b);
  if (c.order) { const at = (v: CellValue) => { const i = c.order!.indexOf(asText(v)); return i < 0 ? c.order!.length : i; }; if (at(a) !== at(b)) return at(a) - at(b); }
  return asText(a).localeCompare(asText(b), "en", { numeric: true });
}
const isOn = (f: string[] | string | undefined) => (Array.isArray(f) ? f.length > 0 : !!norm(f ?? ""));
const plural = (label: string) => { const l = label.toLowerCase(); return l.endsWith("s") ? l : l.endsWith("y") && !/[aeiou]y$/.test(l) ? `${l.slice(0, -1)}ies` : `${l}s`; };
const link = (href: string, row: Row, value: CellValue) => href.replace(/\{([\w-]+)\}/g, (_, k: string) => encodeURIComponent(asText(k === "value" ? value : row[k])));

/** The columns whose filter lives in a shared store, read live. */
function useLinkedFilters(columns: Ready[]) {
  const [linked, setLinked] = useState<Record<string, string[] | string>>({});
  const key = columns.map((c) => `${c.key}=${c.bind ?? ""}`).join();
  useEffect(() => {
    const offs = columns.filter((c) => c.bind && c.by).map((c) => onShared<string[] | string | undefined>(c.bind!, (v) => setLinked((was) => ({ ...was, [c.key]: v ?? "" }))));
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
  const [state, setState] = useValue(props, fallback);
  const linked = useLinkedFilters(columns);
  const filters: TableState["filters"] = { ...state.filters, ...linked };
  const sort = state.sort;

  const active = columns.filter((c) => c.by && isOn(filters[c.key]));
  const filterKey = JSON.stringify([active.map((c) => [c.key, filters[c.key]]), sort]);
  const shown = useMemo(() => {
    const kept = rows.map((row, i) => ({ row, i, id: String(row[rowKey ?? "id"] ?? i) })).filter(({ row }) => active.every((c) => {
      const f = filters[c.key]!;
      if (Array.isArray(f)) return f.includes(asText(row[c.key]));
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

  const wrap = useRef<HTMLDivElement>(null);
  const [fits, setFits] = useState(false);
  useLayoutEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const check = () => setFits((el.firstElementChild as HTMLElement).offsetWidth <= el.clientWidth + 1);
    check();
    if (typeof ResizeObserver === "undefined") return;
    const watch = new ResizeObserver(check);
    watch.observe(el); watch.observe(el.firstElementChild!);
    return () => watch.disconnect();
  }, []);

  const setFilter = (key: string, f: string[] | string) => {
    const next = { ...state.filters };
    if (isOn(f)) next[key] = f; else delete next[key];
    setState({ ...state, filters: next });
  };
  const clear = () => {
    for (const c of columns) if (c.bind && c.by) setShared(c.bind, c.by === "multiselect" ? [] : "");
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
  const filterable = plain ? [] : columns.filter((c) => c.by);

  return (
    <div className={cx("ub-dt", className)} data-density={density}>
      {filterable.length > 0 && (
        <div className="ub-dt-bar" data-density="compact" role="search" aria-label={`Filter ${noun}`}>
          {filterable.map((c) => {
            const own = c.bind ? { bind: c.bind } : null;
            if (c.by === "multiselect") return <MultiSelect key={c.key} label={c.label} noun={c.noun ?? plural(c.label)} options={c.options} {...(own ?? { value: (state.filters[c.key] as string[] | undefined) ?? NONE, onValueChange: (v: string[]) => setFilter(c.key, v) })} />;
            return <SearchInput key={c.key} label={c.label} placeholder={`Search ${c.noun ?? plural(c.label)}…`} {...(own ?? { value: (state.filters[c.key] as string | undefined) ?? "", onValueChange: (v: string) => setFilter(c.key, v) })} />;
          })}
        </div>
      )}
      <div className="ub-dt-status">
        <span aria-live="polite"><strong>{number(shown.length)}</strong>{shown.length !== rows.length && ` of ${number(rows.length)}`} {noun}</span>
        {active.length > 0 && !plain && <Button size="sm" variant="link" onClick={clear}>Clear filters</Button>}
      </div>
      <div ref={wrap} className="ub-table-wrap" data-scroll={scroll === "box" ? "box" : undefined} data-fits={fits && scroll !== "box" ? "" : undefined} role="region" aria-label={caption} tabIndex={fits && scroll !== "box" ? undefined : 0}>
        <table className="ub-table" data-sticky-head="">
          <caption className="ub-sr-only">{caption}</caption>
          <thead><tr>{columns.map((c) => {
            const on = sort?.key === c.key;
            return <th key={c.key} scope="col" data-num={c.type === "number" ? "" : undefined} aria-sort={on ? (sort.dir === "asc" ? "ascending" : "descending") : undefined}><button type="button" className="ub-dt-sort" onClick={() => press(c)}>{c.label}<Icon name={on ? (sort.dir === "asc" ? "sort-asc" : "sort-desc") : "sort"} /></button></th>;
          })}</tr></thead>
          <tbody>
            {view.map(({ row, id }) => (
              <tr key={id} data-row={id}>{columns.map((c) => (
                <td key={c.key} data-num={c.type === "number" ? "" : undefined} data-bar={c.bar ? "" : undefined}>
                  {cell(c, row)}
                  {c.bar && c.max > 0 && <span className="ub-bar" aria-hidden="true"><span style={{ "--share": `${(Math.abs(asNumber(row[c.key])) || 0) / c.max * 100}%` } as React.CSSProperties} /></span>}
                </td>
              ))}</tr>
            ))}
            {!shown.length && <tr className="ub-dt-empty"><td colSpan={columns.length}><p>{rows.length ? `No ${noun} match these filters.` : `No ${noun} yet.`}</p>{active.length > 0 && <Button size="sm" onClick={clear}>Clear filters</Button>}</td></tr>}
          </tbody>
          {totals && shown.length > 0 && (
            <tfoot><tr>{columns.map((c, i) => <td key={c.key} data-num={c.type === "number" ? "" : undefined}>{c.total ? c.write(shown.reduce((n, r) => n + (asNumber(r.row[c.key]) || 0), 0)) : i === 0 ? (active.length ? `Total of these ${number(shown.length)}` : "Total") : null}</td>)}</tr></tfoot>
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
  );
}
const NONE: string[] = [];
