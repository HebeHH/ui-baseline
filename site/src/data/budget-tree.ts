/**
 * Singapore's FY2026/27 budget, from the published rows to the shapes the charts take.
 * S$ billions. Revenue 163.236 = ministries 137.323 + special transfers 21.736 + surplus 4.176.
 *
 * Manpower and Digital Development are split across sectors by programme, so each
 * has one row per sector: "sp:h-S@economic" is Manpower's economic part.
 */
// straight from the source: the package path needs a build first, and the tests use this file too
import { money, type FormatSpec } from "../../../src/lib/format.js";
import type { SankeyFilter } from "../../../src/charts/sankey-explorer.js";
import type { SankeyNode } from "../../../src/charts/sankey-layout.js";
import raw from "./sg-budget.json" with { type: "json" };

export type Row = [id: string, parent: string | null, label: string, value: number];
interface BudgetFile {
  meta: { country: string; fy: string; period: string; status: string; symbol: string; sources: { title: string; url: string | null }[]; notes: string[]; basis: Record<string, string> };
  sectors: { id: string; label: string }[];
  ministrySector: Record<string, string>;
  programmeSector: Record<string, string>;
  revenue: Row[]; spending: Row[]; transfers: Row[];
}
export const budget = raw as unknown as BudgetFile;
export const budgetFormat: FormatSpec = { kind: "money", symbol: "S$", unit: "bn" };

/** One way to write an amount, so no two lists round it differently. */
const sgd = (v: number) => money(v, { symbol: "S$" });
const value = (rows: Row[], id: string) => rows.find((r) => r[0] === id)![3];
const under = (rows: Row[], id: string) => rows.filter((r) => r[1] === id && r[3] > 0).sort((a, b) => b[3] - a[3]);
const total = (rows: Row[]) => rows.reduce((a, r) => a + r[3], 0);
/** Series slot by destination and by kind of income: the one map every chart of this budget uses. */
export const SERIES: Record<string, number> = { social: 0, security: 1, economic: 2, govt: 3, transfers: 4, surplus: 5, taxes: 6, returns: 7 };
/** The same by the sector's name, for charts that colour by it. */
export const SECTOR_COLORS: Record<string, number> = Object.fromEntries(budget.sectors.map((s) => [s.label, SERIES[s.id]!]));
/**
 * For charts with a colour per ministry. The biggest ministry of a sector has the sector's own colour; the others
 * take slots no sector uses while there are any, so a line rarely looks like it belongs to another sector.
 */
export const MINISTRY_COLORS: Record<string, number> = { Health: 0, Defence: 1, Transport: 2, "Trade and Industry": 3, "Social and Family Development": 4, Manpower: 5, Education: 6, "Home Affairs": 7 };
/** Names for places too small for the whole one. */
export const SHORT: Record<string, string> = {
  "Social and Family Development": "Social and Family", "Sustainability and the Environment": "Environment", "Digital Development and Information": "Digital",
  "Culture, Community and Youth": "Culture", "Trade and Industry": "Trade", "Prime Minister’s Office": "PMO",
};
/** The same for the programmes big enough to be named in a treemap, longest first: plain words before initials. */
export const PROGRAMME_SHORT: Record<string, string[]> = {
  "National Defence": ["Defence"], "Public Housing Development": ["Public housing", "Housing", "Homes"], "Government Schools and Junior Colleges": ["Government schools", "Schools"],
  "Land Transport Authority": ["Land transport", "LTA"], "Family and Child Development": ["Family and child", "Families"], "Economic Development Board": ["EDB"],
  "Ministry of Health Headquarters": ["Health headquarters", "Health HQ"], "Financial Security for Singaporeans": ["Financial security"], "Immigration and Checkpoint Control": ["Immigration", "Borders"],
  "Agency for Science, Technology and Research": ["Research agency", "A*STAR"], "National Environment Agency": ["Environment agency", "NEA"], "Government-Aided Schools and Junior Colleges": ["Aided schools"],
  "Home Team Science and Technology Agency": ["Home Team science", "HTX"], "Public Utilities Board": ["Utilities board", "PUB"], "National University of Singapore": ["National University", "NUS"],
  "Health Promotion and Preventive Healthcare": ["Health promotion", "Prevention"], "Offender Management and Rehabilitation": ["Offender management", "Offenders"], "Info-Communications Media Development Authority": ["Media authority", "IMDA"],
  "National Parks Board": ["Parks board", "NParks"], "Higher Education and SkillsFuture": ["Higher education"], "Singapore Tourism Board": ["Tourism board", "Tourism"], "Nanyang Technological University": ["NTU"],
  "Government Technology Agency": ["GovTech"], "School Services and Educational Development": ["School services"], "Institute of Technical Education": ["ITE"], "Inland Revenue Authority of Singapore": ["Inland revenue", "IRAS"],
  "SkillsFuture Singapore": ["SkillsFuture"], "Special Education Schools": ["Special schools"], "Science Centre Board": ["Science centre"], "National Library Board": ["Libraries"], "Lands and Properties Administration": ["Lands"],
  "Singapore Institute of Technology": ["SIT"], "Attorney-General’s Chambers": ["AGC"], "Singapore Food Agency": ["Food agency"], "National Heritage Board": ["Heritage board"], "Singapore Management University": ["SMU"],
};
/** The Budget book ends every programme with the word; the column says it once. */
const short = (label: string) => label.replace(/ Programme$/, "");

