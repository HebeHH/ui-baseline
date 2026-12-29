/**
 * Plain functions the charts share: text widths, wrapping, tiers, ticks and
 * label placement. No React and no DOM, so everything here gives the same
 * answer on the server, in the browser and in a test.
 *
 * How one chart stays readable at every width, with and without JavaScript
 * ------------------------------------------------------------------------
 * 1. Across, positions are percentages of the plot; down, they are pixels.
 *    The SVG has no viewBox, so nothing in it is ever scaled: a mark at 34%
 *    is right at any width and text is always the token's size.
 *    (Lines and areas need a path, which can't take percentages. They sit in a
 *    nested <svg viewBox="0 0 1000 H" preserveAspectRatio="none"> and their
 *    strokes don't scale.)
 * 2. What does depend on width (which ticks and labels fit) is a `plan`: a
 *    function of the plot's width in pixels. The server doesn't know the width,
 *    so it runs the plan at the narrowest width of each tier below, draws each
 *    different answer once, and container queries in chart.css show the one that
 *    applies. Nothing can overlap, because the plan was made for the tightest case.
 * 3. After hydration the chart knows its width, so it runs the plan once, for
 *    that width. Heights, margins and scales don't depend on width beyond the
 *    same breakpoints, so all that can change is that a few more labels appear.
 */

/** Container widths where the static chart may change its labels. The first is a card on a 360px phone. */
export const TIERS = [280, 480, 640, 980] as const;
export const tierOf = (width: number) => TIERS.reduce<number>((t, w, i) => (width >= w ? i : t), 0);

/** Text sizes in px at the default root size: --text-2xs, --text-xs, --chart-label-line. */
export const TICK = 11, TEXT = 12, LINE = 15;

// Widths per 1000 em for characters 32 to 126: the wider of Barlow and IBM Plex Sans, so a layout holds in both looks.
const UI = [24,32,42,72,60,93,70,25,34,34,45,60,28,40,28,40,60,60,60,60,60,60,60,60,60,60,34,32,60,60,60,48,90,65,66,63,68,61,57,70,71,40,58,64,57,82,71,71,61,71,64,59,58,68,61,90,62,60,58,38,40,38,60,57,60,54,58,52,58,55,36,54,57,26,25,53,28,88,57,57,58,58,37,49,37,57,50,77,51,50,47,35,32,35,60];
export interface TextStyle { size?: number; /** data: the figures' face. */ face?: "ui" | "data"; bold?: boolean }
/** How wide a line of text will be, in px. Errs on the wide side. */
export function textWidth(text: string, { size = TEXT, face = "ui", bold }: TextStyle = {}): number {
  let w = 0;
  // IBM Plex Mono is 0.6em for every character, and nothing in Barlow Semi Condensed that figures use is wider
  for (const ch of text) w += face === "data" ? 60 : UI[ch.codePointAt(0)! - 32] ?? 62;
  return (w / 100) * size * (bold ? 1.06 : 1);
}

/** Breaks text into at most `max` lines of `width` px, or null when it can't without cutting a word. */
export function wrap(text: string, width: number, max = 2, style?: TextStyle): string[] | null {
  const lines: string[] = [];
  for (const word of text.split(/\s+/).filter(Boolean)) {
    if (textWidth(word, style) > width) return null;
    const last = lines.at(-1);
    if (last !== undefined && textWidth(`${last} ${word}`, style) <= width) lines[lines.length - 1] = `${last} ${word}`;
    else if (lines.push(word) > max) return null;
  }
  return lines;
}
/** The same, but always answers: what doesn't fit ends in "…". For labels that must be there; the full name is in the hover card and the table. */
export function clip(text: string, width: number, max = 1, style?: TextStyle): string[] {
  const whole = wrap(text, width, max, style);
  if (whole) return whole;
  const cut = (s: string) => { let t = s; while (t.length > 1 && textWidth(`${t}…`, style) > width) t = t.slice(0, -1); return `${t.replace(/[\s,&-]+$/, "")}…`; };
  const lines: string[] = [];
  let rest = text.split(/\s+/).filter(Boolean);
  while (lines.length < max - 1 && rest.length && textWidth(rest[0]!, style) <= width) {
    let line = rest.shift()!;
    while (rest.length && textWidth(`${line} ${rest[0]}`, style) <= width) line += ` ${rest.shift()}`;
    lines.push(line);
  }
  return [...lines, cut(rest.join(" "))];
}

/** 0.34 → "34%", with few enough decimals to keep the markup small. */
export const pct = (f: number) => `${Number((f * 100).toFixed(3))}%`;
export const px = (n: number) => Number(n.toFixed(2));

/** Axis labels as short as they can all be: "S$20bn", not "S$20.0bn", when every tick allows it. */
export function tickLabels(ticks: number[], format: (v: number) => string): string[] {
  const full = ticks.map(format), short = full.map((s) => s.replace(/\.0+(?=\D*$)/, ""));
  return full.every((s, i) => short[i] !== s || !/\d\.\d/.test(s)) ? short : full;
}

export interface Tick { f: number; label: string }
/** Which ticks to label at this width: every one, every 2nd, every 4th… counted from the end, so the latest always shows. */
export function thin(ticks: Tick[], width: number, gap = 10): number[] {
  const n = ticks.length, w = ticks.map((t) => textWidth(t.label, { size: TICK }));
  for (let step = 1; step < n; step *= 2) {
    const on = ticks.map((_, i) => i).filter((i) => (n - 1 - i) % step === 0);
    if (on.every((i, k) => k === 0 || (ticks[i]!.f - ticks[on[k - 1]!]!.f) * width >= (w[i]! + w[on[k - 1]!]!) / 2 + gap)) return on;
  }
  return n ? [n - 1] : [];
}

