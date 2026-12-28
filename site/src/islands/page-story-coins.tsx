// A hundred coins that sort themselves. It is handed steps as data and reads which one from shared state,
// so it knows nothing about budgets or about scrolling: a slider bound to the same name would drive it too.
import "ui-baseline/css/legend.css";
import "ui-baseline/css/card.css";
import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { fill } from "ui-baseline/lib/chart-theme";
import { useShared } from "ui-baseline/state";

export interface CoinGroup { label: string; /** For narrow screens. */ short?: string; value: string; /** Which coins, by index. */ coins: number[] }
export interface CoinStep {
  /**
   * block     all of them in a square
   * bands     the same square, with each group named beside its rows
   * rows      a line of coins per group
   * clusters  a pile of coins per group, three across
   */
  as: "block" | "bands" | "rows" | "clusters";
  figure: string;
  caption: string;
  /** One line under the field, or a colour key. */
  note?: string;
  key?: { label: string; slot: number }[];
  groups: CoinGroup[];
  /** Coins that step back: small and grey along the bottom. */
  rest?: CoinGroup;
  /** Colour slot of each coin; −1 is grey. */
  slots: number[];
}
export interface CoinFieldProps { steps: CoinStep[]; /** The Scrolly's bind. */ bind: string }

type Spot = [x: number, y: number, r: number];
interface Tag { group: CoinGroup; x: number; y: number; w: number; h: number; as: "row" | "pile" | "rest" }
export interface Plan { spots: Spot[]; tags: Tag[] }
const SERVER = { w: 860, h: 660 };
const BIGGEST = 64; // past this a coin stops looking like one of a hundred
const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
/** The option with the biggest coin. A later one has to beat an earlier one by `margin`. */
const best = (options: number[], size: (n: number) => number, margin = 1) => options.reduce((a, b) => (size(b) > size(a) * margin + 0.01 ? b : a));

/** Where every coin and label goes in a box this big. Pure, so it can be tested and drawn without a browser. */
export function plan(step: CoinStep, w: number, h: number): Plan {
  const spots: Spot[] = [], tags: Tag[] = [], narrow = w < 560;
  const put = (coin: number, x: number, y: number, d: number) => { spots[coin] = [x, y, d * 0.46]; };

  if (step.rest) {
    const { rest } = step, title = narrow ? 16 : 22, room = h * 0.2 - title;
    const size = (lines: number) => Math.min(w / Math.ceil(rest.coins.length / lines), room / lines);
    const lines = best(range(1, 5), size), d = size(lines), across = Math.ceil(rest.coins.length / lines), top = h - lines * d;
    rest.coins.forEach((c, i) => put(c, (i % across + 0.5) * d, top + (Math.floor(i / across) + 0.5) * d, d));
    tags.push({ group: rest, x: 0, y: top - title, w, h: title, as: "rest" });
    h = top - title - (narrow ? 8 : 24);
  }

  const as = step.as === "bands" && narrow ? "rows" : step.as; // no room for names beside the square
  if (as === "block" || as === "bands") {
    const d = Math.min(h, as === "bands" ? w - 210 : w) / 10, left = narrow ? (w - d * 10) / 2 : 0;
    let n = 0;
    for (const group of step.groups) {
      const middle = (n + group.coins.length / 2) / 10;
      for (const c of group.coins) { put(c, left + (n % 10 + 0.5) * d, (Math.floor(n / 10) + 0.5) * d, d); n++; }
      if (as === "bands") tags.push({ group, x: d * 10 + 20, y: middle * d - 20, w: w - d * 10 - 20, h: 40, as: "pile" });
    }
  } else if (as === "rows") {
    const name = narrow ? Math.round(w * 0.52) : Math.min(300, Math.round(w * 0.38)), gap = narrow ? 8 : 16, most = Math.max(...step.groups.map((g) => g.coins.length));
    const full = h / step.groups.length;
    const size = (lines: number) => Math.min((w - name - gap) / Math.ceil(most / lines), (full * 0.86) / lines, BIGGEST);
    // one line is easiest to compare, so a second has to make the coins clearly bigger
    const lines = best(range(1, 4), size, 1.3), d = size(lines), row = Math.min(full, lines * d + 56);
    step.groups.forEach((group, i) => {
      const y = (i + 0.5) * row;
      group.coins.forEach((c, j) => put(c, name + gap + (Math.floor(j / lines) + 0.5) * d, y + (j % lines - (lines - 1) / 2) * d, d));
      tags.push({ group, x: 0, y: y - row / 2, w: name, h: row, as: "row" });
    });
  } else {
    const across = 3, cell = w / across, title = narrow ? 32 : 48, gap = narrow ? 8 : 24;
    const shelves = range(0, Math.ceil(step.groups.length / across) - 1).map((i) => step.groups.slice(i * across, (i + 1) * across));
    const tall = (cols: number) => shelves.map((s) => Math.ceil(Math.max(...s.map((g) => g.coins.length)) / cols));
    const size = (cols: number) => Math.min((cell - gap) / cols, (h - shelves.length * title - (shelves.length - 1) * gap) / tall(cols).reduce((a, b) => a + b, 0), BIGGEST);
    const cols = best(range(3, 14), size), d = size(cols), deep = tall(cols);
    let y = 0;
    shelves.forEach((shelf, s) => {
      shelf.forEach((group, i) => {
        tags.push({ group, x: i * cell, y, w: cell - gap, h: title, as: "pile" });
        group.coins.forEach((c, j) => put(c, i * cell + (j % cols + 0.5) * d, y + title + (Math.floor(j / cols) + 0.5) * d, d));
      });
      y += title + deep[s]! * d + gap;
    });
  }
  return { spots, tags };
}

