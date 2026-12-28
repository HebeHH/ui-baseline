import { useShared } from "ui-baseline/state";

/** Shows that a menu's choices land in shared state, where any other island can read them. */
export default function MenuReadout() {
  const [view] = useShared<string>("demo.view", { initial: "flow" });
  const [dev] = useShared<boolean>("demo.dev", { initial: true });
  const [transfers] = useShared<boolean>("demo.transfers", { initial: false });
  const [did] = useShared<string>("demo.did", { initial: "" });
  const parts = [`Shown as ${view}`, dev && "with development spending", transfers && "with special transfers"].filter(Boolean).join(", ");
  return <span className="ub-small" role="status">{parts}.{did && ` Last command: ${did}.`}</span>;
}