/** Slides labels apart up and down so none overlap; the lowest ranked go first when there isn't room. Returns centres, null for dropped. */
export function declutter(items: { y: number; h: number; rank: number }[], min: number, max: number): (number | null)[] {
  let on = items.map((it, i) => ({ ...it, i }));
  while (on.length && on.reduce((s, it) => s + it.h, 0) > max - min) { const low = Math.min(...on.map((it) => it.rank)); on.splice(on.findLastIndex((it) => it.rank === low), 1); }
  on = on.sort((a, b) => a.y - b.y || a.i - b.i);
  let edge = min;
  for (const it of on) { it.y = Math.max(it.y, edge + it.h / 2); edge = it.y + it.h / 2; }
  edge = max;
  for (const it of on.toReversed()) { it.y = Math.min(it.y, edge - it.h / 2); edge = it.y - it.h / 2; }
  const out: (number | null)[] = items.map(() => null);
  for (const it of on) out[it.i] = it.y;
  return out;
}

export interface Box { x0: number; y0: number; x1: number; y1: number }
export const overlaps = (a: Box, b: Box) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
/**
 * Picks a spot for each label from its own list of candidates, in order. A label
 * never sits on another one or outside `bounds`; where there is a choice it takes the spot
 * covering the fewest marks. Returns the candidate's index, or -1 when none is free.
 */
export function placeLabels(items: Box[][], marks: { x: number; y: number; r: number }[], bounds: Box, taken: Box[] = [], maxCover = Infinity): number[] {
  const used = [...taken];
  return items.map((candidates) => {
    let best = -1, cost = Infinity;
    candidates.forEach((b, i) => {
      if (b.x0 < bounds.x0 || b.x1 > bounds.x1 || b.y0 < bounds.y0 || b.y1 > bounds.y1 || used.some((u) => overlaps(u, b))) return;
      const c = marks.filter((m) => m.x + m.r > b.x0 && m.x - m.r < b.x1 && m.y + m.r > b.y0 && m.y - m.r < b.y1).length;
      if (c <= maxCover && c < cost) { best = i; cost = c; }
    });
    if (best >= 0) used.push(candidates[best]!);
    return best;
  });
}

/** What of the positioned box's surroundings can be seen, in that box's own px. */
export interface Room { x0: number; y0: number; x1: number; y1: number }
/** From the middle of a fingertip to clear of it, in px. */
const FINGER = 28;
/**
 * Where a hover card goes: below right of the point, flipped to the other side when it would leave the box.
 * `beside` keeps it level with the point instead, for charts with a crosshair: below it would cover the dots.
 * `touch` is for a finger, which hides what is under and below it: the card goes above, or beside where that has
 * no room, and may reach past the top or the foot of a low chart. It never leaves the `room` that shows.
 */
export function placeTip(x: number, y: number, w: number, h: number, boxW: number, boxH: number, { gap = 14, edge = 4, beside = false, touch = false, room }: { gap?: number; edge?: number; beside?: boolean; touch?: boolean; room?: Room } = {}): [number, number] {
  const seen = room ?? { x0: 0, y0: 0, x1: boxW, y1: boxH };
  const x0 = Math.max(0, seen.x0) + edge, x1 = Math.min(boxW, seen.x1) - edge;
  const y0 = (touch ? seen.y0 : Math.max(0, seen.y0)) + edge, y1 = (touch ? seen.y1 : Math.min(boxH, seen.y1)) - edge;
  const within = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(v, hi));
  const at = (left: number, top: number): [number, number] => [Math.round(within(left, x0, x1 - w)), Math.round(within(top, y0, y1 - h))];
  if (touch) {
    const level = within(y - h, Math.max(y0, edge), y1 - h), over: [number, number] = [within(x - w / 2, x0, x1 - w), y - FINGER - h];
    const sides: [number, number][] = [[x + FINGER, level], [x - FINGER - w, level]];
    if (x > boxW / 2) sides.reverse();
    const spots = [...(beside ? [...sides, over] : [over, ...sides]), [over[0], y + FINGER] as [number, number]];
    const fits = spots.find(([l, t]) => l >= x0 && l + w <= x1 && t >= y0 && t + h <= y1);
    // no place is clear of the finger: the end of the room furthest from it
    return fits ? at(...fits) : at(over[0], y - y0 > y1 - y ? y0 : y1 - h);
  }
  let left = x + gap, top = y + gap;
  if (left + w > x1) left = x - gap - w;
  if (beside) top = y - h / 2;
  else if (top + h > y1) top = y - gap - h;
  // the box wins over the gap: on a phone the card may touch the point, but it never leaves the chart sideways
  return at(left, top);
}

/** Straight-line fit by least squares: y = a + bx. */
export function fitLine(points: [number, number][]): { a: number; b: number } | null {
  const n = points.length; if (n < 2) return null;
  const mx = points.reduce((s, p) => s + p[0], 0) / n, my = points.reduce((s, p) => s + p[1], 0) / n;
  const sxx = points.reduce((s, p) => s + (p[0] - mx) ** 2, 0); if (!sxx) return null;
  const b = points.reduce((s, p) => s + (p[0] - mx) * (p[1] - my), 0) / sxx;
  return { a: my - b * mx, b };
}

/** One row of data: a plain object. Charts are told which fields to read. */
export type Row = Record<string, unknown>;
export const num = (v: unknown): number | null => (v == null || v === "" || Number.isNaN(Number(v)) ? null : Number(v));
export const str = (v: unknown): string => (v == null ? "" : String(v));
/** The different values of a field, in the order they first appear. That order fixes the colours. */
export const distinct = (rows: Row[], field: string | undefined, fallback = ""): string[] => (field ? [...new Set(rows.map((r) => str(r[field])))] : [fallback]);
