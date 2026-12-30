import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { useState } from "react";
import { budgetFormat, budgetNodes, budgetOpen, budgetTitles, ministryFilter, revenueTotal, spendingTotal, surplus, transfersTotal } from "../site/src/data/budget-tree.js";
import { Sankey, type SankeyProps } from "../src/charts/sankey.js";
import { SankeyExplorer } from "../src/charts/sankey-explorer.js";
import { METRICS, buildTree, closeBranch, estimate, kindLine, layoutBranch, layoutSankey, nextLevel, openBranch, openToDepth, placeLabels, reveal, tailRoom, trace, type SankeyLayout } from "../src/charts/sankey-layout.js";
import { formatter } from "../src/lib/format.js";
import { getShared, setShared } from "../src/state/index.js";

const nodes = budgetNodes(), tree = buildTree(nodes), money = formatter(budgetFormat);
const deep = openBranch(budgetOpen, ...nextLevel(tree, budgetOpen));
const near = (a: number, b: number, by = 0.01) => expect(Math.abs(a - b)).toBeLessThan(by);
const SIZES = [[900, 560], [1400, 700], [1400, 460], [1900, 1000]] as const;
const views = SIZES.flatMap(([width, height]) => [["closed", []], ["ministries", budgetOpen], ["programmes", deep], ["one fold open", [...deep, "more:sp:h-K"]]].flatMap(([name, open]) =>
  (["fit", "zoom"] as const).map((mode) => ({ name: `${name as string}, ${mode}, ${width}×${height}`, layout: layoutSankey(tree, { width, height, open: open as string[], mode }), width, mode }))));

function conserves(l: SankeyLayout) {
  for (const b of l.boxes) for (const side of ["in", "out"] as const) {
    const flows = l.flows.filter((f) => f.near === b && f.side === side);
    if (b.kids.some((k) => k.side === side) && flows.length) near(flows.reduce((a, f) => a + f.w, 0), b.y1 - b.y0);
  }
  for (const f of l.flows) near(f.w, f.far.y1 - f.far.y0);
}
function noOverlap(l: SankeyLayout) {
  for (const col of new Set(l.boxes.map((b) => b.col))) {
    const mine = l.boxes.filter((b) => b.col === col).sort((a, b) => a.y0 - b.y0);
    mine.forEach((b, i) => {
      expect(b.slot0).toBeGreaterThan(-1.5); expect(b.slot1).toBeLessThan(l.height + 1.5);
      expect(b.slot1 - b.slot0).toBeGreaterThanOrEqual(l.metrics.slot - 0.01);
      if (i) expect(b.slot0).toBeGreaterThanOrEqual(mine[i - 1]!.slot1 - 0.01);
    });
  }
}

describe("data", () => {
  it("adds up", () => {
    near(revenueTotal, spendingTotal + transfersTotal + surplus, 1e-9);
    near(surplus, 4.176, 0.001);
    // no gap opens anywhere: every published branch reconciles
    expect([...tree.byId.keys()].filter((k) => k.startsWith("rest:"))).toEqual([]);
  });
  it("shows a gap instead of stretching the parts over it", () => {
    const t = buildTree([{ id: "r", label: "All", value: 10 }, { id: "a", parent: "r", label: "A", value: 10 }, { id: "a1", parent: "a", label: "A1", value: 6 }]);
    expect(t.byId.get("rest:a")).toMatchObject({ label: "Not broken down", value: 4, flow: 4 });
  });
});

