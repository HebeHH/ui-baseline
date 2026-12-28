import { money } from "ui-baseline/lib/format";
import { useShared } from "ui-baseline/state";

/** Demo only: reads what a DataTable shares and adds it up, to show two islands on one value. */
export default function FormsTotal({ bindRows, amounts, whole }: { bindRows: string; amounts: Record<string, number>; whole: number }) {
  const [ids] = useShared<string[]>(bindRows, { initial: Object.keys(amounts) });
  const sum = ids.reduce((n, id) => n + (amounts[id] ?? 0), 0);
  return <p style={{ fontSize: "var(--text-sm)" }}>The rows below add up to <strong className="ub-figure-num" style={{ fontSize: "var(--text-lg)" }}>{money(sum, { symbol: "S$" })}</strong>, {Math.round((sum / whole) * 100)}% of ministry spending.</p>;
}
