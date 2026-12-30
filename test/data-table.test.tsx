import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { act, cleanup, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { DataTable, guessType, type Column, type DataTableProps, type Row, type TableState } from "../src/ui/data-table.js";
import { formatter, share } from "../src/lib/format.js";
import { columnWidths, narrowPlan } from "../src/lib/table-columns.js";
import { getShared, setShared } from "../src/state/index.js";

const rows: Row[] = [
  { id: "a", name: "National Defence", ministry: "Defence", amount: 24.9 },
  { id: "b", name: "Health Services", ministry: "Health", amount: 17.6 },
  { id: "c", name: "Health Promotion", ministry: "Health", amount: 1 },
  { id: "d", name: "Government Schools", ministry: "Education", amount: 6 },
  { id: "e", name: "Special Education", ministry: "Education", amount: null },
  { id: "f", name: "Polytechnics", ministry: "Education", amount: 10 },
];
const columns: Column[] = [
  { key: "name", label: "Programme", href: "/p/{id}/" },
  { key: "ministry", label: "Ministry" },
  { key: "amount", label: "Amount", format: { kind: "money", symbol: "S$" }, total: true },
];
const setup = (props: Partial<DataTableProps> = {}) => { render(<DataTable caption="Spending" noun="programmes" columns={columns} rows={rows} {...props} />); return userEvent.setup(); };
const names = () => [...document.querySelectorAll("tbody tr[data-row] td:first-child")].map((c) => c.textContent);
const header = (name: string) => screen.getByRole("columnheader", { name });
beforeEach(() => { for (const k of ["t.state", "t.rows", "t.ministries"]) setShared(k, undefined); });
afterEach(cleanup);

describe("automatic filters", () => {
  it("guesses from the values", () => {
    expect(guessType(rows, "amount")).toBe("number");
    expect(guessType(rows, "ministry")).toBe("category");
    expect(guessType(rows, "name")).toBe("text");
  });
  it("numbers sort only, repeats get a multiselect, the rest a search", () => {
    setup();
    expect(screen.getByRole("combobox", { name: "Ministry" })).toBeTruthy();
    expect(screen.getByRole("searchbox", { name: "Programme" })).toBeTruthy();
    expect(screen.queryByLabelText("Amount")).toBeNull();
  });
  it("says how many filters there are, so they take equal columns, all in one row where that fits", () => {
    setup();
    expect(document.querySelector<HTMLElement>(".ub-dt-filters")!.style.getPropertyValue("--filters")).toBe("2");
  });
  it("a column can override", () => {
    setup({ columns: [{ ...columns[0]!, filter: false }, { ...columns[1]!, filter: "text" }, { ...columns[2]!, filter: "multiselect" }] });
    expect(screen.queryByLabelText("Programme")).toBeNull();
    expect(screen.getByRole("searchbox", { name: "Ministry" })).toBeTruthy();
    expect(screen.getByRole("combobox", { name: "Amount" })).toBeTruthy();
  });
  it("filters, counts, totals, and clears", async () => {
    const user = setup();
    expect(document.querySelector(".ub-dt-status")!.textContent).toBe("6 programmes");
    await user.click(screen.getByRole("combobox"));
    await user.click(screen.getByRole("option", { name: /Health/ }));
    expect(names()).toEqual(["Health Services", "Health Promotion"]);
    expect(document.querySelector(".ub-dt-status")!.textContent).toContain("2 of 6 programmes");
    expect(document.querySelector("tfoot")!.textContent).toBe("Total of these 2S$18.6bn");
    await user.type(screen.getByRole("searchbox"), "promo health");
    expect(names()).toEqual(["Health Promotion"]);
    await user.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(names()).toHaveLength(6);
  });
  it("says when nothing is left, with a way back", async () => {
    const user = setup();
    await user.type(screen.getByRole("searchbox"), "zzz");
    expect(screen.getByText("No programmes match these filters.")).toBeTruthy();
    await user.click(within(document.querySelector("tbody")!).getByRole("button", { name: "Clear filters" }));
    expect(names()).toHaveLength(6);
  });
});

describe("sorting", () => {
  it("keeps the mark in one box with the word it stands next to", () => {
    setup({ columns: [{ key: "name", label: "Name of the programme" }, { key: "ministry", label: "Ministry" }, { key: "amount", label: "Largest single amount" }] });
    const box = (name: string) => within(header(name)).getByRole("button").querySelector("span")!;
    expect(box("Name of the programme").textContent).toBe("programme"); expect(box("Name of the programme").lastElementChild!.tagName).toBe("svg");
    expect(box("Ministry").textContent).toBe("Ministry");
    // over figures it stands before, so the words end where the figures do
    expect(box("Largest single amount").textContent).toBe("Largest"); expect(box("Largest single amount").firstElementChild!.tagName).toBe("svg");
  });
  it("numbers biggest first, then smallest, then as given, with blanks last", async () => {
    const user = setup();
    const press = () => user.click(within(header("Amount")).getByRole("button"));
    await press();
    expect(header("Amount").getAttribute("aria-sort")).toBe("descending");
    expect(names()).toEqual(["National Defence", "Health Services", "Polytechnics", "Government Schools", "Health Promotion", "Special Education"]);
    await press();
    expect(names().slice(-2)).toEqual(["National Defence", "Special Education"]);
    await press();
    expect(names()[0]).toBe("National Defence");
    expect(header("Amount").getAttribute("aria-sort")).toBeNull();
  });
  it("words A to Z, or in the column's own order", async () => {
    const user = setup({ columns: [columns[0]!, { ...columns[1]!, order: ["Health", "Defence", "Education"] }] });
    await user.click(within(header("Ministry")).getByRole("button"));
    expect(names().slice(0, 3)).toEqual(["Health Services", "Health Promotion", "National Defence"]);
  });
});

it("formats and links from plain data", () => {
  setup();
  expect(screen.getByText("S$24.9bn")).toBeTruthy();
  expect(screen.getByRole("link", { name: "National Defence" }).getAttribute("href")).toBe("/p/a/");
  expect(document.querySelectorAll("tbody tr")[4]!.textContent).toContain("–");
});

describe("long data", () => {
  const long: Row[] = Array.from({ length: 60 }, (_, i) => ({ id: `r${i}`, name: `Row ${i}`, amount: i }));
  it("splits into pages, and can show all", async () => {
    const user = setup({ rows: long, noun: "rows", columns: [columns[0]!, columns[2]!] });
    expect(names()).toHaveLength(25);
    await user.click(screen.getByRole("button", { name: "Page 3" }));
    expect(names()[0]).toBe("Row 50");
    await user.type(screen.getByRole("searchbox"), "Row 1");
    expect(names()[0]).toBe("Row 1");
    await user.clear(screen.getByRole("searchbox"));
    await user.click(screen.getByRole("button", { name: "Show all" }));
    expect(names()).toHaveLength(60);
    expect(screen.queryByRole("navigation")).toBeNull();
  });
});

describe("sharing", () => {
  it("shares its filters and the rows that pass", async () => {
    const user = setup({ bind: "t.state", bindRows: "t.rows" });
    expect(getShared("t.rows")).toEqual(["a", "b", "c", "d", "e", "f"]);
    await user.click(screen.getByRole("combobox"));
    await user.click(screen.getByRole("option", { name: /Education/ }));
    expect(getShared<TableState>("t.state")!.filters).toEqual({ ministry: ["Education"] });
    expect(getShared("t.rows")).toEqual(["d", "e", "f"]);
    act(() => setShared<TableState>("t.state", { filters: { ministry: ["Defence"] }, sort: null }));
    expect(names()).toEqual(["National Defence"]);
  });
  it("one column's filter can be shared on its own", async () => {
    const user = setup({ columns: [columns[0]!, { ...columns[1]!, bind: "t.ministries" }, columns[2]!] });
    act(() => setShared("t.ministries", ["Health"]));
    expect(names()).toEqual(["Health Services", "Health Promotion"]);
    await user.click(screen.getByRole("button", { name: "Remove Health" }));
    expect(getShared("t.ministries")).toEqual([]);
    expect(names()).toHaveLength(6);
  });
  it("follows one value that a chart shared as a plain word, and hands a plain word back", async () => {
    act(() => setShared("t.ministries", "Health"));
    const user = setup({ columns: [columns[0]!, { ...columns[1]!, bind: "t.ministries" }, columns[2]!] });
    expect(names()).toEqual(["Health Services", "Health Promotion"]);
    await user.click(screen.getByRole("button", { name: "Remove Health" }));
    expect(getShared("t.ministries")).toBeNull();
    expect(names()).toHaveLength(6);
    await user.click(screen.getByRole("combobox"));
    await user.click(screen.getByRole("option", { name: /Defence/ }));
    expect(getShared("t.ministries")).toBe("Defence");
    await user.click(screen.getByRole("option", { name: /Health/ }));
    expect(getShared("t.ministries")).toEqual(["Defence", "Health"]);
  });
  it("shows everything when its whole state is something else's string", () => {
    act(() => setShared<unknown>("t.state", "Health"));
    setup({ bind: "t.state" });
    expect(names()).toHaveLength(6);
  });
  it("a column driven from outside can hide its own filter", () => {
    setup({ columns: [columns[0]!, { ...columns[1]!, bind: "t.ministries", filter: false }, columns[2]!] });
    expect(screen.queryByRole("combobox", { name: "Ministry" })).toBeNull();
    act(() => setShared("t.ministries", ["Education"]));
    expect(names()).toEqual(["Government Schools", "Special Education", "Polytechnics"]);
  });
});

describe("columns", () => {
  const sizes = () => [...document.querySelectorAll("col")].map((c) => c.getAttribute("style")).concat(document.querySelector("table")!.getAttribute("style"));
  it("keep their widths through a filter, a sort and a page", async () => {
    const user = setup({ pageSize: 2 }), before = sizes();
    expect(before[0]).toContain("--fix");
    await user.click(screen.getByRole("button", { name: "Page 2" }));
    expect(sizes()).toEqual(before);
    await user.click(within(header("Amount")).getByRole("button"));
    await user.type(screen.getByRole("searchbox"), "poly");
    expect(names()).toEqual(["Polytechnics"]);
    expect(sizes()).toEqual(before);
  });
  it("figures get what they need and words share the rest", () => {
    const [name, amount] = columnWidths([{ label: "Programme", isNumber: false, texts: ["National Defence", "Health"] }, { label: "Share of ministry spending", isNumber: true, texts: ["S$24.9bn"] }]);
    expect(name!.flex).toBeGreaterThan(0);
    expect(amount!.flex).toBe(0);
    expect(amount!.fix).toBeLessThan("Share of ministry spending".length);
  });
  it("the quieter ones fold under the first when narrow, by default or as told", () => {
    const text = { label: "a", isNumber: false }, figure = { label: "n", isNumber: true };
    expect(narrowPlan([text, text, figure, figure, figure])).toEqual(["keep", "fold", "keep", "keep", "fold"]);
    expect(narrowPlan([text, text, text])).toEqual(["keep", "keep", "fold"]);
    expect(narrowPlan([text, { ...text, narrow: "keep" }, { ...figure, narrow: "hide" }])).toEqual(["keep", "keep", "hide"]);
    setup();
    expect(document.querySelector("tbody td")!.getAttribute("data-fold")).toBe("Defence");
    expect(header("Ministry").getAttribute("data-narrow")).toBe("fold");
  });
});

it("keeps a small share apart from none", () => {
  const percent = formatter({ kind: "percent" });
  expect([0, 0.04, 0.1, 0.06, 12.34, 100, -0.04].map(percent)).toEqual(["0%", "<0.1%", "0.1%", "<0.1%", "12.3%", "100.0%", ">−0.1%"]);
  expect([0, 0.4, 1].map(formatter({ kind: "percent", digits: 0 }))).toEqual(["0%", "<1%", "1%"]);
  expect([share(0, 5), share(0.001, 5), share(1, 0)]).toEqual(["0%", "<0.1%", "–"]);
  render(<DataTable caption="Shares" columns={[columns[0]!, { key: "share", label: "Share", format: { kind: "percent", digits: 1 } }]} rows={[{ id: "a", name: "A", share: 0.02 }, { id: "b", name: "B", share: 0 }]} />);
  expect([...document.querySelectorAll("tbody td[data-num]")].map((c) => c.textContent)).toEqual(["<0.1%", "0%"]);
});

it("doesn't repeat in every row the one value a filter names", async () => {
  const user = setup(), fold = () => document.querySelector("tbody td")!.getAttribute("data-fold");
  await user.click(screen.getByRole("combobox"));
  await user.click(screen.getByRole("option", { name: /Health/ }));
  expect(fold()).toBeNull();
  await user.click(screen.getByRole("option", { name: /Education/ }));
  expect(fold()).toBe("Health");
  cleanup();
  // no box says it, so the rows do
  act(() => setShared("t.ministries", ["Education"]));
  setup({ columns: [columns[0]!, { ...columns[1]!, bind: "t.ministries", filter: false }, columns[2]!] });
  expect(fold()).toBe("Education");
});
