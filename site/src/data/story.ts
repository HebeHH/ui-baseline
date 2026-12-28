/**
 * "Follow S$100 through Singapore's budget": every number on the story page, worked out here from the budget file.
 *
 * One coin is S$1 of every S$100 of revenue. Whole coins have to add up to 100, so shares are rounded by the
 * largest remainder: everyone gets the whole dollars below their share, then the coins left over go to whoever is
 * closest to one more. The exact share is always printed beside the coins.
 */
import { hierarchy, treemap, treemapSquarify } from "d3-hierarchy";
import { textWidth, wrap } from "../../../src/charts/geometry.js";
import { money } from "../../../src/lib/format.js";
import type { CoinGroup, CoinStep } from "../islands/page-story-coins.js";
import { budget, ministries, ministryParts, PROGRAMME_SHORT, revenueSources, revenueTotal, sectors, SERIES, SHORT as MINISTRY_SHORT, spendingTotal, surplus, transfersTotal, type Row } from "./budget-tree.js";

const sum = (vs: readonly number[]) => vs.reduce((a, b) => a + b, 0);
/** This many S$bn, out of every S$100 of revenue. */
export const per100 = (bn: number) => (bn / revenueTotal) * 100;
export const dollars = (bn: number) => `S$${per100(bn).toFixed(2)}`;
/** An amount, written as every other page writes it. */
export const sgd = (v: number) => money(v, { symbol: "S$" });

/** Largest remainder: whole numbers in proportion to `values` that add up to `n`. */
export function apportion(values: readonly number[], n: number): number[] {
  const all = sum(values), exact = values.map((v) => (v / all) * n), out = exact.map(Math.floor);
  const next = exact.map((v, i) => [v - Math.floor(v), i] as const).sort((a, b) => b[0] - a[0]);
  for (let k = n - sum(out); k > 0; k--) out[next.shift()![1]]!++;
  return out;
}

/** Cells of a table whose row and column totals are already whole: each cell goes down or up by the least, so both hold. */
export function fit(cells: readonly { row: number; col: number; exact: number }[], rows: readonly number[], cols: readonly number[]): number[] {
  const out = cells.map((c) => Math.floor(c.exact));
  const needRow = rows.map((n, r) => n - sum(out.filter((_, i) => cells[i]!.row === r)));
  const needCol = cols.map((n, c) => n - sum(out.filter((_, i) => cells[i]!.col === c)));
  let top = -1, chosen: number[] = [];
  const walk = (i: number, up: number[], score: number) => {
    if (i === cells.length) { if (score > top && needRow.every((n) => n === 0) && needCol.every((n) => n === 0)) { top = score; chosen = up; } return; }
    const { row, col, exact } = cells[i]!;
    // a row still short by more than it has cells left can't be saved
    if (needRow.some((n, r) => n > cells.slice(i).filter((c) => c.row === r).length)) return;
    if (needRow[row]! > 0 && needCol[col]! > 0) {
      needRow[row]!--; needCol[col]!--;
      walk(i + 1, [...up, i], score + exact % 1);
      needRow[row]!++; needCol[col]!++;
    }
    walk(i + 1, up, score);
  };
  walk(0, [], 0);
  if (top < 0) throw new Error("story: the coins can't match both the ministries and the sectors");
  for (const i of chosen) out[i]!++;
  return out;
}

// ---------- where the coins go ----------
const SMALL = 1; // ministries under this many dollars share a row
const small = ministries.filter((m) => per100(m.value) < SMALL), large = ministries.filter((m) => per100(m.value) >= SMALL);
const NUMBER = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];
const smallTotal = sum(small.map((m) => m.value));

const rowCoins = apportion([...large.map((m) => m.value), smallTotal, transfersTotal, surplus], 100);
const sectorCoins = apportion([...sectors.map((s) => s.value), transfersTotal, surplus], 100);
const [transferCoins, surplusCoins] = rowCoins.slice(-2) as [number, number];
const rowOf = (ministry: string) => { const i = large.findIndex((m) => m.id === ministry); return i < 0 ? large.length : i; };
const parts = sectors.flatMap((s, col) => s.parts.map((p) => ({ ...p, col, row: rowOf(p.ministry), exact: per100(p.value) })));
const partCoins = fit(parts, rowCoins.slice(0, -2), sectorCoins.slice(0, -2));