describe("layout", () => {
  it.each(views)("conserves money and keeps boxes apart: $name", ({ layout }) => { conserves(layout); noOverlap(layout); });
  it.each(views)("labels every box, inside the chart and its column: $name", ({ layout, width }) => {
    const labels = placeLabels(layout, { format: money, width: layout.width, height: layout.height });
    expect(labels).toHaveLength(layout.boxes.length);
    expect(layout.width).toBeGreaterThanOrEqual(width);
    for (const l of labels) {
      expect(l.top).toBeGreaterThanOrEqual(-0.5); expect(l.bottom).toBeLessThanOrEqual(layout.height + 0.5);
      for (const line of l.lines) {
        const size = (r: string) => (r === "hub" ? METRICS.textHub : r === "lead" ? METRICS.textLead : METRICS.textLabel);
        const w = line.parts.reduce((a, p) => a + estimate(p.text, size(p.role), p.role), 0) + (line.parts.length - 1) * METRICS.textLabel * 0.45;
        expect(l.x + w).toBeLessThanOrEqual(l.box.x0 + layout.columns.find((c) => c.col === l.box.col)!.width + 0.5);
        expect(l.x + w).toBeLessThanOrEqual(layout.width + 0.5);
      }
    }
  });
  it.each([[660, 300], [780, 340], [1000, 640], [1140, 560]])("under a finger every row is 24px or more, and still labelled: %i by %i", (width, height) => {
    const l = layoutSankey(tree, { width, height, open: budgetOpen, metrics: { ...METRICS, slot: 24 } });
    conserves(l); noOverlap(l); expect(l.height).toBe(height);
    expect(placeLabels(l, { format: money, width, height })).toHaveLength(l.boxes.length);
  });
  it("fits its box when nothing is forced open, and folds only when it must", () => {
    expect(layoutSankey(tree, { width: 1400, height: 700, open: budgetOpen }).boxes.some((b) => b.fold)).toBe(false);
    const l = layoutSankey(tree, { width: 1400, height: 700, open: deep });
    expect(l.height).toBe(700);
    const programmes = l.boxes.filter((b) => b.col === 3), folds = programmes.filter((b) => b.fold);
    expect(folds.length).toBeGreaterThan(0);
    expect(programmes.length).toBeGreaterThan(33); // uses the height: about as many lines as it holds
    // nothing is lost in a fold
    near(programmes.reduce((a, b) => a + b.value, 0), spendingTotal + transfersTotal, 0.01);
    expect(programmes.reduce((a, b) => a + (b.fold?.count ?? 1), 0)).toBe([...tree.byId.values()].filter((n) => n.depth === 3).length);
    expect(layoutSankey(tree, { width: 1400, height: 700, open: deep, mode: "zoom" }).boxes.some((b) => b.fold)).toBe(false);
  });
  it("wraps a long name into the space beside it before cutting it, and drops the figure first", () => {
    const l = layoutSankey(tree, { width: 900, height: 700, open: budgetOpen });
    const labels = placeLabels(l, { format: money, width: l.width, height: l.height });
    expect(labels.filter((x) => x.lines.some((n) => n.parts.some((p) => p.text.endsWith("…")))).map((x) => x.box.label)).toEqual([]);
    const text = (name: string) => labels.find((x) => x.box.label === name)!.lines.map((n) => n.parts.map((p) => p.text).join(" ")).join(" | ");
    expect(text("Digital Development and Information")).toMatch(/Digital Development.* \| /);
  });
  it("gives the width to the columns with the long names, so none is cut beside an open panel", () => {
    const digital = "sp:h-K", l = layoutSankey(tree, { width: 1000, height: 660, open: openBranch(budgetOpen, digital), keep: digital });
    const width = (c: number) => l.columns.find((x) => x.col === c)!.width;
    expect(l.columns.reduce((a, c) => a + c.width, 0)).toBeCloseTo(1000, 0);
    for (const quiet of [-1, 0]) for (const named of [1, 2, 3]) expect(width(quiet)).toBeLessThan(width(named) * 0.75);
    const labels = placeLabels(l, { format: money, width: l.width, height: l.height });
    expect(labels).toHaveLength(l.boxes.length);
    expect(labels.filter((x) => x.lines.some((n) => n.parts.some((p) => p.text.endsWith("…")))).map((x) => x.box.label)).toEqual([]);
  });
  it("gives the last column the free width to its right", () => {
    const l = layoutSankey(tree, { width: 1100, height: 700, open: deep, mode: "zoom" }), tail = tailRoom(l, { format: money, width: 1100 });
    const s = 700 / l.height, sx = Math.min(1, (1100 - tail) / l.columns.at(-1)!.x);
    const last = placeLabels(l, { format: money, width: 1100, height: 700, view: { s, sx, tx: 0, ty: 0 } }).filter((x) => x.box.col === 3);
    expect(last.length).toBeGreaterThan(15);
    for (const x of last) expect(x.room).toBeGreaterThan(250);
    expect(last.filter((x) => x.lines.some((n) => n.parts.some((p) => p.text.endsWith("…")))).length).toBeLessThan(3);
  });
  it("never folds away the selected box, and opens a fold in place", () => {
    const small = "sp:K-1", l = layoutSankey(tree, { width: 1400, height: 700, open: deep, keep: small });
    expect(l.boxes.some((b) => b.id === small)).toBe(true);
    const all = layoutSankey(tree, { width: 1400, height: 700, open: [...deep, "more:sp:h-K"] });
    expect(all.boxes.filter((b) => b.up?.id === "sp:h-K")).toHaveLength(tree.byId.get("sp:h-K")!.kids.length);
  });
  it("gathers what a filter leaves out, and leaves transfers alone", () => {
    const only = { from: ministryFilter.options.flatMap((o) => o.ids), show: ["sp:h-O"] };
    const col = layoutSankey(tree, { width: 1400, height: 700, open: budgetOpen, only }).boxes.filter((b) => b.col === 2);
    expect(col.map((b) => b.label)).toContain("7 other ministries");
    expect(col.map((b) => b.id)).toEqual(expect.arrayContaining(["sp:h-O", "tr:fund", "tr:house", "tr:biz"]));
  });
  it.each([[740, 180], [440, 180], [331, 180], [830, 190]])("a phone held sideways, also beside the panel: %i by %i", (width, height) => {
    const l = layoutSankey(tree, { width, height, open: budgetOpen, keep: "sec:economic", metrics: { ...METRICS, slot: 24 } });
    conserves(l); noOverlap(l);
    expect(l.columns.map((c) => c.col)).toEqual(expect.arrayContaining([1, 2])); // what was pressed, and what it opened
    expect(l.boxes.filter((b) => b.up?.id === "sec:economic" && !b.fold).length).toBeGreaterThan(0); // by name, not only as a fold
    expect(placeLabels(l, { format: money, width, height: l.height })).toHaveLength(l.boxes.length);
  });
  it.each([[667, 3], [893, 4], [351, 2], [597, 3]])("an open fold %i wide shows %i columns with whole names, the picked one's branch among them", (width, count) => {
    const id = "sec:economic", l = layoutSankey(tree, { width, height: 560, open: budgetOpen, keep: id, metrics: { ...METRICS, slot: 24 } });
    expect(l.columns).toHaveLength(count); expect(l.columns.map((c) => c.col)).toEqual(expect.arrayContaining([1, 2]));
    const cut = placeLabels(l, { format: money, width, height: l.height }).filter((x) => x.lines.some((n) => n.parts.some((p) => p.text.endsWith("…"))));
    expect(cut.map((x) => x.box.label)).toEqual([]);
  });
  it("leaves columns out rather than squeezing them, and can move along", () => {
    const l = layoutSankey(tree, { width: 700, height: 600, open: budgetOpen });
    expect([l.columns.length, l.moreLeft, l.moreRight]).toEqual([3, 2, 0]);
    expect(layoutSankey(tree, { width: 700, height: 600, open: budgetOpen, start: -2 }).moreRight).toBe(2);
  });
  it("traces a box's own path, not everything the hub touches", () => {
    const on = trace(layoutSankey(tree, { width: 1400, height: 700, open: budgetOpen }), "sec:economic");
    expect(on.has("budget")).toBe(true); expect(on.has("sp:h-W")).toBe(true);
    expect(on.has("sp:h-O")).toBe(false); expect(on.has("rv:r0")).toBe(false);
  });
  it.each(["budget", "sp:h-K", "sp:h-J", "tr:fund"])("one branch at 360 wide: %s", (id) => {
    const m = { ...METRICS, slot: 38, gap: 3 }, l = layoutBranch(tree, id, "out", 328, m);
    conserves(l); noOverlap({ ...l, boxes: l.boxes.slice(1) });
    const labels = placeLabels({ ...l, boxes: l.boxes.slice(1) }, { format: money, width: 304, height: l.height, leads: false });
    expect(labels).toHaveLength(l.boxes.length - 1);
    for (const x of labels) expect(x.x + x.room).toBeLessThanOrEqual(304);
  });
  it.each(["budget", "sp:h-K", "tr:fund"])("one branch takes the room left in the window, without blowing up a few boxes: %s", (id) => {
    const m = { ...METRICS, slot: 38, gap: 3 }, own = layoutBranch(tree, id, "out", 328, m).height, l = layoutBranch(tree, id, "out", 328, m, 620), n = l.boxes.length - 1;
    conserves(l); noOverlap({ ...l, boxes: l.boxes.slice(1) });
    const want = Math.max(own, Math.min(620, n * 38 * 3));
    expect(l.height).toBeGreaterThan(want * 0.97); expect(l.height).toBeLessThan(want * 1.01);
    expect(layoutBranch(tree, id, "out", 328, m, 100).height).toBeCloseTo(own, 0);
  });
});