const px = (v: number) => Math.round(v * 100) / 100;

export function CoinField({ steps, bind }: CoinFieldProps) {
  const [shared] = useShared<number>(`${bind}.step`, { initial: 0 });
  const at = Math.min(steps.length - 1, Math.max(0, shared ?? 0)), step = steps[at]!;
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<typeof SERVER | null>(null);
  // coins glide when the step changes, and jump when the box does: a window being resized shouldn't stir them
  const [last, setLast] = useState({ at, size, glide: false });
  if (last.at !== at || last.size !== size) setLast({ at, size, glide: last.size === size });

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => {
      const w = Math.floor(el.clientWidth), h = Math.floor(el.clientHeight);
      if (w > 0 && h > 0) setSize((was) => (was && was.w === w && was.h === h ? was : { w, h }));
    };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  const { w, h } = size ?? SERVER, { spots, tags } = plan(step, w, h), narrow = w < 560;
  const said = [...step.groups, ...(step.rest ? [step.rest] : [])].filter((g) => g.label).map((g) => `${g.label} ${g.value}`).join(", ");
  return (
    <figure className="story-coins-figure" data-narrow={narrow ? "" : undefined}>
      <figcaption><strong>{step.figure}</strong><span>{step.caption}</span></figcaption>
      <div ref={box} className="story-coins-field">
        <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={`${step.figure} ${step.caption}. ${said}`} data-glide={last.glide ? "" : undefined}>
          {spots.map(([x, y, r], i) => <circle key={i} r={1} data-quiet={step.slots[i]! < 0 ? "" : undefined} style={{ "--i": i, transform: `translate(${px(x)}px, ${px(y)}px) scale(${px(r)})`, fill: step.slots[i]! < 0 ? undefined : fill(step.slots[i]!) } as CSSProperties} />)}
        </svg>
        {/* text needs the real box: before the first measurement only the first step, which has none, is ever drawn */}
        {size && <div key={at} className="story-coins-tags" aria-hidden="true">{tags.map((t) => t.group.label && <p key={t.group.label} data-as={t.as} style={{ left: px(t.x), top: px(t.y), width: px(t.w), height: px(t.h) }}><b>{narrow ? t.group.short ?? t.group.label : t.group.label}</b><span>{t.group.value}</span></p>)}</div>}
      </div>
      <div className="story-coins-foot">
        {step.note && <span>{step.note}</span>}
        {step.key?.map((k) => <span key={k.label} className="ub-legend-item"><i className="ub-swatch" data-shape="dot" style={{ "--swatch": fill(k.slot) } as CSSProperties} />{k.label}</span>)}
      </div>
    </figure>
  );
}