// Coins are numbered by where they go: sector by sector, then the transfers, then what is left.
interface Coin { sector: string; row: number; ministry?: string }
const coins: Coin[] = [
  ...parts.flatMap((p, i) => Array.from({ length: partCoins[i]! }, () => ({ sector: p.sector, row: p.row, ministry: p.ministry }))),
  ...Array.from({ length: transferCoins }, () => ({ sector: "transfers", row: large.length + 1 })),
  ...Array.from({ length: surplusCoins }, () => ({ sector: "surplus", row: large.length + 2 })),
];
if (coins.length !== 100) throw new Error(`story: ${coins.length} coins, not 100`);
const ALL = coins.map((_, i) => i);
const where = (test: (c: Coin) => boolean) => ALL.filter((i) => test(coins[i]!));
const without = (some: number[]) => ALL.filter((i) => !some.includes(i));
/** Hands `mine` out to `rows` in turn, by largest remainder. */
const deal = (mine: number[], rows: { label: string; short?: string; value: number }[]): CoinGroup[] => {
  let n = 0;
  return apportion(rows.map((r) => r.value), mine.length).map((c, i) => ({ label: rows[i]!.label, short: rows[i]!.short, value: dollars(rows[i]!.value), coins: mine.slice(n, (n += c)) }));
};

const SHORT: Record<string, string> = {
  "Corporate income tax": "Corporate tax", "Investment returns contribution (NIRC)": "Investment returns", "Personal income tax": "Income tax", "COE / vehicle quota premiums": "Vehicle permits", "Foreign worker levy": "Worker levy", "Property / asset taxes": "Property taxes",
  "Social development": "Social", "Security and external relations": "Security", "Economic development": "Economic", "Government administration": "Government",
  "Trade and Industry": "Trade, industry", "National Development": "Development", "Social and Family Development": "Social, family", "Sustainability and the Environment": "Environment", "Digital Development and Information": "Digital", "Culture, Community and Youth": "Culture, youth",
  "Services Programme": "Services", "Ministry of Health Headquarters Programme": "Headquarters", "Health Promotion and Preventive Healthcare Programme": "Prevention",
  "Changi Airport Development Fund": "Changi Airport", "National Productivity Fund": "Productivity", "National Research Fund": "Research", "Financial Sector Development Fund": "Finance sector", "Long-Term Care Support Fund": "Long-term care",
};
const PLAIN: Record<string, string> = { "Investment returns contribution (NIRC)": "Investment returns", "COE / vehicle quota premiums": "Vehicle permits (COE)", "Property / asset taxes": "Property and asset taxes" };
const named = (label: string, value: number) => ({ label: PLAIN[label] ?? label.replace(/ Programme$/, ""), short: SHORT[label], value });
const kids = (rows: Row[], id: string) => rows.filter((r) => r[1] === id).sort((a, b) => b[3] - a[3]);

// ---------- the seven steps ----------
const SOURCES = 8;
const others = revenueSources.slice(SOURCES), RETURNS = "rv:nirc", TAX = 6, INVESTED = 7; // two colours the spending side doesn't use
const sourceRows = [...revenueSources.slice(0, SOURCES).map((s) => named(s.label, s.value)), { label: `${NUMBER[others.length]} smaller sources`, short: `${NUMBER[others.length]} others`, value: sum(others.map((s) => s.value)) }];
const sourceGroups = deal(ALL, sourceRows);
const invested = sourceGroups[revenueSources.findIndex((s) => s.id === RETURNS)]!.coins;

const sectorSlots = coins.map((c) => SERIES[c.sector]!);
const only = (mine: number[]) => sectorSlots.map((s, i) => (mine.includes(i) ? s : -1));
const ends = [{ id: "transfers", label: "Special transfers and top-ups", short: "Transfers", value: transfersTotal }, { id: "surplus", label: "Budget surplus", short: "Surplus", value: surplus }];
const places = [...sectors.map((s) => ({ id: s.id, ...named(s.label, s.value) })), ...ends];
const byPlace = (order: string[]): CoinGroup[] => order.map((id) => { const p = places.find((x) => x.id === id)!; return { label: p.label, short: p.short, value: dollars(p.value), coins: where((c) => c.sector === id) }; });
const ministryRows = [...large.map((m) => named(m.label, m.value)), { label: `${NUMBER[small.length]} under S$1 each`, short: `${NUMBER[small.length]} smallest`, value: smallTotal }, ...ends];

const find = (id: string) => ministries.find((m) => m.id === id)!;
export const health = find("sp:h-O"), defence = find("sp:h-J"), family = find("sp:h-I"), manpower = find("sp:h-S");
const healthCoins = where((c) => c.ministry === health.id), extraCoins = where((c) => c.sector === "transfers");
export const healthParts = kids(budget.spending, health.id).map((r) => ({ label: r[2], value: r[3] }));
export const funds = kids(budget.transfers, "tr:fund").map((r) => ({ label: r[2], value: r[3] }));
export const transferTo = Object.fromEntries(kids(budget.transfers, "tr:t").map((r) => [r[0].slice(3), r[3]])) as Record<"house" | "biz" | "fund", number>;
const rest = (mine: number[], value: number): CoinGroup => ({ label: "Everything else", value: dollars(revenueTotal - value), coins: without(mine) });
const whole = [{ label: "", value: "", coins: ALL }];