describe("branches", () => {
  it("opens one level at a time until there is nothing left", () => {
    let open: string[] = [];
    const one = nextLevel(tree, open); expect(one).toEqual(expect.arrayContaining(["sec:social", "tr:t", "rv:operating"])); open = openBranch(open, ...one);
    const two = nextLevel(tree, open); expect(two).toEqual(expect.arrayContaining(["sp:h-K", "tr:fund"])); open = openBranch(open, ...two);
    expect(nextLevel(tree, open)).toEqual([]);
    expect(open.sort()).toEqual(openToDepth(tree, 9).sort());
  });
  it("closing takes everything inside with it", () => {
    const open = closeBranch(tree, [...deep, "more:sp:h-K"], "sec:social");
    expect(open.some((id) => id === "sp:h-K" || id.startsWith("more:"))).toBe(false);
    expect(open).toContain("sec:economic");
  });
  it("reveals a buried row", () => { expect(reveal(tree, [], "tr:fund0")).toEqual(["tr:t", "tr:fund"]); });
  it("says the kind only when the name doesn't", () => {
    expect(kindLine("Ministry", "Health")).toBe("Ministry");
    expect(kindLine("Development spending", "Development expenditure")).toBe("");
    expect(kindLine("Office", "Cabinet Office")).toBe("");
  });
});

afterEach(cleanup);
const chart = (p: Partial<SankeyProps> = {}) => render(<Sankey label="Budget" nodes={nodes} format={budgetFormat} titles={budgetTitles} width={1400} height={760} {...p} />);
const box = (name: RegExp | string) => screen.getByRole("button", { name });
const zoomIn = (times: number) => { for (let i = 0; i < times; i++) fireEvent.click(screen.getByRole("button", { name: /Zoom in/ })); };

