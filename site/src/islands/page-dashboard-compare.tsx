import "ui-baseline/css/table.css";
import "ui-baseline/css/text.css";
import { BarChart } from "ui-baseline/charts/bar-chart";
import { series } from "ui-baseline/lib/chart-theme";
import { count, money, number, share } from "ui-baseline/lib/format";
import { useShared } from "ui-baseline/state";
import { BarList } from "ui-baseline/ui/bars";
import { PullFigure } from "ui-baseline/ui/figure";
import { NativeSelect } from "ui-baseline/ui/native-select";
import type { MinistryDetail } from "../data/dashboard";

const S = { kind: "money", symbol: "S$" } as const;
const sgd = (v: number) => money(v, S);
/** Colour says which side, not which sector: two slots the sectors don't use. */
const SLOT = { a: 6, b: 7 } as const;
const ROWS = 8;
type Side = keyof typeof SLOT;
interface Common { ministries: MinistryDetail[]; start: Record<Side, string> }

function usePair({ ministries, start }: Common) {
  const [a, setA] = useShared<string>("compare.a", { initial: start.a, persist: "url" });
  const [b, setB] = useShared<string>("compare.b", { initial: start.b, persist: "url" });
  // the address can hold anything, so an unknown name falls back to the first choice
  const find = (name: string, or: string) => ministries.find((m) => m.name === name) ?? ministries.find((m) => m.name === or)!;
  return { a: find(a, start.a), b: find(b, start.b), setA, setB };
}
/** The eight largest programmes, and the rest added up. */
const bars = (m: MinistryDetail) => {
  const top = m.programmes.slice(0, ROWS), rest = m.programmes.slice(ROWS);
  return [...top.map(([label, value]) => ({ label, value })), ...(rest.length ? [{ label: count(rest.length, "smaller programme"), value: rest.reduce((n, p) => n + p[1], 0) }] : [])];
};

/** The heading of a half: which ministry, and what it gets. For the Split layout's head slots. */
export function Pick({ side, label, ...common }: Common & { side: Side; label: string }) {
  const { a, b, setA, setB } = usePair(common);
  const me = side === "a" ? a : b, other = side === "a" ? b : a;
  return (
    <div className="compare-pick">
      <NativeSelect label={label} labelHidden size="lg" value={me.name} onValueChange={side === "a" ? setA : setB}
        options={common.ministries.map((m) => ({ value: m.name, label: m.name, disabled: m.name === other.name }))} />
      <output className="ub-figure-num">{sgd(me.total)}</output>
    </div>
  );
}

export function Half({ side, ...common }: Common & { side: Side }) {
  const { a, b } = usePair(common);
  const me = side === "a" ? a : b;
  const all = common.ministries.reduce((n, m) => n + m.total, 0);
  const max = Math.max(...bars(a).map((r) => r.value), ...bars(b).map((r) => r.value));
  return (
    <div className="ub-stack" data-gap="md">
      <p className="ub-small">{share(me.total, all)} of ministry spending, in {count(me.programmes.length, "programme")}. {me.sectors.length > 1 ? "Sectors" : "Sector"}: {me.sectors.join(", ").toLowerCase()}.</p>
      <BarList label={`Programmes of ${me.name}`} items={bars(me).map((r) => ({ ...r, color: series(SLOT[side]) }))} max={max} total={me.total} format={S} />
    </div>
  );
}

/** A ministry's name over a column: short on a phone, where four columns share the screen. */
const Name = ({ of, short }: { of: string; short?: Record<string, string> }) => (short?.[of] ? <><span className="compare-long">{of}</span><span className="compare-short">{short[of]}</span></> : of);

const times = (r: number) => (r >= 10 ? `${number(r)} times` : `${number(r, 1)} times`);

export function Difference({ short, ...common }: Common & { /** Shorter names, for the heads of the table on a phone. */ short?: Record<string, string> }) {
  const { a, b } = usePair(common);
  const { ministries } = common;
  const all = ministries.reduce((n, m) => n + m.total, 0);
  const [big, small] = a.total >= b.total ? [a, b] : [b, a];
  const top = (m: MinistryDetail) => m.programmes[0]![1] / m.total;
  const points = (x: number) => `${number(Math.abs(x) * 100, 1)} points`;
  const gap = (x: number) => (x === 0 ? "None" : number(Math.abs(x)));
  const rows: [string, string, string, string][] = [
    ["Budget", sgd(a.total), sgd(b.total), sgd(Math.abs(a.total - b.total))],
    ["Share of ministry spending", share(a.total, all), share(b.total, all), points((a.total - b.total) / all)],
    ["Programmes", number(a.programmes.length), number(b.programmes.length), gap(a.programmes.length - b.programmes.length)],
    ["Average programme", sgd(a.total / a.programmes.length), sgd(b.total / b.programmes.length), sgd(Math.abs(a.total / a.programmes.length - b.total / b.programmes.length))],
    ["Largest programme", sgd(a.programmes[0]![1]), sgd(b.programmes[0]![1]), sgd(Math.abs(a.programmes[0]![1] - b.programmes[0]![1]))],
    ["Largest programme, share of its budget", share(a.programmes[0]![1], a.total), share(b.programmes[0]![1], b.total), points(top(a) - top(b))],
  ];
  const [narrow, wide] = top(a) >= top(b) ? [a, b] : [b, a];
  const ratio = big.total / small.total;
  return (
    <div className="compare-difference">
      <div className="ub-stack" data-gap="lg">
        <div role="status">
          <PullFigure value={sgd(big.total - small.total)}>more for {big.name} than for {small.name}. {ratio < 1.1 ? "The two budgets are close to the same size." : `Its budget is ${times(ratio)} the size.`}</PullFigure>
        </div>
        <p>
          {top(narrow) - top(wide) < 0.05 ? `Both lean on their largest programme about equally: ${share(top(a), 1)} of ${a.name} and ${share(top(b), 1)} of ${b.name}.`
            : `${narrow.name} is the more concentrated: ${narrow.programmes.length === 1 ? "all of it is one programme" : `${share(top(narrow), 1)} of it is one programme, ${narrow.programmes[0]![0]}`}. In ${wide.name} the largest, ${wide.programmes[0]![0]}, takes ${share(top(wide), 1)}.`}
        </p>
      </div>
      <div className="ub-stack">
        <div className="ub-table-wrap" data-tight="" role="region" aria-label="The two ministries side by side" tabIndex={0}>
          <table className="ub-table">
            <caption className="ub-sr-only">The two ministries side by side</caption>
            <thead><tr><th scope="col">Measure</th><th scope="col" data-num=""><Name of={a.name} short={short} /></th><th scope="col" data-num=""><Name of={b.name} short={short} /></th><th scope="col" data-num="">Difference</th></tr></thead>
            <tbody>{rows.map(([what, x, y, d]) => <tr key={what}><td>{what}</td><td data-num="">{x}</td><td data-num="">{y}</td><td data-num=""><strong>{d}</strong></td></tr>)}</tbody>
          </table>
        </div>
        <p className="ub-small">Differences are taken before rounding, so the last digit can be one off the rounded figures beside it.</p>
      </div>
      <BarChart bare title="Where the two stand among all 17" subtitle="Ministry spending, S$ billion, 2026/27" table={false} legend="none" data={ministries.map((m) => ({ ministry: m.name, amount: m.total, side: m === a || m === b ? m.name : "" }))}
        label="ministry" value="amount" colorBy="side" colors={{ [a.name]: SLOT.a, [b.name]: SLOT.b }} format={S} />
    </div>
  );
}