export const sources = { returns: revenueSources.find((s) => s.id === RETURNS)!.value, corporate: revenueSources.find((s) => s.id === "rv:r0")!.value, personal: revenueSources.find((s) => s.id === "rv:r1")!.value, gst: revenueSources.find((s) => s.id === "rv:r6")!.value };
export const sector = Object.fromEntries(places.map((p) => [p.id, p.value]));
export const smallest = { names: small.map((m) => m.label), total: smallTotal };

/** The groups a step is about; the others step back. */
const lit = (...labels: string[]) => ({ lit: labels });
const label = (id: string) => places.find((p) => p.id === id)!.label;
// `figure` only where no row says the same number: the first row of most steps is the one its title is about
export const coinSteps: CoinStep[] = [
  { as: "block", figure: "S$100", caption: `stands for ${sgd(revenueTotal)}`, note: "One coin is S$1 of every S$100", groups: whole, slots: ALL.map(() => TAX) },
  { as: "rows", caption: "Where the S$100 comes from", ...lit(sourceRows[0]!.label), key: [{ label: "Taxes, fees and charges", slot: TAX }, { label: "Investment returns", slot: INVESTED }], groups: sourceGroups, slots: ALL.map((i) => (invested.includes(i) ? INVESTED : TAX)) },
  { as: "clusters", caption: "What the S$100 is for", ...lit(label("social")), groups: byPlace(["social", "security", "economic", "transfers", "govt", "surplus"]), slots: sectorSlots },
  { as: "rows", caption: "Who gets the S$100", ...lit(defence.label), key: places.map((p) => ({ label: p.short!, slot: SERIES[p.id]! })), groups: ministryRows.map((r, i) => ({ label: r.label, short: r.short, value: dollars(r.value), coins: where((c) => c.row === i) })), slots: sectorSlots },
  { as: "rows", figure: dollars(health.value), caption: `goes to Health, ${sgd(health.value)} in all`, ...lit(named(healthParts[0]!.label, 0).label), note: "The ministry's three programmes", groups: deal(healthCoins, healthParts.map((p) => named(p.label, p.value))), rest: rest(healthCoins, health.value), slots: only(healthCoins) },
  { as: "rows", figure: dollars(transfersTotal), caption: "goes to transfers and top-ups", ...lit(...funds.map((f) => named(f.label, 0).label)), note: "A share too small for a coin shows only its figure", groups: deal(extraCoins, [...funds.map((f) => named(f.label, f.value)), { label: "Households", value: transferTo.house }, { label: "Businesses", value: transferTo.biz }]), rest: rest(extraCoins, transfersTotal), slots: only(extraCoins) },
  { as: "bands", caption: "Where it goes, and what is left", ...lit(label("surplus")), groups: byPlace(["social", "security", "economic", "govt", "transfers", "surplus"]), slots: sectorSlots },
];
for (const s of coinSteps) for (const l of s.lit ?? []) if (!s.groups.some((g) => g.label === l)) throw new Error(`story: no row is called ${l}`);
// every step must show every coin once
for (const [i, s] of coinSteps.entries()) {
  const seen = [...s.groups, ...(s.rest ? [s.rest] : [])].flatMap((g) => g.coins).sort((a, b) => a - b);
  if (seen.length !== 100 || seen.some((c, k) => c !== k)) throw new Error(`story: step ${i} doesn't show each coin once`);
}

/** For the tables at the foot of the page. */
export const sourceTable = sourceRows.map((r, i) => ({ name: r.label, amount: r.value, share: per100(r.value), coins: sourceGroups[i]!.coins.length }));
export const spendingTable = ministryRows.map((r, i) => ({ name: r.label, amount: r.value, share: per100(r.value), coins: rowCoins[i]! }));

// ---------- the second graphic: every programme as a block ----------
interface Leaf { label: string; ministry: string; sector: string; value: number }
export const programmes: Leaf[] = ministryParts.flatMap((m) => (m.programmes.length ? m.programmes : [[m.id, null, m.label, m.value] as Row]).map((r) => ({ label: r[2].replace(/ Programme$/, ""), ministry: m.label, sector: m.sector, value: r[3] }))).sort((a, b) => b.value - a.value);
/** The fewest programmes that make up more than half. */
export const half = programmes.findIndex((_, i) => sum(programmes.slice(0, i + 1).map((p) => p.value)) > spendingTotal / 2) + 1;
export const halfTotal = sum(programmes.slice(0, half).map((p) => p.value));
/** The most programmes, counted from the smallest, that together are still under the biggest one: a round number of them. */
const TAIL = 100;
export const tail = { count: TAIL, total: sum(programmes.slice(-TAIL).map((p) => p.value)) };
if (tail.total >= programmes[0]!.value) throw new Error("story: the smallest programmes are no longer under the biggest one");