describe("Sankey", () => {
  it("draws a complete frame on the server, wide and narrow", () => {
    const html = renderToString(<Sankey label="Budget" nodes={nodes} format={budgetFormat} titles={budgetTitles} defaultOpen={budgetOpen} />);
    for (const text of ["Ministries", "Corporate income tax", "Transport", "S$16.1bn", "Where it goes", "ub-sankey-steps"]) expect(html).toContain(text);
  });
  it("clicking a box selects and opens it; again closes it", () => {
    chart();
    fireEvent.click(box(/^Sector: Economic/));
    expect(box(/^Sector: Economic/).getAttribute("aria-current")).toBe("true");
    expect(box(/^Sector: Economic/).getAttribute("aria-expanded")).toBe("true");
    expect(box(/^Ministry: Transport/)).toBeTruthy();
    fireEvent.click(box(/^Sector: Economic/));
    expect(screen.queryByRole("button", { name: /^Ministry: Transport/ })).toBeNull();
  });
  it("special transfers and top-ups open, all the way down", () => {
    chart();
    fireEvent.click(box(/^Special transfers and top-ups/));
    fireEvent.click(box(/^Fund top-ups/));
    expect(box("Changi Airport Development Fund, S$6.0bn")).toBeTruthy();
  });
  it("a click on a label or a flow counts as its box", () => {
    const { container } = chart();
    fireEvent.click(container.querySelector('[data-label="sec:security"] tspan')!);
    expect(box(/^Ministry: Defence/)).toBeTruthy();
    fireEvent.click(container.querySelector('[data-flow="tr:t"]')!);
    expect(box(/^Fund top-ups/)).toBeTruthy();
  });
  it("works from the keyboard", () => {
    chart();
    const hub = box(/^Budget 2026/);
    expect(hub.tabIndex).toBe(0);
    expect(screen.getAllByRole("button").filter((b) => b.dataset.box && b.tabIndex === 0)).toHaveLength(1);
    const press = (key: string) => fireEvent.keyDown(document.activeElement!, { key });
    const here = () => (document.activeElement as HTMLElement).dataset.box;
    hub.focus(); press("ArrowRight"); expect(here()).toMatch(/^sec:/);
    press("Home"); expect(here()).toBe("sec:social");
    press(" "); expect(box(/^Ministry: Health/)).toBeTruthy(); expect(here()).toBe("sec:social");
    press("ArrowRight"); expect(here()).toMatch(/^sp:/);
    press("ArrowLeft"); expect(here()).toBe("sec:social");
    press("ArrowDown"); expect(here()).toBe("sec:security");
    press("Enter"); expect(document.activeElement!.getAttribute("aria-current")).toBe("true");
    press("Escape"); expect(document.activeElement!.getAttribute("aria-current")).toBeNull();
    press("ArrowLeft"); press("ArrowLeft"); expect(here()).toMatch(/^rv:/);
  });
  it("closing over the selected box moves the selection up to what closed", () => {
    chart({ defaultOpen: budgetOpen, defaultSelected: "sp:h-W" });
    const sector = box(/^Sector: Economic/);
    sector.focus(); fireEvent.keyDown(sector, { key: " " });
    expect(sector.getAttribute("aria-current")).toBe("true");
  });
  it("opens a fold, and focus lands on what it held", () => {
    chart({ defaultOpen: deep });
    const fold = screen.getAllByRole("button", { name: /smaller programmes/ })[0]!, parent = fold.dataset.box!.slice(5);
    fireEvent.click(fold);
    expect(screen.queryByRole("button", { name: fold.getAttribute("aria-label")! })).toBeNull();
    expect(tree.byId.get((document.activeElement as HTMLElement).dataset.box!)!.up!.id).toBe(parent);
  });
  it("zooms with the buttons and the keys", () => {
    chart({ mode: "zoom", defaultOpen: deep });
    const zoom = within(screen.getByRole("group", { name: "Zoom" })), level = () => parseInt(zoom.getByRole("status").textContent!);
    // it opens at full size; showing everything is a press away
    expect(level()).toBe(100);
    fireEvent.click(zoom.getByRole("button", { name: /Show everything/ }));
    const start = level(); expect(start).toBeLessThan(100);
    expect(zoom.getByRole("button", { name: /Zoom out/ })).toHaveProperty("disabled", true);
    fireEvent.click(zoom.getByRole("button", { name: /Zoom in/ })); expect(Math.abs(level() - start * 1.4)).toBeLessThan(1.5);
    fireEvent.keyDown(box(/^Budget 2026/), { key: "0" }); expect(level()).toBe(start);
    expect(zoom.getByRole("button", { name: /Zoom out/ })).toHaveProperty("disabled", true);
  });
  it("fills the width when all of it shows, and starts on whole columns beside a picked box", () => {
    const { container, unmount } = chart({ mode: "zoom", defaultOpen: deep, width: 1100 });
    fireEvent.click(screen.getByRole("button", { name: /Show everything/ }));
    const at = (id: string) => { const m = /translate\((\S+) \S+\) scale\((\S+)/.exec(container.querySelector("svg.ub-sankey g")!.getAttribute("transform")!)!; return Number(m[1]) + Number(m[2]) * Number(container.querySelector(`[data-box="${id}"] .ub-sankey-bar`)!.getAttribute("x")); };
    const leaf = [...tree.byId.values()].find((n) => n.depth === 3)!.id, source = [...tree.byId.values()].find((n) => n.side === "in" && n.depth === 2)!.id;
    expect(at(source)).toBeLessThan(40); expect(at(leaf)).toBeGreaterThan(700);
    unmount();
  });
  it("in zoom, letting go of a box far from the hub brings the hub back into view", () => {
    const { container } = chart({ mode: "zoom", defaultOpen: deep });
    const y = () => { const [, ty, s] = /translate\(\S+ (\S+)\) scale\(\S+ (\S+)\)/.exec(container.querySelector("svg.ub-sankey g")!.getAttribute("transform")!)!, hub = container.querySelector('[data-box="budget"] .ub-sankey-bar')!; return Number(ty) + Number(s) * (Number(hub.getAttribute("y")) + Number(hub.getAttribute("height")) / 2); };
    fireEvent.click(box(/^Transfers to businesses/)); // the foot of the chart
    const svg = container.querySelector("svg.ub-sankey")!;
    fireEvent.pointerDown(svg, { pointerId: 1, clientX: 400, clientY: 700, pointerType: "mouse", button: 0 });
    fireEvent.pointerMove(svg, { pointerId: 1, clientX: 400, clientY: -2600 }); fireEvent.pointerUp(svg, { pointerId: 1 });
    expect(y()).toBeLessThan(0);
    fireEvent.keyDown(box(/^Transfers to businesses/), { key: "Escape" });
    expect(y()).toBeGreaterThan(0); expect(y()).toBeLessThan(760);
  });
  it("draws no fan beside a fold, whose count would read as a negative number", () => {
    const { container } = chart({ defaultOpen: deep });
    expect(container.querySelectorAll('.ub-sankey-node[data-tone="fold"]').length).toBeGreaterThan(0);
    expect(container.querySelector('.ub-sankey-node[data-tone="fold"] .ub-sankey-fan')).toBeNull();
    expect(container.querySelector(".ub-sankey-node:not([data-tone=fold]) .ub-sankey-fan") ?? chart({ defaultOpen: budgetOpen }).container.querySelector(".ub-sankey-fan")).not.toBeNull();
  });
  it("a filter quiets what it leaves out, but not the way to what it shows", () => {
    const { container } = chart({ defaultOpen: budgetOpen, only: { from: ministryFilter.options.flatMap((o) => o.ids), show: ["sp:h-O"] } });
    const dim = [...container.querySelectorAll<SVGElement>(".ub-sankey-node[data-dim]")].map((g) => g.dataset.box);
    expect(dim).toEqual(expect.arrayContaining(["sec:security", "sec:economic", "tr:t", "surplus"]));
    for (const id of ["budget", "sec:social", "sp:h-O", "rv:operating"]) expect(dim).not.toContain(id);
  });
  it("once it shows everything it goes on doing so while nothing is chosen, and names a column that is half off the edge", () => {
    const { container, rerender } = chart({ mode: "zoom", defaultOpen: budgetOpen });
    const lowest = () => { const [, ty, s] = /translate\(\S+ (\S+)\) scale\(\S+ (\S+)\)/.exec(container.querySelector("svg.ub-sankey g")!.getAttribute("transform")!)!; return Number(ty) + Number(s) * Math.max(...[...container.querySelectorAll(".ub-sankey-bar")].map((b) => Number(b.getAttribute("y")) + Number(b.getAttribute("height")))); };
    const height = Number(container.querySelector("svg.ub-sankey")!.getAttribute("viewBox")!.split(" ")[3]);
    fireEvent.click(screen.getByRole("button", { name: /Show everything/ }));
    expect(lowest()).toBeLessThanOrEqual(height + 0.5);
    fireEvent.keyDown(box(/^Ministry: Health/), { key: " " }); expect(box(/^Ministry: Health/).getAttribute("aria-expanded")).toBe("true"); expect(lowest()).toBeLessThanOrEqual(height + 0.5);
    rerender(<Sankey label="Budget" nodes={nodes} format={budgetFormat} titles={budgetTitles} width={1000} height={760} mode="zoom" defaultOpen={budgetOpen} />);
    expect(lowest()).toBeLessThanOrEqual(height + 0.5);
    zoomIn(3);
    const svg = container.querySelector("svg.ub-sankey")!;
    fireEvent.pointerDown(svg, { pointerId: 1, clientX: 400, clientY: 400, pointerType: "mouse", button: 0 });
    fireEvent.pointerMove(svg, { pointerId: 1, clientX: 300, clientY: 400 }); fireEvent.pointerUp(svg, { pointerId: 1 });
    const first = container.querySelector<HTMLElement>(".ub-sankey-head")!;
    expect(parseFloat(first.style.left)).toBe(0); expect(first.textContent).not.toBe("");
  });
  it("drags without selecting", () => {
    const { container } = chart({ mode: "zoom", defaultOpen: deep });
    zoomIn(3);
    const svg = container.querySelector("svg.ub-sankey")!, g = svg.querySelector("g")!, was = g.getAttribute("transform");
    fireEvent.pointerDown(svg, { pointerId: 1, clientX: 400, clientY: 400, pointerType: "mouse", button: 0 });
    fireEvent.pointerMove(svg, { pointerId: 1, clientX: 380, clientY: 340 });
    fireEvent.pointerUp(svg, { pointerId: 1 });
    fireEvent.click(box(/^Sector: Economic/));
    expect(g.getAttribute("transform")).not.toBe(was);
    expect(box(/^Sector: Economic/).getAttribute("aria-current")).toBeNull();
  });
  const finger = (id: number, x: number, y: number) => ({ pointerId: id, pointerType: "touch", isPrimary: id === 1, clientX: x, clientY: y });
  const tap = (el: Element, x = 0, y = 0) => { fireEvent.pointerDown(el, finger(1, x, y)); fireEvent.pointerUp(el, finger(1, x, y)); fireEvent.pointerLeave(el, finger(1, x, y)); fireEvent.click(el, { clientX: x, clientY: y }); };
  const viewOf = (c: Element) => { const [, tx, ty, sx, s] = /translate\((\S+) (\S+)\) scale\((\S+) (\S+)\)/.exec(c.querySelector("svg.ub-sankey g")!.getAttribute("transform")!)!; return { tx: Number(tx), ty: Number(ty), sx: Number(sx), s: Number(s) }; };
  const card = () => { const el = document.querySelector(".ub-datatip")!; return el.hasAttribute("hidden") ? null : el.querySelector(".ub-datatip-title")!.textContent; };

  it("a tap opens the card and keeps it until a tap elsewhere", () => {
    const { container, rerender } = chart();
    tap(box(/^Sector: Security/)); expect(card()).toBe("Security and external relations");
    expect(container.querySelector("svg.ub-sankey")!.hasAttribute("data-tracing")).toBe(false);
    fireEvent.pointerUp(document.body, finger(1, 0, 0)); expect(card()).toBeNull();
    rerender(<Sankey label="Budget" nodes={nodes} format={budgetFormat} width={1400} height={760} tapTip={false} />);
    tap(box(/^Sector: Economic/)); expect(card()).toBeNull();
  });
  it("a tap beside a thin box counts as the nearest one", () => {
    const { container } = chart({ defaultOpen: budgetOpen });
    const thin = [...container.querySelectorAll<SVGElement>('[data-box^="sp:"]')].map((g) => ({ id: g.dataset.box!, r: g.querySelector(".ub-sankey-bar")! })).sort((a, b) => Number(a.r.getAttribute("height")) - Number(b.r.getAttribute("height")))[0]!;
    const x = Number(thin.r.getAttribute("x")), y = Number(thin.r.getAttribute("y")) + Number(thin.r.getAttribute("height")) / 2;
    const svg = container.querySelector("svg.ub-sankey")!;
    fireEvent.click(svg, { clientX: x - 12, clientY: y }); expect(container.querySelector('[aria-current="true"]')).toBeNull(); // a mouse can be exact
    tap(svg, x - 12, y); expect(container.querySelector<SVGElement>('[aria-current="true"]')!.dataset.box).toBe(thin.id);
    tap(svg, x - 80, 2); expect(container.querySelector('[aria-current="true"]')).toBeNull();
  });
  it("pinches about the point between the fingers, which may travel, and goes on panning with the one that stays", () => {
    const { container } = chart({ mode: "zoom", defaultOpen: deep });
    zoomIn(3);
    const svg = container.querySelector("svg.ub-sankey")!, a = viewOf(container);
    fireEvent.pointerDown(svg, finger(1, 600, 380)); fireEvent.pointerDown(svg, finger(2, 800, 380));
    fireEvent.pointerMove(svg, finger(1, 550, 400)); fireEvent.pointerMove(svg, finger(2, 850, 400));
    const b = viewOf(container);
    expect(b.s / a.s).toBeCloseTo(1.5, 2);
    // what was between the fingers (700, 380) is between them now (700, 400)
    expect((700 - b.tx) / b.sx).toBeCloseTo((700 - a.tx) / a.sx, 0); expect((400 - b.ty) / b.s).toBeCloseTo((380 - a.ty) / a.s, 0);
    fireEvent.pointerUp(svg, finger(1, 550, 400));
    expect(viewOf(container)).toEqual(b);
    fireEvent.pointerMove(svg, finger(2, 830, 390)); expect(viewOf(container).tx).toBeCloseTo(b.tx - 20, 1); expect(viewOf(container).s).toBe(b.s);
    fireEvent.pointerUp(svg, finger(2, 830, 390));
    fireEvent.click(box(/^Sector: Economic/)); expect(box(/^Sector: Economic/).getAttribute("aria-current")).toBeNull();
  });
  it("forgets a gesture the browser took over, and a tap that rolls a little is still a tap", () => {
    const { container } = chart({ mode: "zoom", defaultOpen: deep });
    zoomIn(3);
    const svg = container.querySelector("svg.ub-sankey")!;
    fireEvent.pointerDown(svg, finger(1, 400, 400)); fireEvent.pointerMove(svg, finger(1, 360, 400)); fireEvent.pointerCancel(svg, finger(1, 360, 400));
    const was = viewOf(container);
    fireEvent.pointerMove(svg, finger(1, 200, 400)); expect(viewOf(container)).toEqual(was);
    const it = box(/^Sector: Economic/);
    fireEvent.pointerDown(it, finger(1, 400, 400)); fireEvent.pointerMove(it, finger(1, 405, 404)); fireEvent.pointerUp(it, finger(1, 405, 404)); fireEvent.click(it);
    expect(viewOf(container).s).toBe(was.s); expect(it.getAttribute("aria-current")).toBe("true");
  });
  it("never traps the page: a finger scrolls it while everything shows, and at the chart's top and foot once zoomed", () => {
    const scrollBy = vi.spyOn(window, "scrollBy").mockImplementation(() => {});
    const { container } = chart({ mode: "zoom", defaultOpen: deep });
    const svg = container.querySelector("svg.ub-sankey")!;
    const drag = (from: number, to: number) => { fireEvent.pointerDown(svg, finger(1, 400, from)); fireEvent.pointerMove(svg, finger(1, 400, (from + to) / 2)); fireEvent.pointerMove(svg, finger(1, 400, to)); fireEvent.pointerUp(svg, finger(1, 400, to)); };
    const moved = () => scrollBy.mock.calls.reduce((t, [o]) => t + (o as unknown as ScrollToOptions).top!, 0);
    fireEvent.click(screen.getByRole("button", { name: /Show everything/ }));
    expect(svg.hasAttribute("data-whole")).toBe(true); // touch-action: pan-y
    drag(500, 300); expect(scrollBy).not.toHaveBeenCalled(); // the browser does it
    zoomIn(3); expect(svg.hasAttribute("data-whole")).toBe(false);
    const was = viewOf(container).ty;
    drag(400, 380); expect(viewOf(container).ty).toBeCloseTo(was - 20, 1); expect(scrollBy).not.toHaveBeenCalled();
    const room = -viewOf(container).ty;
    drag(100, 100 + room + 90); expect(viewOf(container).ty).toBe(0); expect(moved()).toBeCloseTo(-90, 0);
    scrollBy.mockRestore();
  });
  it("steps through one parent at a time when narrow", () => {
    chart({ width: 360 });
    fireEvent.click(box(/^Social development/)); fireEvent.click(box(/^Education/));
    expect(screen.getByRole("heading").textContent).toBe("Education");
    fireEvent.click(box(/^National University of Singapore/)); // a leaf, still beside its siblings
    expect(screen.getByRole("heading").textContent).toBe("National University of Singapore");
    expect(box(/^Special Education Schools/)).toBeTruthy();
    fireEvent.click(within(screen.getByRole("navigation")).getByRole("button", { name: "Budget 2026" }));
    fireEvent.click(screen.getByRole("radio", { name: "Where it comes from" }));
    fireEvent.click(box(/^Operating revenue/)); expect(box(/^GST/)).toBeTruthy();
  });
  it("shares its state by name", () => {
    chart({ bindOpen: "t.open", bindSelected: "t.sel" });
    fireEvent.click(box(/^Sector: Security/));
    expect(getShared("t.open")).toEqual(["sec:security"]); expect(getShared("t.sel")).toBe("sec:security");
  });
});

describe("a window that changes size", () => {
  let size = { w: 700, h: 560 }, tell: (() => void)[] = [];
  const spies: { mockRestore: () => void }[] = [];
  const to = (w: number, h: number) => { size = { w, h }; act(() => tell.forEach((f) => f())); };
  const begin = (w: number, h: number) => {
    size = { w, h }; tell = [];
    vi.stubGlobal("ResizeObserver", class { constructor(private f: () => void) {} observe() { tell.push(this.f); } disconnect() { tell = tell.filter((x) => x !== this.f); } });
    spies.push(vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockImplementation(() => size.w), vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockImplementation(() => size.h));
  };
  afterEach(() => { spies.splice(0).forEach((x) => x.mockRestore()); vi.unstubAllGlobals(); });
  const steps = () => document.querySelector(".ub-sankey-steps"), current = () => document.querySelector<SVGElement>('.ub-sankey-wide [aria-current="true"]')?.dataset.box;
  const view = () => document.querySelector("svg.ub-sankey g")!.getAttribute("transform");
  const draw = (p: Partial<SankeyProps> = {}) => render(<Sankey label="Budget" nodes={nodes} format={budgetFormat} titles={budgetTitles} {...p} />);

  it("a fold opens on what was chosen on the narrow side, with its branch open, and closes on it again", () => {
    begin(369, 700); draw();
    expect(steps()).not.toBeNull();
    fireEvent.click(box(/^Social development/)); fireEvent.click(box(/^Health/));
    to(707, 700);
    expect(steps()).toBeNull(); expect(current()).toBe("sp:h-O");
    to(369, 700);
    expect(screen.getByRole("heading").textContent).toBe("Health");
    fireEvent.click(within(screen.getByRole("navigation")).getByRole("button", { name: "Budget 2026" }));
    fireEvent.click(screen.getByRole("radio", { name: "Where it comes from" }));
    to(707, 700); expect(current()).toBeUndefined();
    to(369, 700); expect(box(/^Operating revenue/)).toBeTruthy();
  });
  it("on a phone the picture fills what is left of the window, in larger type when that fits, and gives it back", () => {
    begin(369, 640); draw();
    const svg = () => document.querySelector(".ub-sankey-steps svg.ub-sankey")!, tall = () => Number(svg().getAttribute("viewBox")!.split(" ")[3]);
    expect(tall()).toBeGreaterThan(600); expect(tall()).toBeLessThanOrEqual(641); expect(svg().getAttribute("data-type")).toBe("large");
    const least = parseFloat(document.querySelector<HTMLElement>(".ub-sankey-room")!.style.minHeight);
    expect(least).toBeLessThan(400);
    to(369, 300); expect(tall()).toBeLessThanOrEqual(least + 1); expect(svg().getAttribute("data-type")).toBeNull();
    expect(parseFloat(document.querySelector<HTMLElement>(".ub-sankey-room")!.style.minHeight)).toBe(least);
  });
  it("the explorer goes from columns to steps and back as one, and turning keeps what is open, picked and filtered", () => {
    begin(647, 180);
    render(<SankeyExplorer bind="turn" label="Budget" nodes={nodes} format={budgetFormat} titles={budgetTitles} filter={ministryFilter} defaultOpen={budgetOpen} />);
    setShared("turn.filter", ["sp:h-O"]);
    fireEvent.click(box(/^Sector: Social/)); expect(screen.getByRole("complementary")).toBeTruthy(); expect(steps()).toBeNull();
    const all = () => ["open", "selected", "filter", "mode"].map((k) => getShared(`turn.${k}`)), was = all();
    to(600, 200); expect(steps()).not.toBeNull(); expect(screen.queryByRole("complementary")).toBeNull();
    to(1000, 700); expect(steps()).toBeNull(); expect(screen.getByRole("complementary")).toBeTruthy();
    expect(all()).toEqual(was); expect(current()).toBe("sec:social");
  });
  it("shows the column of what the find box went to, also after moving to other columns", () => {
    begin(700, 560);
    render(<SankeyExplorer label="Budget" nodes={nodes} format={budgetFormat} titles={budgetTitles} defaultOpen={budgetOpen} find="Find" />);
    for (let i = 0; i < 2; i++) fireEvent.click(screen.getByRole("button", { name: /Show the column to the left/ }));
    expect(document.querySelector('[data-box="sp:h-O"]')).toBeNull();
    const find = screen.getByRole("combobox"); fireEvent.change(find, { target: { value: "health" } }); fireEvent.keyDown(find, { key: "Enter" });
    expect(current()).toBe("sp:h-O");
  });
  it("keeps the zoom through the narrow side, and everything stays everything", () => {
    begin(900, 560); draw({ mode: "zoom", defaultOpen: deep });
    const svg = () => document.querySelector("svg.ub-sankey")!;
    fireEvent.click(screen.getByRole("button", { name: /Show everything/ }));
    to(369, 560); to(1000, 700); expect(svg().hasAttribute("data-whole")).toBe(true);
    zoomIn(3);
    const was = view();
    to(369, 700); to(1000, 700); expect(view()).toBe(was);
  });
  it("keeps the picked box in sight when the keyboard takes the lower part of the chart", () => {
    begin(1000, 700); draw({ mode: "zoom", defaultOpen: budgetOpen, defaultSelected: "tr:biz" });
    zoomIn(2);
    const y = () => { const [, ty, s] = /translate\(\S+ (\S+)\) scale\(\S+ (\S+)\)/.exec(view()!)!, r = document.querySelector('[data-box="tr:biz"] .ub-sankey-bar')!; return Number(ty) + Number(s) * (Number(r.getAttribute("y")) + Number(r.getAttribute("height")) / 2); };
    const svg = document.querySelector("svg.ub-sankey")!;
    fireEvent.pointerDown(svg, { pointerId: 1, clientX: 400, clientY: 600 }); fireEvent.pointerMove(svg, { pointerId: 1, clientX: 400, clientY: 600 - (y() - 600) }); fireEvent.pointerUp(svg, { pointerId: 1 });
    const seen = y() > 0 && y() < 700; expect(seen).toBe(true);
    to(1000, 420); expect(y()).toBeGreaterThan(0); expect(y()).toBeLessThan(420);
  });
});

describe("zoom opens where the names and amounts are whole", () => {
  const text = (l: { lines: { parts: { text: string }[] }[] }) => l.lines.flatMap((x) => x.parts.map((p) => p.text)).join(" ");
  // the chart's room at 707×713, 823×637, 678×396 and a desktop, each without and with the panel
  const rooms = [[667, 560], [371, 560], [783, 480], [467, 480], [638, 240], [342, 240], [1360, 660], [964, 660]] as const;
  it.each(rooms.flatMap(([w, h]) => [15, 24].flatMap((slot) => [["ministries", budgetOpen], ["programmes", deep]].map(([name, open]) => ({ w, h, slot, name: name as string, open: open as string[] })))))("at 100%: $name, $w×$h, rows of $slot", ({ w, h, slot, open }) => {
    const l = layoutSankey(tree, { width: w, height: h, open, mode: "zoom", format: money, metrics: { ...METRICS, slot } });
    conserves(l); noOverlap(l);
    const labels = placeLabels(l, { format: money, width: l.width, height: l.height, canvas: true });
    expect(labels).toHaveLength(l.boxes.length);
    const words = (s: string) => s.split(" ").sort().join(" ");
    for (const x of labels) expect(words(text(x))).toBe(words(`${x.box.label} ${money(x.box.value)}`));
    // whole columns, at least two of them
    const n = l.columns.filter((c) => c.x + c.width <= w + 0.5).length;
    expect(n).toBeGreaterThanOrEqual(2); if (n < l.columns.length) expect(w - l.columns[n]!.x).toBeLessThan(27);
  });

  let size = { w: 667, h: 560 }, tell: (() => void)[] = [];
  const spies: { mockRestore: () => void }[] = [];
  const to = (w: number, h: number) => { size = { w, h }; act(() => tell.forEach((f) => f())); };
  const begin = (w: number, h: number, p: Partial<SankeyProps> = {}) => {
    size = { w, h }; tell = [];
    vi.stubGlobal("ResizeObserver", class { constructor(private f: () => void) {} observe() { tell.push(this.f); } disconnect() { tell = tell.filter((x) => x !== this.f); } });
    spies.push(vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockImplementation(() => size.w), vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockImplementation(() => size.h));
    return render(<Sankey label="Budget" nodes={nodes} format={budgetFormat} titles={budgetTitles} mode="zoom" view="chart" defaultOpen={budgetOpen} {...p} />);
  };
  afterEach(() => { spies.splice(0).forEach((x) => x.mockRestore()); vi.unstubAllGlobals(); });
  const level = () => within(screen.getByRole("group", { name: "Zoom" })).getByRole("status").textContent;
  const at = (id: string) => {
    const [, tx, ty, sx, s] = /translate\((\S+) (\S+)\) scale\((\S+) (\S+)\)/.exec(document.querySelector("svg.ub-sankey g")!.getAttribute("transform")!)!.map(Number), r = document.querySelector(`[data-box="${id}"] .ub-sankey-bar`)!, n = (a: string) => Number(r.getAttribute(a));
    return { x: tx! + sx! * n("x"), y: ty! + s! * (n("y") + n("height") / 2) };
  };
  const label = (id: string) => document.querySelector(`[data-label="${id}"]`)?.textContent ?? "";

  it.each([[667, 560], [783, 480], [638, 240], [1360, 660]])("on the budget, at 100%%: %i by %i", (w, h) => {
    begin(w, h);
    expect(level()).toBe("100%");
    const hub = at("budget"); expect(hub.x).toBeGreaterThan(0); expect(hub.x).toBeLessThan(w - 150); expect(hub.y).toBeGreaterThan(0); expect(hub.y).toBeLessThan(h);
    expect(document.querySelectorAll(".ub-sankey-head").length).toBeGreaterThanOrEqual(3);
    for (const el of document.querySelectorAll(".ub-sankey-label")) expect(el.textContent).not.toContain("…");
  });
  it("on what is chosen, else on what was opened last", () => {
    const { unmount } = begin(667, 480, { defaultSelected: "sp:h-O" });
    expect(at("sp:h-O").y).toBeGreaterThan(0); expect(at("sp:h-O").y).toBeLessThan(480); expect(at("sp:h-O").x).toBeLessThan(480); expect(label("sp:h-O")).toContain("Health");
    unmount(); spies.splice(0).forEach((x) => x.mockRestore());
    const again = begin(667, 480, { mode: "fit" }), page = (mode: "fit" | "zoom") => <Sankey label="Budget" nodes={nodes} format={budgetFormat} titles={budgetTitles} mode={mode} defaultOpen={budgetOpen} />;
    fireEvent.click(box(/^Fund top-ups/)); fireEvent.keyDown(box(/^Fund top-ups/), { key: "Escape" });
    again.rerender(page("zoom"));
    expect(level()).toBe("100%"); expect(at("tr:fund").x).toBeGreaterThan(0); expect(at("tr:fund").y).toBeGreaterThan(0); expect(at("tr:fund").y).toBeLessThan(480);
  });
  it("opening the panel and turning the screen keep the zoom, and what is chosen in view with its name whole", () => {
    begin(667, 560);
    fireEvent.click(box(/^Ministry: Health/));
    for (const [w, h] of [[371, 560], [467, 480], [964, 660], [342, 240], [667, 560]] as const) {
      to(w, h);
      expect(level()).toBe("100%"); expect(label("sp:h-O")).toMatch(/Health.*S\$/);
      const o = at("sp:h-O"); expect(o.x).toBeGreaterThanOrEqual(0); expect(o.x).toBeLessThan(w - 150); expect(o.y).toBeGreaterThan(0); expect(o.y).toBeLessThan(h);
      // and what it opened beside it
      const first = tree.byId.get("sp:h-O")!.kids[0]!.id; expect(at(first).x).toBeGreaterThan(o.x); expect(at(first).x).toBeLessThan(w);
    }
    fireEvent.click(screen.getByRole("button", { name: /Show everything/ }));
    const small = level(); expect(small).not.toBe("100%");
    fireEvent.click(box(/^Ministry: Education/)); to(371, 560); expect(level()).toBe(small); expect(at("sp:h-K").x).toBeGreaterThanOrEqual(0); expect(at("sp:h-K").x).toBeLessThan(371);
  });
  it("brings what the find box went to into view", () => {
    begin(667, 480); cleanup();
    render(<SankeyExplorer label="Budget" nodes={nodes} format={budgetFormat} titles={budgetTitles} defaultOpen={budgetOpen} defaultMode="zoom" find="Find" />);
    const find = screen.getByRole("combobox"); fireEvent.change(find, { target: { value: "changi" } }); fireEvent.keyDown(find, { key: "Enter" });
    expect(at("tr:fund0").x).toBeGreaterThan(0); expect(at("tr:fund0").x).toBeLessThan(500); expect(at("tr:fund0").y).toBeGreaterThan(0); expect(at("tr:fund0").y).toBeLessThan(480);
  });
});

describe("a press with the card up", () => {
  it.each(["mouse", "touch"])("the box is the same element from hover to click, and the press lands: %s", (pointerType) => {
    const { container } = chart({ defaultOpen: budgetOpen });
    const g = box(/^Ministry: Health/), hit = g.querySelector(".ub-sankey-hit")!, o = { pointerId: 1, pointerType, isPrimary: true, button: 0, clientX: 5, clientY: 5 };
    fireEvent.pointerEnter(hit, o); fireEvent.pointerOver(hit, o); fireEvent.pointerMove(hit, o);
    if (pointerType === "mouse") expect(container.querySelector(".ub-datatip")!.hasAttribute("hidden")).toBe(false);
    expect(hit.isConnected).toBe(true);
    fireEvent.pointerDown(hit, o); fireEvent.focus(g); fireEvent.pointerMove(hit, { ...o, clientX: 6 });
    expect(hit.isConnected).toBe(true); expect(g.contains(hit)).toBe(true);
    fireEvent.pointerUp(hit, o); if (pointerType === "touch") fireEvent.pointerLeave(hit, o);
    fireEvent.click(hit, o);
    expect(box(/^Ministry: Health/)).toBe(g); expect(g.getAttribute("aria-current")).toBe("true"); expect(g.getAttribute("aria-expanded")).toBe("true");
  });
  it("the card never takes a pointer", () => { expect(readFileSync("src/css/datatip.css", "utf8")).toMatch(/\.ub-datatip \{[^}]*pointer-events: none/); });
  it.each(["fit", "zoom"] as const)("the middle of a box's target is its bar, not its label: %s", (mode) => {
    const { container } = chart({ mode, defaultOpen: budgetOpen });
    for (const g of container.querySelectorAll(".ub-sankey-node")) {
      const [hit, bar] = [".ub-sankey-hit", ".ub-sankey-bar"].map((q) => { const r = g.querySelector(q)!; return [Number(r.getAttribute("x")), Number(r.getAttribute("width"))] as const; });
      const xs = [...g.querySelectorAll(".ub-sankey-fan path")].flatMap((p) => [...p.getAttribute("d")!.matchAll(/(-?[\d.]+),/g)].map((m) => Number(m[1])));
      const lo = Math.min(hit![0], ...xs), hi = Math.max(hit![0] + hit![1], ...xs), mid = (lo + hi) / 2;
      expect(mid).toBeGreaterThan(bar![0]); expect(mid).toBeLessThan(bar![0] + bar![1]);
    }
  });
});

describe("SankeyExplorer", () => {
  const explorer = (p = {}) => render(<SankeyExplorer label="Budget" nodes={nodes} format={budgetFormat} titles={budgetTitles} filter={ministryFilter} find="Find a ministry" {...p} />);
  const wide = () => within(document.querySelector<HTMLElement>(".ub-sankey-wide")!);
  it("opens the next level twice, then says there is no more", () => {
    explorer({ bind: "x" });
    const next = screen.getByRole("button", { name: "Open next level" });
    fireEvent.click(next); expect(wide().getByRole("button", { name: /^Ministry: Health/ })).toBeTruthy();
    fireEvent.click(next); expect(getShared<string[]>("x.open")).toContain("sp:h-O");
    expect(next).toHaveProperty("disabled", true);
    fireEvent.click(screen.getByRole("button", { name: "Collapse all" })); expect(getShared("x.open")).toEqual([]);
    expect(next).toHaveProperty("disabled", false);
  });
  it("the panel has its path first, one title, and leads on", () => {
    explorer({ defaultOpen: budgetOpen });
    fireEvent.click(wide().getByRole("button", { name: /^Ministry: Health/ }));
    const panel = within(screen.getByRole("complementary"));
    expect(panel.getByRole("navigation").textContent).toBe("Budget 2026Social development");
    expect(panel.getAllByText("Health")).toHaveLength(1);
    expect(panel.getByText("Ministry")).toBeTruthy();
    fireEvent.click(panel.getByRole("button", { name: /^Services/ }));
    expect(panel.getByRole("heading", { level: 2 }).textContent).toBe("Services");
    fireEvent.click(panel.getByRole("button", { name: "Close panel" }));
    expect(screen.queryByRole("complementary")).toBeNull();
  });
  it("finds a buried row and shows it", () => {
    explorer({ bind: "y" });
    const find = screen.getByRole("combobox", { name: "Find a ministry" });
    fireEvent.change(find, { target: { value: "changi" } }); fireEvent.keyDown(find, { key: "Enter" });
    expect(getShared("y.selected")).toBe("tr:fund0"); expect(getShared("y.open")).toEqual(["tr:t", "tr:fund"]);
    expect(wide().getByRole("button", { name: /^Changi Airport/ }).getAttribute("aria-current")).toBe("true");
  });
  it("follows state set from another island", () => {
    function Page() { const [n] = useState(nodes); return <SankeyExplorer bind="z" label="Budget" nodes={n} format={budgetFormat} filter={ministryFilter} defaultOpen={budgetOpen} />; }
    setShared("z.filter", ["sp:h-O"]);
    render(<Page />);
    expect(wide().getByRole("button", { name: /^7 other ministries/ })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Reset" }));
    expect(getShared("z.filter")).toEqual([]);
  });
});
