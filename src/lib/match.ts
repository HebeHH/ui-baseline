/**
 * The one way every search box ranks and marks matches. Shared by the
 * multiselect, the combobox and the command palette.
 *
 * Ranking: exact label, label starts with it, exact keyword, a word starts
 * with it, a keyword starts with it, label contains it, a keyword contains it.
 * Keywords are the quiet search strings (ISO codes, other names, a parent's name).
 */
export interface Option {
  value: string;
  label: string;
  /** Searchable but never shown: "NZ", "Aotearoa". */
  keywords?: string[];
  /** Shown quietly after the label. */
  hint?: string;
  /** Heading this option sits under. */
  group?: string;
  disabled?: boolean;
}

export const norm = (s: string) => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

/** 0 best … 5 worst, -1 no match. */
export function score(option: Pick<Option, "label" | "keywords">, query: string): number {
  const q = norm(query);
  if (!q) return 0;
  const label = norm(option.label), keys = (option.keywords ?? []).map(norm);
  if (label === q) return 0;
  if (label.startsWith(q)) return 1;
  if (keys.includes(q)) return 1.5;
  if (label.split(/[\s\-–,()'’/]+/).some((w) => w.startsWith(q))) return 2;
  if (keys.some((k) => k.startsWith(q))) return 3;
  if (label.includes(q)) return 4;
  if (keys.some((k) => k.includes(q))) return 5;
  return -1;
}

/** Options that match, best first; ties keep their given order. An empty query returns them all. */
export function search<T extends Pick<Option, "label" | "keywords">>(options: readonly T[], query: string): T[] {
  if (!norm(query)) return [...options];
  return options
    .map((o, i) => ({ o, i, s: score(o, query) }))
    .filter((x) => x.s >= 0)
    .sort((a, b) => a.s - b.s || a.i - b.i)
    .map((x) => x.o);
}

/** Splits text into [before, match, after] for a <mark>; match is "" when the hit was on a keyword. */
export function markParts(text: string, query: string): [string, string, string] {
  const q = norm(query);
  const at = q ? norm(text).indexOf(q) : -1;
  // norm() can change length for a few letters; only mark when it didn't
  if (at < 0 || norm(text).length !== text.length) return [text, "", ""];
  return [text.slice(0, at), text.slice(at, at + q.length), text.slice(at + q.length)];
}