export interface Tile extends Leaf { x: number; y: number; w: number; h: number; /** The steps that pick it out, by id. */ on: string }
interface Group { kids: (Group | Leaf)[] }
/**
 * Sector by sector, as on the dashboard, and biggest first in each, so a colour is one region. Laid out for one
 * typical window on each side of the breakpoint; the page stretches it to the real one.
 */
export const tiles = (width: number, height: number): Tile[] => {
  const bySector: Group = { kids: sectors.map((s) => ({ kids: programmes.filter((p) => p.sector === s.id) })) };
  const root = hierarchy<Group | Leaf>(bySector, (d) => ("kids" in d ? d.kids : undefined)).sum((d) => ("value" in d ? d.value : 0)).sort((a, b) => b.value! - a.value!);
  return treemap<Group | Leaf>().size([width, height]).tile(treemapSquarify.ratio(1.2))(root).leaves().map((n) => {
    const leaf = n.data as Leaf, i = programmes.indexOf(leaf);
    return { ...leaf, x: n.x0, y: n.y0, w: n.x1 - n.x0, h: n.y1 - n.y0, on: [i < half && "half", (i === 0 || i >= programmes.length - TAIL) && "tail"].filter(Boolean).join(" ") };
  });
};

/** Several ministries have a programme with one of these names, so it goes with the ministry's. */
const SHARED = ["Administration", "Services", "Corporate Services"];
export const fullName = ({ label, ministry }: Pick<Leaf, "label" | "ministry">) => (SHARED.includes(label) ? `${MINISTRY_SHORT[ministry] ?? ministry} ${label.toLowerCase()}` : label);
/** The three sizes of a tile's text: letters in px, and what the padding takes across and down. The page's CSS has the same. */
const SET = { big: { size: 21, x: 32, y: 24 }, base: { size: 12, x: 12, y: 8 }, small: { size: 11, x: 6, y: 4 } } as const;
export interface TileName { /** The windows it is for; none when it is the same in both. */ in?: string; size: keyof typeof SET; text: string; value: string }
/** What a tile this many px big can say: its whole name if that fits, else a shorter one, with the amount if there is a line left for it. */
export function nameTile(t: Leaf, w: number, h: number): Omit<TileName, "in"> | null {
  const amount = sgd(t.value), names = [fullName(t), ...(PROGRAMME_SHORT[t.label] ?? (t.label === "Administration" ? [fullName(t).replace("administration", "admin")] : t.label === "Services" ? [] : [t.label]))];
  const fits = (text: string, size: keyof typeof SET, withAmount: boolean) => {
    const s = SET[size], room = w - s.x, rows = Math.floor((h - s.y) / (s.size * 1.25)) - Number(withAmount);
    return rows > 0 && !!wrap(text, room, Math.min(4, rows), { size: s.size, bold: true }) && (!withAmount || textWidth(amount, { size: s.size, face: "data" }) <= room);
  };
  if (w >= 300 && h >= 130 && fits(names[0]!, "big", true)) return { size: "big", text: names[0]!, value: amount };
  for (const text of names) for (const withAmount of [true, false]) for (const size of ["base", "small"] as const) if (fits(text, size, withAmount)) return { size, text, value: withAmount ? amount : "" };
  return null;
}
/**
 * The map is laid out twice, for a wide window and a narrow one, and CSS stretches each to the window it gets. Names
 * depend on px, so each is named twice as well: for the smallest map in each half of its range.
 */
export const maps = [
  { kind: "wide", w: 1320, h: 800, windows: { wide: [1320, 670], mid: [940, 670] } },
  { kind: "narrow", w: 460, h: 330, windows: { tablet: [600, 330], phone: [320, 270] } },
].map(({ kind, w, h, windows }) => ({
  kind, w, h,
  tiles: tiles(w, h).map((t) => {
    const names = Object.entries(windows).map(([at, [mw, mh]]) => ({ in: at, ...nameTile(t, (t.w * mw!) / w, (t.h * mh!) / h) })).filter((n): n is TileName => "text" in n);
    const [a, b] = names, same = a && b && a.text === b.text && a.size === b.size && a.value === b.value;
    return { ...t, names: same ? [{ ...a, in: undefined }] : names };
  }),
}));
