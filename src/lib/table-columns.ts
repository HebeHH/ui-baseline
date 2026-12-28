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
  | "keep"
  /** A quiet line under the first column. */
  | "fold"
  /** Gone. Only for something the reader won't miss. */
  | "hide";

export interface ColumnShape { label: string; isNumber: boolean; narrow?: Narrow }

/** The first column and two columns of figures stay; the rest fold. With no figures, the second column stays. */
export function narrowPlan(columns: readonly ColumnShape[]): Narrow[] {
  const spare = columns.some((c, i) => i > 0 && c.isNumber);
  let figures = 0;
  return columns.map((c, i) => (i === 0 ? "keep" : c.narrow ?? (c.isNumber ? (figures++ < 2 ? "keep" : "fold") : !spare && i === 1 ? "keep" : "fold")));
}

/** The line under the first column. Words speak for themselves; a figure says what it is. */
export const foldLine = (parts: ReadonlyArray<{ label: string; isNumber: boolean; text: string }>) =>
  parts.filter((p) => p.text && p.text !== "–").map((p) => (p.isNumber ? `${p.label} ${p.text}` : p.text)).join(" · ");

/** The longer line when a heading breaks over two. */
function twoLines(label: string): number {
  const words = label.split(/\s+/);
  return Math.min(...words.map((_, i) => Math.max(words.slice(0, i + 1).join(" ").length, words.slice(i + 1).join(" ").length)));
}
const longestWord = (s: string) => Math.max(0, ...s.split(/\s+/).map((w) => w.length));

const EDGE = 2.5; // the cell's own padding, in characters
const SORT = 3; // the sort mark beside a heading
const WORD = 14; // a longer word than this may break
const LINE = 44; // a longer text than this wraps, however much room there is

/** In characters: `fix` is what the column must have, `flex` its share of the room left over. */
export interface ColumnWidth { fix: number; flex: number }
export function columnWidths(columns: ReadonlyArray<{ label: string; isNumber: boolean; texts: readonly string[] }>): ColumnWidth[] {
  const widths = columns.map(({ label, isNumber, texts }) => {
    if (isNumber) return { fix: Math.max(...texts.map((t) => t.length), twoLines(label) + SORT, 0) + EDGE, flex: 0 };
    const lengths = texts.map((t) => t.length).sort((a, b) => a - b);
    // nine in ten fit on a line; one very long name shouldn't take the room from the others
    const usual = Math.max(lengths[Math.floor((lengths.length - 1) * 0.9)] ?? 0, label.length + SORT);
    const word = Math.min(WORD, Math.max(longestWord(label) + SORT, ...texts.map(longestWord)));
    return { fix: word + EDGE, flex: Math.max(1, Math.min(LINE, usual) - word) };
  });
  // nothing but figures: they share the room as they share the width
  return widths.some((w) => w.flex) ? widths : widths.map((w) => ({ fix: w.fix, flex: w.fix }));
}
