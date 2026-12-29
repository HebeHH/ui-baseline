import { useEffect, useRef } from "react";
import { count, money, share } from "ui-baseline/lib/format";
import { Button } from "ui-baseline/ui/button";
import type { ProgrammeRow } from "../data/dashboard";
import { kept, useChoice } from "./page-dashboard-choice";

/** The map's title. The map shows only the sectors chosen, so a title about all of them would be wrong. */
export function MapTitle({ rows, all }: { rows: Pick<ProgrammeRow, "ministry" | "sector" | "amount">[]; /** The title when every sector shows. */ all: string }) {
  const { sectors } = useChoice();
  const mine = rows.filter((r) => kept(sectors, r.sector));
  if (mine.length === rows.length) return all;
  const names = [...new Set(mine.map((r) => r.sector))];
  return `${names.length === 1 ? names[0] : count(names.length, "sector")}: ${count(new Set(mine.map((r) => r.ministry)).size, "ministry", "ministries")}, ${money(mine.reduce((n, r) => n + r.amount, 0), { symbol: "S$" })}`;
}

/** Says in words what is chosen and what it comes to. */
export default function Summary({ rows }: { rows: Pick<ProgrammeRow, "ministry" | "sector" | "amount">[] }) {
  const { sectors, ministries, setMinistries } = useChoice();
  const before = useRef(sectors);
  useEffect(() => {
    // a new choice of sectors lets go of a ministry that isn't in any of them
    if (before.current === sectors) return;
    before.current = sectors;
    const left = ministries.filter((m) => rows.some((r) => r.ministry === m && kept(sectors, r.sector)));
    if (left.length < ministries.length) setMinistries(left);
  }, [sectors, ministries, rows, setMinistries]);
  const mine = rows.filter((r) => kept(sectors, r.sector) && kept(ministries, r.ministry));
  const names = [...new Set(mine.map((r) => r.ministry))];
  const sum = mine.reduce((n, r) => n + r.amount, 0), all = rows.reduce((n, r) => n + r.amount, 0);
  return (
    <div className="ub-cluster" data-justify="end" data-idle={mine.length === rows.length ? "" : undefined}>
      <span role="status">
        {!mine.length ? "No programme is in both choices." : <><strong>{names.length === 1 ? names[0] : count(names.length, "ministry", "ministries")}</strong>, {money(sum, { symbol: "S$" })}{mine.length < rows.length && `, ${share(sum, all)} of ministry spending`}, {count(mine.length, "programme")}</>}
      </span>
      {ministries.length > 0 ? <Button size="sm" onClick={() => setMinistries([])}>Show all ministries</Button> : <span className="ub-small">Choose a ministry to follow it</span>}
    </div>
  );
}
