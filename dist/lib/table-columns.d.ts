/**
 * How wide a table's columns are, and which ones step aside when it is narrow.
 *
 * Widths are worked out from every row by counting characters, never by
 * measuring, so the server and the browser agree and a filter, a sort or a
 * page turn can't move them. Each column gets a fixed part that its figures or
 * its longest word need, and the columns of words share what is left.
 */
export type Narrow = 
/** Always a column. */
"keep"
/** A quiet line under the first column. */
 | "fold"
/** Gone. Only for something the reader won't miss. */
 | "hide";
export interface ColumnShape {
    label: string;
    isNumber: boolean;
    narrow?: Narrow;
}
/** The first column and two columns of figures stay; the rest fold. With no figures, the second column stays. */
export declare function narrowPlan(columns: readonly ColumnShape[]): Narrow[];
/** The line under the first column. Words speak for themselves; a figure says what it is. */
export declare const foldLine: (parts: ReadonlyArray<{
    label: string;
    isNumber: boolean;
    text: string;
}>) => string;
/** In characters: `fix` is what the column must have, `flex` its share of the room left over. */
export interface ColumnWidth {
    fix: number;
    flex: number;
}
export declare function columnWidths(columns: ReadonlyArray<{
    label: string;
    isNumber: boolean;
    texts: readonly string[];
}>): ColumnWidth[];
