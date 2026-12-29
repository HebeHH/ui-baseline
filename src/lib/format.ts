/**
 * How every page writes money, shares and counts, so a figure reads the same
 * in a chart label, a tooltip, a table and a side panel.
 */
let locale = "en-NZ";
export const setLocale = (tag: string) => { locale = tag; };

const UNIT = { bn: 1e9, m: 1e6, k: 1e3, "": 1 } as const;
export type Unit = keyof typeof UNIT;
export interface MoneyOptions {
  /** "S$", "NZ$", "€". Default "$". */
  symbol?: string;
  /** The unit the value is already in. Default "bn". */
  unit?: Unit;
  /** Keep more digits, for panels and tables. */
  exact?: boolean;
}

const num = (v: number, digits: number) => v.toLocaleString(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits });

/** S$22.5bn, S$480m, S$9.5m, S$750k: two or three significant figures. */
export function money(value: number | null | undefined, opts: MoneyOptions = {}): string {
  if (value == null || Number.isNaN(value)) return "–";
  const symbol = opts.symbol ?? "$";
  const raw = value * UNIT[opts.unit ?? "bn"];
  const abs = Math.abs(raw), sign = raw < 0 ? "−" : "";
  if (abs === 0) return `${symbol}0`;
  const [scaled, suffix] = abs >= 1e9 ? [abs / 1e9, "bn"] : abs >= 1e6 ? [abs / 1e6, "m"] : abs >= 1e3 ? [abs / 1e3, "k"] : [abs, ""];
  const digits = opts.exact ? (scaled >= 100 ? 1 : 3) : scaled >= 100 ? 0 : scaled >= 1 ? 1 : 2;
  return `${sign}${symbol}${num(scaled, digits)}${suffix}`;
}

/** A share too small for its digits says so, "<0.1%", so it never reads as nothing; a true zero is "0%". */
const percent = (p: number, digits: number) => {
  if (p === 0) return "0%";
  const least = 10 ** -digits;
  return Math.abs(p) >= least ? `${num(p, digits)}%` : `${p > 0 ? "<" : ">−"}${num(least, digits)}%`;
};

/** 16%, 9.4%, <0.1%, 0%, or – when the whole is 0. */
export function share(part: number, whole: number): string {
  if (!whole) return "–";
  const p = (part / whole) * 100;
  return percent(p, Math.abs(p) >= 10 ? 0 : 1);
}

/** "1 programme", "12 programmes". */
export const count = (n: number, noun: string, plural?: string) => `${n.toLocaleString(locale)} ${n === 1 ? noun : plural ?? `${noun}s`}`;

/** A plain number in the site's locale. */
export const number = (v: number, digits = 0) => num(v, digits);

/** +2.4%, −0.8%, 0%: a change with its sign. */
export const change = (ratio: number, digits = 1) => {
  const p = ratio * 100;
  const s = num(Math.abs(p), digits);
  return Number(Math.abs(p).toFixed(digits)) === 0 ? "0%" : `${p > 0 ? "+" : "−"}${s}%`;
};

/** Serialisable formatter names, so an .astro page can pass one to an island (functions can't cross). */
export type FormatSpec =
  | { kind: "money"; symbol?: string; unit?: Unit; exact?: boolean }
  | { kind: "percent"; digits?: number }
  | { kind: "number"; digits?: number; suffix?: string; prefix?: string }
  | { kind: "year" };

export function formatter(spec: FormatSpec = { kind: "number" }): (v: number) => string {
  switch (spec.kind) {
    case "money": return (v) => money(v, spec);
    case "percent": return (v) => percent(v, spec.digits ?? 1);
    case "year": return (v) => String(Math.round(v));
    default: return (v) => `${spec.prefix ?? ""}${num(v, spec.digits ?? 0)}${spec.suffix ?? ""}`;
  }
}
