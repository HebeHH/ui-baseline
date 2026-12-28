/** Every figure the article prints, worked out from the budget file so no number is typed by hand. */
import { budget, ministries, PROGRAMME_SHORT, revenueSources, revenueTotal, sectors, SHORT, spendingTotal, surplus, transfersTotal } from "./budget-tree.js";
import { ministryRows } from "./dashboard.js";
import { money, number, share } from "../../../src/lib/format.js";

const sgd = (v: number) => money(v, { symbol: "S$" });
const income = (id: string) => budget.revenue.find((r) => r[0] === id)![3];
const transfer = (id: string) => budget.transfers.find((r) => r[0] === id)![3];
const ministry = (label: string) => ministries.find((m) => m.label === label)!;
const programme = (id: string) => budget.spending.find((r) => r[0] === id)![3];
const sum = (vs: number[]) => vs.reduce((a, b) => a + b, 0);
const perHundred = (v: number) => (v / revenueTotal) * 100;

const operating = income("rv:operating"), nirc = income("rv:nirc");
const taxes = [income("rv:r0"), income("rv:r6"), income("rv:r1")];
const cars = income("rv:r8") + income("rv:r7");
const five = sum(ministries.slice(0, 5).map((m) => m.value));
const housing = programme("sp:T-I"), schools = programme("sp:K-D"), hospitals = programme("sp:O-D");
const funds = transfer("tr:fund"), bigFunds = transfer("tr:fund0") + transfer("tr:fund1") + transfer("tr:fund2");
const social = sectors.find((s) => s.id === "social")!, security = sectors.find((s) => s.id === "security")!, economic = sectors.find((s) => s.id === "economic")!, govt = sectors.find((s) => s.id === "govt")!;

export const f = {
  revenue: sgd(revenueTotal), operating: sgd(operating), nirc: sgd(nirc), nircPerHundred: `S$${number(perHundred(nirc))}`,
  corporate: sgd(taxes[0]!), gst: sgd(taxes[1]!), personal: sgd(taxes[2]!), threeTaxes: sgd(sum(taxes)), threeTaxesShare: share(sum(taxes), revenueTotal),
  coe: sgd(income("rv:r8")), vehicle: sgd(income("rv:r7")), cars: sgd(cars),
  spending: sgd(spendingTotal), five: sgd(five), fiveShare: share(five, spendingTotal), rest: sgd(spendingTotal - five),
  defence: sgd(ministry("Defence").value), health: sgd(ministry("Health").value), education: sgd(ministry("Education").value), transport: sgd(ministry("Transport").value), home: sgd(ministry("Home Affairs").value),
  national: sgd(ministry("National Development").value),
  social: sgd(social.value), socialShare: share(social.value, spendingTotal), securityShare: share(security.value, spendingTotal), economicShare: share(economic.value, spendingTotal), govtShare: share(govt.value, spendingTotal),
  hospitals: sgd(hospitals), hospitalsShare: share(hospitals, ministry("Health").value), housing: sgd(housing), housingShare: share(housing, ministry("National Development").value),
  schools: sgd(schools), schoolsShare: share(schools, ministry("Education").value), educationCount: ministry("Education").parts.flatMap((p) => p.programmes).length,
  transportAdmin: sgd(programme("sp:W-A")), transportAdminShare: share(programme("sp:W-A"), ministry("Transport").value), lta: sgd(programme("sp:W-H")), police: sgd(programme("sp:P-C")), immigration: sgd(programme("sp:P-H")),
  transfers: sgd(transfersTotal), funds: sgd(funds), fundsShare: share(funds, transfersTotal), households: sgd(transfer("tr:house")), businesses: sgd(transfer("tr:biz")), bigFunds: sgd(bigFunds),
  cpf: sgd(transfer("tr:house0")), vouchers: sgd(transfer("tr:house1")), payment: sgd(transfer("tr:house2")), otherHouse: money(transfer("tr:house3"), { symbol: "S$" }).replace(".0m", "m"),
  airport: sgd(transfer("tr:fund0")), research: sgd(transfer("tr:fund2")),
  smallerThanFund: ministries.filter((m) => m.value < transfer("tr:fund0")).length,
  surplus: sgd(surplus), shortBefore: sgd(spendingTotal - operating), shortAfter: sgd(spendingTotal + transfersTotal - operating), fiscal: sgd(8.543), // the fiscal position is in the file's notes, not its rows
};

export const revenueBars = revenueSources.map((r) => ({ source: r.id === "rv:nirc" ? "Investment returns" : r.label, amount: r.value }));
export const ministryBars = ministries.map((m) => ({ ministry: m.label, amount: m.value }));
export const topFive = ministries.slice(0, 5).map((m) => m.label);
export const transferBars = budget.transfers.filter((r) => r[1] !== null && r[1] !== "tr:t").map((r) => ({ name: r[2], amount: r[3], kind: r[1] === "tr:fund" ? "Fund top-up" : r[1] === "tr:house" ? "Households" : "Businesses" }));
export const hundred = [
  { goes: "The 17 ministries", amount: spendingTotal }, { goes: "Top-ups to funds", amount: funds }, { goes: "Payments to households", amount: transfer("tr:house") },
  { goes: "Payments to businesses", amount: transfer("tr:biz") }, { goes: "Left over", amount: surplus },
].map((r) => ({ ...r, per: perHundred(r.amount) }));
export const tree = [
  { id: "all", parent: null, label: "Ministry spending", value: spendingTotal, sector: null },
  ...ministries.flatMap((m) => {
    const programmes = m.parts.flatMap((p) => p.programmes);
    return [{ id: m.id, parent: "all", label: m.label, short: SHORT[m.label], value: m.value, sector: ministryRows.find((r) => r.ministry === m.label)!.sector }, ...programmes.map(([id, , label, value]) => { const name = label.replace(/ Programme$/, ""); return { id, parent: m.id, label: name, short: PROGRAMME_SHORT[name]?.at(-1), value, sector: null }; })];
  }),
];
export const sources = budget.meta.sources as { title: string; url: string | null; locator?: string }[];
