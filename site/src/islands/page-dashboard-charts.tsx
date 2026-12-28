import { useMemo } from "react";
import { BarChart } from "ui-baseline/charts/bar-chart";
import { ScatterChart } from "ui-baseline/charts/scatter-chart";
import { Treemap } from "ui-baseline/charts/treemap";
import { kept, useChoice } from "./page-dashboard-choice";

const S = { kind: "money", symbol: "S$" } as const;
type Colors = Record<string, number>;
interface Slim { programme: string; ministry: string; sector: string; amount: number }

/** The lead: sectors, with their ministries inside. The filter takes sectors out; a click picks a ministry. */
export function SpendingMap({ rows, colors, height }: { rows: Slim[]; colors: Colors; height: number }) {
  const { sectors, ministries, pick } = useChoice();
  const data = useMemo(() => {
    const sums = new Map<string, { id: string; parent: string; label: string; sector: string; value: number }>();
    for (const r of rows) {
      if (!kept(sectors, r.sector)) continue;
      const id = `${r.ministry}@${r.sector}`, was = sums.get(id);
      if (was) was.value += r.amount; else sums.set(id, { id, parent: r.sector, label: r.ministry, sector: r.sector, value: r.amount });
    }
    const tiles = [...sums.values()];
    return [{ id: "all", parent: null, label: "Ministry spending", sector: null, value: null }, ...[...new Set(tiles.map((t) => t.sector))].map((s) => ({ id: s, parent: "all", label: s, sector: s, value: tiles.reduce((n, t) => n + (t.sector === s ? t.value : 0), 0) })), ...tiles];
  }, [rows, sectors]);
  return <Treemap data={data} colorBy="sector" colors={colors} levels={2} drill={false} legend="none" height={height} format={S} name="Ministry spending by sector and ministry" highlight={ministries} onHighlightChange={pick} />;
}

/** Every ministry stays in place; the ones outside the choice go grey, so the scales never move. */
export function Concentration({ rows, sectorOf, colors, height }: { rows: { ministry: string; amount: number; largest: number; sector: string }[]; /** Every sector a ministry spends in. */ sectorOf: Record<string, string[]>; colors: Colors; height: number }) {
  const { sectors, ministries, pick } = useChoice();
  const lit = ministries.length ? ministries : sectors.length ? rows.map((r) => r.ministry).filter((m) => sectorOf[m]!.some((s) => sectors.includes(s))) : [];
  return <ScatterChart data={rows} x="amount" y="largest" label="ministry" series="sector" colors={colors} legend="none" xScale="log" xFormat={S} format={{ kind: "percent", digits: 0 }} xLabel="Budget (log scale)" yLabel="Share taken by the largest programme" height={height} name="How much of each ministry is one programme" highlight={lit} onHighlightChange={pick} />;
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
