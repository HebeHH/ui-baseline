import { useShared } from "ui-baseline/state";
import { count } from "ui-baseline/lib/format";
export default function Total() {
  const [picked] = useShared<string[]>("demo.countries", { initial: [] });
  return <p className="bg-accent text-on-accent p-4 rounded-card bg-blue-500">{picked.length ? count(picked.length, "country", "countries") : "All countries"}</p>;
}
