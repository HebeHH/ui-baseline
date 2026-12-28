import "ui-baseline/css/table.css";
import { type ReactNode } from "react";
import { type FormatSpec } from "../lib/format.js";
import { type Narrow } from "../lib/table-columns.js";
import { type ValueProps } from "../state/index.js";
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
export interface Sort {
    key: string;
    dir: "asc" | "desc";
}
/** What `bind` shares: everything that decides which rows show, and in what order. */
export interface TableState {
    filters: Record<string, string[] | string>;
    sort: Sort | null;
}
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
/** number: all numbers. category: the values repeat, and there are few enough to list. text: the rest. */
export declare function guessType(rows: readonly Row[], key: string): ColumnType;
/**
 * A table that supplies its own sorting and filters. Numbers sort, columns
 * whose values repeat get a multiselect, and the rest get a search; a column
 * can say otherwise.
 */
export declare function DataTable(props: DataTableProps): import("react").JSX.Element;