export const revenueTotal = value(budget.revenue, "rv:r");
export const spendingTotal = value(budget.spending, "sp:s");
export const transfersTotal = value(budget.transfers, "tr:t");
export const surplus = revenueTotal - spendingTotal - transfersTotal;

export interface MinistryPart { id: string; ministry: string; label: string; sector: string; value: number; split: boolean; programmes: Row[] }
/** Every ministry by sector; a split one appears once in each. */
export const ministryParts: MinistryPart[] = under(budget.spending, "sp:s").flatMap<MinistryPart>(([id, , label, v]) => {
  const programmes = under(budget.spending, id), sectors = [...new Set(programmes.map((p) => budget.programmeSector[p[0]]).filter((s) => s !== undefined))];
  if (!sectors.length) return [{ id, ministry: id, label, sector: budget.ministrySector[id]!, value: v, split: false, programmes }];
  return sectors.map((sector) => {
    const mine = programmes.filter((p) => budget.programmeSector[p[0]] === sector);
    return { id: `${id}@${sector}`, ministry: id, label, sector, value: total(mine), split: true, programmes: mine };
  });
});
export const sectors = budget.sectors.map((s) => { const parts = ministryParts.filter((m) => m.sector === s.id).sort((a, b) => b.value - a.value); return { ...s, value: parts.reduce((a, m) => a + m.value, 0), parts }; });
export const ministries = under(budget.spending, "sp:s").map(([id, , label, v]) => ({ id, label, value: v, parts: ministryParts.filter((m) => m.ministry === id) }));
export const revenueSources = [...under(budget.revenue, "rv:operating"), ...under(budget.revenue, "rv:r").filter((r) => r[0] !== "rv:operating")].map(([id, , label, v]) => ({ id, label, value: v })).sort((a, b) => b.value - a.value);

/** The whole budget as one tree: revenue in, spending, transfers and the surplus out. */
export function budgetNodes(): SankeyNode[] {
  const out: SankeyNode[] = [{ id: "budget", label: "Budget 2026", value: revenueTotal, nouns: ["destination", "destinations"] }];
  for (const [id, , label, v] of under(budget.revenue, "rv:r")) {
    const nirc = id === "rv:nirc";
    out.push({ id, parent: "budget", side: "in", label: nirc ? "Investment returns" : label, value: v, nouns: ["source", "sources"], keywords: nirc ? ["NIRC", label] : [],
      description: nirc ? "The Net Investment Returns Contribution: what the budget may take from invested reserves. Not the reserves’ full gains." : undefined });
    for (const [kid, , name, kv] of under(budget.revenue, id)) out.push({ id: kid, parent: id, label: name, value: kv, kind: "Revenue source" });
  }
  for (const s of sectors) {
    const sector = `sec:${s.id}`;
    out.push({ id: sector, parent: "budget", label: s.label, value: s.value, color: SERIES[s.id], kind: "Sector", nouns: ["ministry", "ministries"] });
    for (const m of s.parts) {
      const office = m.id === "sp:organs", whole = ministries.find((x) => x.id === m.ministry)!;
      out.push({ id: m.id, parent: sector, label: m.label, value: m.value, kind: office ? "Group of offices" : "Ministry", nouns: office ? ["office", "offices"] : ["programme", "programmes"],
        description: m.split ? `Split across sectors by programme. This is its ${s.label.toLowerCase()} part, out of ${sgd(whole.value)} in all.` : undefined });
      for (const [id, , label, v] of m.programmes) out.push({ id, parent: m.id, label: short(label), value: v, kind: office ? "Office" : "Programme" });
    }
  }
  out.push({ id: "tr:t", parent: "budget", label: "Special transfers and top-ups", value: transfersTotal, color: SERIES.transfers, nouns: ["group", "groups"], description: budget.meta.basis.transfers });
  for (const [id, , label, v] of under(budget.transfers, "tr:t")) {
    out.push({ id, parent: "tr:t", label: label.replace(/^Special transfers to/, "Transfers to").replace(/^Top-ups to statutory and trust funds$/, "Fund top-ups"), value: v, nouns: id === "tr:fund" ? ["fund", "funds"] : ["transfer", "transfers"], keywords: [label] });
    for (const [kid, , name, kv] of under(budget.transfers, id)) out.push({ id: kid, parent: id, label: name, value: kv });
  }
  out.push({ id: "surplus", parent: "budget", label: "Budget surplus", value: surplus, color: SERIES.surplus, description: "What is left after ministry spending and special transfers." });
  return out;
}

export const budgetTitles = { in: ["Revenue", "Where it comes from"], hub: "The budget", out: ["Sectors and transfers", "Ministries and top-ups", "Programmes and funds"] };
/** Open to ministries: the first view that says something. */
export const budgetOpen = ["rv:operating", ...sectors.map((s) => `sec:${s.id}`), "tr:t"];
export const ministryFilter: SankeyFilter = {
  label: "Ministries", noun: "ministries",
  options: [...ministries].sort((a, b) => a.label.localeCompare(b.label)).map((m) => ({ value: m.id, label: m.label, ids: m.parts.map((p) => p.id), hint: sgd(m.value) })),
};
