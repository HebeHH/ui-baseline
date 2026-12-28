/** The budget as flat rows, one per programme, for the dashboard and the comparison page. */
import { budget, ministries, ministryParts, spendingTotal } from "./budget-tree.js";

export interface ProgrammeRow { id: string; programme: string; ministry: string; sector: string; amount: number; share: number; [key: string]: string | number }
const sectorLabel = new Map(budget.sectors.map((s) => [s.id, s.label]));
const short = (s: string) => s.replace(/ Programme$/, "");

export const sectorNames = budget.sectors.map((s) => s.label);
/** Ministries whose programmes are split between sectors, so they show in parts wherever sectors do. */
export const splitMinistries = ministries.filter((m) => m.parts.length > 1).map((m) => m.label);

export const programmeRows: ProgrammeRow[] = ministryParts
  .flatMap((m) => m.programmes.map(([id, , label, amount]) => ({ id, programme: short(label), ministry: m.label, sector: sectorLabel.get(m.sector)!, amount, share: (amount / spendingTotal) * 100 })))
  .sort((a, b) => b.amount - a.amount);

/** One row per ministry: its size, how much of it is one programme, and the sector that most of its money goes to. */
export const ministryRows = ministries.map((m) => {
  const programmes = m.parts.flatMap((p) => p.programmes).sort((a, b) => b[3] - a[3]);
  const main = [...m.parts].sort((a, b) => b.value - a.value)[0]!;
  return { ministry: m.label, amount: m.value, largest: (programmes[0]![3] / m.value) * 100, sector: sectorLabel.get(main.sector)! };
});

/** For the comparison page. Ministries in order of size. */
export interface MinistryDetail { name: string; total: number; sectors: string[]; programmes: [name: string, amount: number][] }
export const ministryDetails: MinistryDetail[] = ministries.map((m) => ({
  name: m.label, total: m.value,
  sectors: [...m.parts].sort((a, b) => b.value - a.value).map((p) => sectorLabel.get(p.sector)!),
  programmes: m.parts.flatMap((p) => p.programmes).sort((a, b) => b[3] - a[3]).map((p) => [short(p[2]), p[3]]),
}));
