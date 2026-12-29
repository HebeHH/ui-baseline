import { useMemo } from "react";
import { BarChart } from "ui-baseline/charts/bar-chart";
import { ScatterChart } from "ui-baseline/charts/scatter-chart";
import { Treemap } from "ui-baseline/charts/treemap";
import { kept, useChoice } from "./page-dashboard-choice";

const S = { kind: "money", symbol: "S$" } as const;
type Colors = Record<string, number>;
const PART = / \(part\)$/;
const partName = (name: string, split: string[]) => (split.includes(name) ? `${name} (part)` : name);
interface Slim { programme: string; ministry: string; sector: string; amount: number }

/**
 * The lead: sectors, with their ministries inside. The filter takes sectors out; a press picks a ministry.
 * A ministry in `split` has a tile in each of its sectors, so each tile says it is a part, and picking one picks them all.
 */
export function SpendingMap({ rows, colors, split, short, height }: { rows: Slim[]; colors: Colors; split: string[]; short: Record<string, string>; height: number }) {
  const { sectors, ministries, pick } = useChoice();
  const data = useMemo(() => {
    const sums = new Map<string, { id: string; parent: string; label: string; short: string; sector: string; value: number }>();
    for (const r of rows) {
      if (!kept(sectors, r.sector)) continue;
      const id = `${r.ministry}@${r.sector}`, was = sums.get(id);
      if (was) was.value += r.amount; else sums.set(id, { id, parent: r.sector, label: partName(r.ministry, split), short: short[r.ministry] ?? r.ministry, sector: r.sector, value: r.amount });
    }
    const tiles = [...sums.values()];
    return [{ id: "all", parent: null, label: "Ministry spending", sector: null, value: null }, ...[...new Set(tiles.map((t) => t.sector))].map((s) => ({ id: s, parent: "all", label: s, short: s.split(" ")[0]!, sector: s, value: tiles.reduce((n, t) => n + (t.sector === s ? t.value : 0), 0) })), ...tiles];
  }, [rows, sectors, split, short]);
  const picked = (v: string | string[] | null) => pick([v ?? []].flat().map((n) => n.replace(PART, "")));
  return <Treemap data={data} colorBy="sector" colors={colors} levels={2} drill={false} legend="none" height={height} format={S} name="Ministry spending by sector and ministry" highlight={ministries.map((m) => partName(m, split))} onHighlightChange={picked} />;
}

/**
 * Every ministry stays in place; the ones outside the choice go grey, so the scales never move. The dots go by the
 * ministries' short names, because with those there is room to name every one.
 */
export function Concentration({ rows, sectorOf, colors, short, height }: { rows: { ministry: string; amount: number; largest: number; sector: string }[]; /** Every sector a ministry spends in. */ sectorOf: Record<string, string[]>; colors: Colors; short: Record<string, string>; height: number }) {
  const { sectors, ministries, pick } = useChoice();
  const dots = useMemo(() => rows.map((r) => ({ ...r, ministry: short[r.ministry] ?? r.ministry })), [rows, short]);
  const lit = ministries.length ? ministries : sectors.length ? rows.map((r) => r.ministry).filter((m) => sectorOf[m]!.some((s) => sectors.includes(s))) : [];
  const picked = (v: string | string[] | null) => pick([v ?? []].flat().map((n) => rows.find((r) => (short[r.ministry] ?? r.ministry) === n)?.ministry ?? n));
  return <ScatterChart data={dots} x="amount" y="largest" label="ministry" labels={dots.map((d) => d.ministry)} series="sector" colors={colors} legend="none" xScale="log" xFormat={S} format={{ kind: "percent", digits: 0 }} xLabel="Budget (log scale)" yLabel="Share taken by the largest programme" height={height} name="How much of each ministry is one programme" highlight={lit.map((m) => short[m] ?? m)} onHighlightChange={picked} />;
}

/** The biggest programmes in whatever is chosen, so a click on a ministry opens it up here. */
export function TopProgrammes({ rows, colors, count }: { rows: Slim[]; colors: Colors; count: number }) {
  const { sectors, ministries } = useChoice();
  const top = rows.filter((r) => kept(sectors, r.sector) && kept(ministries, r.ministry)).slice(0, count);
  const one = new Set(top.map((r) => r.ministry)).size === 1;
  const data = top.map((r) => ({ name: one ? r.programme : `${r.programme}, ${r.ministry}`, sector: r.sector, amount: r.amount }));
  return (
    // as tall as a full list, so choosing a ministry with one programme moves nothing below
    <div style={{ minHeight: "calc(var(--space-16) * 2.75)" }}>
      {data.length ? <BarChart data={data} label="name" value="amount" colorBy="sector" colors={colors} legend="none" format={S} name="The largest programmes in this choice" /> : <p className="ub-small">No programme is in both choices.</p>}
    </div>
  );
}
