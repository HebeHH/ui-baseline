/**
 * How every page writes money, shares and counts, so a figure reads the same
 * in a chart label, a tooltip, a table and a side panel.
 */
let locale = "en-NZ";
export const setLocale = (tag) => { locale = tag; };
const UNIT = { bn: 1e9, m: 1e6, k: 1e3, "": 1 };
const num = (v, digits) => v.toLocaleString(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits });
/** S$22.5bn, S$480m, S$9.5m, S$750k: two or three significant figures. */
export function money(value, opts = {}) {
    if (value == null || Number.isNaN(value))
        return "–";
    const symbol = opts.symbol ?? "$";
    const raw = value * UNIT[opts.unit ?? "bn"];
    const abs = Math.abs(raw), sign = raw < 0 ? "−" : "";
    if (abs === 0)
        return `${symbol}0`;
    const [scaled, suffix] = abs >= 1e9 ? [abs / 1e9, "bn"] : abs >= 1e6 ? [abs / 1e6, "m"] : abs >= 1e3 ? [abs / 1e3, "k"] : [abs, ""];
    const digits = opts.exact ? (scaled >= 100 ? 1 : 3) : scaled >= 100 ? 0 : scaled >= 1 ? 1 : 2;
    return `${sign}${symbol}${num(scaled, digits)}${suffix}`;
}
/** A share too small for its digits says so, "<0.1%", so it never reads as nothing; a true zero is "0%". */
const percent = (p, digits) => {
    if (p === 0)
        return "0%";
    const least = 10 ** -digits;
    return Math.abs(p) >= least ? `${num(p, digits)}%` : `${p > 0 ? "<" : ">−"}${num(least, digits)}%`;
};
/** 16%, 9.4%, <0.1%, 0%, or – when the whole is 0. */
export function share(part, whole) {
    if (!whole)
        return "–";
    const p = (part / whole) * 100;
    return percent(p, Math.abs(p) >= 10 ? 0 : 1);
}
/** "1 programme", "12 programmes". */
export const count = (n, noun, plural) => `${n.toLocaleString(locale)} ${n === 1 ? noun : plural ?? `${noun}s`}`;
/** A plain number in the site's locale. */
export const number = (v, digits = 0) => num(v, digits);
/** +2.4%, −0.8%, 0%: a change with its sign. */
export const change = (ratio, digits = 1) => {
    const p = ratio * 100;
    const s = num(Math.abs(p), digits);
    return Number(Math.abs(p).toFixed(digits)) === 0 ? "0%" : `${p > 0 ? "+" : "−"}${s}%`;
};
/** A time of day from minutes after midnight: 8:52am, 6pm, noon, midnight. Past 24 hours it wraps. */
export const clock = (minutes) => {
    const m = ((Math.round(minutes) % 1440) + 1440) % 1440, h = Math.floor(m / 60), rest = m % 60;
    if (m === 0)
        return "midnight";
    if (m === 720)
        return "noon";
    return `${h % 12 || 12}${rest ? `:${String(rest).padStart(2, "0")}` : ""}${h < 12 ? "am" : "pm"}`;
};
/** A length of time, always in the same words: 45 s, 1 min 15 s, 14 min, 1 h 10 min, 2 days 3 h. Two units at most; no seconds from ten minutes up. */
export function duration(value, unit = "min") {
    const sign = value < 0 ? "−" : "";
    let s = Math.round(Math.abs(value) * { s: 1, min: 60, h: 3600 }[unit]);
    if (s >= 86400)
        s = Math.round(s / 3600) * 3600;
    else if (s >= 600)
        s = Math.round(s / 60) * 60;
    const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60), left = s % 60;
    const parts = d ? [count(d, "day"), h && `${h} h`] : h ? [`${h} h`, m && `${m} min`] : m ? [`${m} min`, left && `${left} s`] : [unit === "s" || left ? `${left} s` : `0 ${unit}`];
    return sign + parts.filter(Boolean).join(" ");
}
export function formatter(spec = { kind: "number" }) {
    switch (spec.kind) {
        case "money": return (v) => money(v, spec);
        case "percent": return (v) => percent(v, spec.digits ?? 1);
        case "clock": return clock;
        case "duration": return (v) => duration(v, spec.unit);
        case "year": return (v) => String(Math.round(v));
        default: return (v) => `${spec.prefix ?? ""}${num(v, spec.digits ?? 0)}${spec.suffix ?? ""}`;
    }
}
