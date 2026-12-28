import { useShared } from "ui-baseline/state";

/**
 * The dashboard's two shared values. Sectors is what the filter at the top writes; ministries is what a
 * click on a chart writes. Both are lists and an empty one means all, so the table's own filters can use
 * the same names.
 */
export const SECTORS = "budget.sectors", MINISTRIES = "budget.ministries";
const NONE: string[] = [];
export function useChoice() {
  const [sectors] = useShared<string[]>(SECTORS, { initial: NONE, persist: "url" });
  const [ministries, setMinistries] = useShared<string[]>(MINISTRIES, { initial: NONE, persist: "url" });
  /** A chart hands back one name, several or null; the store keeps a list. */
  const pick = (v: string | string[] | null) => setMinistries(v === null ? NONE : [v].flat());
  return { sectors, ministries, setMinistries, pick };
}
export const kept = (list: string[], name: string) => !list.length || list.includes(name);
