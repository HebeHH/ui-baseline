import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { readFileSync } from "node:fs";
import type { ReactElement } from "react";
import { AreaChart } from "../src/charts/area-chart.js";
import { BarChart } from "../src/charts/bar-chart.js";
import { DotPlot } from "../src/charts/dot-plot.js";
import { ChartFrame } from "../src/charts/frame.js";
import { clip, declutter, fitLine, overlaps, placeLabels, placeTip, textWidth, thin, tickLabels, tierOf, TIERS, wrap, type Box } from "../src/charts/geometry.js";
import { Legend } from "../src/charts/legend.js";
import { LineChart } from "../src/charts/line-chart.js";
import { ScatterChart } from "../src/charts/scatter-chart.js";
import { across, SmallMultiples } from "../src/charts/small-multiples.js";
import { Sparkline } from "../src/charts/sparkline.js";
import { cutName, layTiles, tileLines, Treemap } from "../src/charts/treemap.js";
import { getShared, setShared } from "../src/state/index.js";

const budget = JSON.parse(readFileSync("site/src/data/sg-budget.json", "utf8"));
type Raw = [string, string | null, string, number];
const spending: Raw[] = budget.spending;
const sectorOf = (id: string) => budget.sectors.find((s: { id: string }) => s.id === budget.ministrySector[id])?.label ?? "Shared by sectors";
const money = { kind: "money", symbol: "S$" } as const;
const ministries = spending.filter((r) => r[1] === "sp:s").map(([id, , name, amount]) => ({ id, name, amount, sector: sectorOf(id) }));
const tree = spending.map(([id, parent, label, value]) => ({ id, parent, label, value, sector: parent === "sp:s" ? sectorOf(id) : "" }));
const names = ["Health", "Education", "Defence", "Transport", "Sustainability and the Environment", "Social and Family Development"];
const trend = names.flatMap((ministry, k) => Array.from({ length: 11 }, (_, i) => ({ year: 2016 + i, ministry, amount: 6 + k * 2.4 + Math.sin(i + k) * 1.2 + i * (k % 3) * 0.6 })));
const parts = ministries.slice(0, 6).flatMap((m) => [{ name: m.name, kind: "Running costs", amount: m.amount * 0.8 }, { name: m.name, kind: "Development", amount: m.amount * 0.2 }]);
const signed = [{ n: "Company tax", v: 2.4 }, { n: "GST", v: 1.1 }, { n: "Stamp duties", v: -0.8 }, { n: "Vehicle quota premiums", v: -1.9 }];
const ranges = ministries.slice(0, 8).map((m, i) => ({ name: m.name, a: m.amount * (i % 2 ? 0.8 : 1.15), b: m.amount }));
const cloud = ministries.map((m) => { const kids = spending.filter((r) => r[1] === m.id); return { name: m.name, sector: m.sector, total: m.amount, programmes: kids.length, biggest: (Math.max(...kids.map((k) => k[3])) / m.amount) * 100 }; });

/* ---------- a box model of the drawing, from its own attributes ---------- */

interface Text extends Box { text: string }
/** Every label's box when the chart is `W` px wide. Reads the static markup as CSS would: percentages, tiers and all. */
function textsAt(svg: Element, W: number): { texts: Text[]; left: number; right: number; height: number } {
  const style = (svg as SVGSVGElement).style, ml = parseFloat(style.marginLeft), total = parseFloat(/- (\d+(?:\.\d+)?)px/.exec(style.width)![1]!);
  const w = W - total, tier = String(tierOf(W));
  const len = (v: string | null) => (v?.endsWith("%") ? (parseFloat(v) / 100) * w : Number(v ?? 0));
  const texts: Text[] = [];
  for (const t of svg.querySelectorAll("text")) {
    const off = t.closest("[data-tiers]");
    if (off && !off.getAttribute("data-tiers")!.split(" ").includes(tier)) continue;
    const move = /translate\((-?[\d.]+)px, (-?[\d.]+)px\)/.exec(t.getAttribute("style") ?? "");
    const cls = t.getAttribute("class") ?? "", size = cls.includes("ub-tick") || cls.includes("ub-tile-small") ? 11 : 12, bold = cls.includes("ub-tile-head");
    const boxes = [...t.children].map((line) => {
      const figure = line.querySelector("tspan"), all = line.textContent!, fig = figure?.textContent ?? "";
      const lead = all.slice(0, all.length - fig.length);
      const tw = cls.includes("ub-value") ? textWidth(all, { size, face: "data" }) : textWidth(lead, { size, bold }) + (fig ? textWidth(fig, { size, face: "data" }) + (lead ? 5 : 0) : 0);
      const x = len(line.getAttribute("x")) + Number(line.getAttribute("dx") ?? 0) + Number(move?.[1] ?? 0), base = Number(line.getAttribute("y")) + Number(move?.[2] ?? 0);
      const anchor = t.getAttribute("text-anchor"), x0 = ml + (anchor === "end" ? x - tw : anchor === "middle" ? x - tw / 2 : x);
      return { x0, x1: x0 + tw, y0: base - size * 0.75, y1: base + size * 0.2 };
    });
    texts.push({ text: t.textContent!, x0: Math.min(...boxes.map((b) => b.x0)), x1: Math.max(...boxes.map((b) => b.x1)), y0: Math.min(...boxes.map((b) => b.y0)), y1: Math.max(...boxes.map((b) => b.y1)) });
  }
  return { texts, left: 0, right: W, height: Number(svg.getAttribute("height")) };
}
const visible = (root: Element, W: number) => [...root.querySelectorAll(".ub-chart-canvas > svg")].filter((s) => { const v = s.closest("div[data-tiers]"); return !v || v.getAttribute("data-tiers")!.split(" ").includes(String(tierOf(W))); });
function check(svg: Element, W: number) {
  const { texts, right, height } = textsAt(svg, W);
  const faults: string[] = [];
  for (const t of texts) if (t.x0 < -1 || t.x1 > right + 1 || t.y0 < -1 || t.y1 > height + 1) faults.push(`"${t.text}" leaves the box at ${W}: ${[t.x0, t.x1, t.y0, t.y1].map(Math.round)} of ${W}x${height}`);
  texts.forEach((a, i) => texts.slice(i + 1).forEach((b) => { if (overlaps(a, b)) faults.push(`"${a.text}" over "${b.text}" at ${W}`); }));
  return { faults, count: texts.length };
}

const cases: Record<string, ReactElement> = {
  "line, six series": <LineChart data={trend} x="year" y="amount" series="ministry" format={money} />,
  "line, highlight, reference, notes": <LineChart data={trend} x="year" y="amount" series="ministry" format={money} highlight="Health" references={[{ y: 20, label: "Ceiling S$20bn" }, { x: 2020, label: "Circuit breaker" }]} annotations={[{ x: 2021, series: "Health", text: "Vaccination and testing peak" }]} />,
  "line, one series": <LineChart data={trend.filter((r) => r.ministry === "Health")} x="year" y="amount" format={money} zero={false} />,
  "area, stacked": <AreaChart data={trend} x="year" y="amount" series="ministry" format={money} />,
  "area, share": <AreaChart data={trend} x="year" y="amount" series="ministry" format={money} mode="share" />,
  "bars, ministries": <BarChart data={ministries} label="name" value="amount" format={money} colorBy="sector" />,
  "bars, values inside": <BarChart data={ministries} label="name" value="amount" format={money} values="inside" />,
  "bars, stacked": <BarChart data={parts} label="name" value="amount" series="kind" format={money} values="inside" />,
  "bars, grouped": <BarChart data={parts} label="name" value="amount" series="kind" layout="grouped" format={money} />,
  "bars, negative": <BarChart data={signed} label="n" value="v" format={money} />,
  "columns, years": <BarChart data={trend.filter((r) => r.ministry === "Health")} label="year" value="amount" format={money} orientation="vertical" />,
  "columns, four names": <BarChart data={signed} label="n" value="v" format={money} orientation="vertical" />,
  "columns, grouped": <BarChart data={["Q1", "Q2", "Q3", "Q4"].flatMap((q, i) => [{ q, k: "Planned", v: 5 + i }, { q, k: "Spent", v: 4.6 + i }])} label="q" value="v" series="k" layout="grouped" format={money} orientation="vertical" />,
  "bars, fixed names": <BarChart data={ministries} label="name" value="amount" format={money} labelWidth={120} domain={[0, 40]} />,
  "columns, stacked": <BarChart data={trend} label="year" value="amount" series="ministry" format={money} orientation="vertical" />,
  "dots, range": <DotPlot data={ranges} label="name" from="a" to="b" fromName="Last year" toName="This year" format={money} />,
  "scatter": <ScatterChart data={cloud} x="total" y="biggest" label="name" size="programmes" series="sector" xScale="log" format={{ kind: "percent", digits: 0 }} xFormat={money} xLabel="Ministry budget" yLabel="Share of the largest programme" trend />,
  "scatter, linear": <ScatterChart data={cloud} x="programmes" y="total" label="name" format={money} zero trend />,
  "treemap": <Treemap data={tree} format={money} colorBy="sector" />,
  "treemap, two levels": <Treemap data={tree} format={money} colorBy="sector" levels={2} />,
};

describe("every label fits", () => {
  const widths = [280, 326, 360, 420, 479, 480, 560, 640, 760, 979, 980, 1100, 1360];
  for (const [name, el] of Object.entries(cases)) {
    it(`${name}: static, inside the box and clear of each other at every width`, () => {
      const div = document.createElement("div");
      div.innerHTML = renderToString(el);
      for (const W of widths) for (const svg of visible(div, W)) {
        const { faults, count } = check(svg, W);
        expect(faults).toEqual([]);
        expect(count).toBeGreaterThan(1);
      }
    });
    it(`${name}: hydrated, same rules and same height`, () => {
      const still = document.createElement("div");
      still.innerHTML = renderToString(el);
      for (const W of [286, 360, 560, 640, 1100]) {
        const spy = vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(W);
        const { container } = render(el);
        const svgs = visible(container, W);
        expect(svgs).toHaveLength(1);
        expect(check(svgs[0]!, W).faults).toEqual([]);
        expect(svgs[0]!.getAttribute("height")).toBe(visible(still, W)[0]!.getAttribute("height"));
        expect(container.querySelector("[data-tiers]")).toBeNull();
        cleanup(); spy.mockRestore();
      }
    });
  }
});

describe("geometry", () => {
  it("measures, wraps and clips text", () => {
    expect(textWidth("iii")).toBeLessThan(textWidth("WWW"));
    expect(wrap("Social and Family Development", 110)).toEqual(["Social and Family", "Development"]);
    expect(wrap("Social and Family Development", 70)).toBeNull();
    expect(wrap("Sustainability", 20)).toBeNull();
    for (const line of clip("Agency for Science, Technology and Research Programme", 100, 2)) expect(textWidth(line)).toBeLessThanOrEqual(100);
    expect(clip("Agency for Science, Technology and Research Programme", 100, 2).at(-1)).toMatch(/…$/);
  });
  it("keeps the last tick when thinning", () => {
    const ticks = Array.from({ length: 11 }, (_, i) => ({ f: i / 10, label: String(2016 + i) }));
    expect(thin(ticks, 1000)).toHaveLength(11);
    expect(thin(ticks, 150).at(-1)).toBe(10);
    expect(thin(ticks, 150).length).toBeLessThan(6);
  });
  it("drops needless decimals from axis labels, and keeps needed ones", () => {
    expect(tickLabels([0, 10, 20], (v) => `S$${v.toFixed(1)}bn`)).toEqual(["S$0bn", "S$10bn", "S$20bn"]);
    expect(tickLabels([0, 0.5, 1], (v) => `S$${v.toFixed(1)}bn`)).toEqual(["S$0.0bn", "S$0.5bn", "S$1.0bn"]);
  });
  it("separates labels and drops the least important first", () => {
    const at = declutter([{ y: 50, h: 15, rank: 3 }, { y: 52, h: 15, rank: 2 }, { y: 54, h: 15, rank: 1 }], 0, 100) as number[];
    expect(at[1]! - at[0]!).toBeGreaterThanOrEqual(15);
    expect(at[2]! - at[1]!).toBeGreaterThanOrEqual(15);
    expect(declutter([{ y: 5, h: 15, rank: 3 }, { y: 6, h: 15, rank: 1 }], 0, 20)).toEqual([7.5, null]);
  });
  it("never puts two labels in one place", () => {
    const b = { x0: 0, y0: 0, x1: 10, y1: 10 };
    expect(placeLabels([[b], [b, { x0: 20, y0: 0, x1: 30, y1: 10 }], [b]], [], { x0: 0, y0: 0, x1: 100, y1: 100 })).toEqual([0, 1, -1]);
  });
  it("keeps a crosshair's card beside the line", () => {
    const [x, y] = placeTip(100, 150, 120, 80, 400, 300, { beside: true });
    expect(x).toBeGreaterThan(105); expect(y).toBe(110);
    expect(placeTip(350, 150, 120, 80, 400, 300, { beside: true })[0] + 120).toBeLessThan(345);
    expect(placeTip(100, 290, 120, 80, 400, 300, { beside: true })[1]).toBe(216);
  });
  it("never leaves one panel alone in the last row when it can help it", () => {
    expect([across(6, 1100), across(6, 700), across(6, 300), across(1, 1100), across(7, 1000)]).toEqual([3, 3, 1, 1, 4]);
    for (let n = 2; n <= 24; n++) for (const w of [480, 640, 980, 1240]) { const c = across(n, w); if (c > 2) expect(n % c).not.toBe(1); }
  });
  it("says something on every tile with room for text", () => {
    const fmt = (v: number) => `S$${v}bn`, msf = { name: "Social and Family Development", short: "MSF", v: 6.1 };
    expect(tileLines(msf, 110, 130, fmt)!.lines.join(" ")).toContain("Social and Family");
    expect(tileLines(msf, 40, 60, fmt)!.lines[0]).toBe("MSF");
    expect(tileLines({ name: "Headquarters", v: 3.8 }, 60, 90, fmt)!.lines[0]).toMatch(/^Head.*…$/);
    for (let w = 54; w < 200; w += 7) for (let h = 14; h < 120; h += 5) {
      const l = tileLines({ name: "Sustainability and the Environment", v: 3.7 }, w, h, fmt)!;
      expect(l, `${w}x${h}`).not.toBeNull();
      expect(l.lines.length * (l.small ? 14 : 15)).toBeLessThanOrEqual(h);
    }
    expect(tileLines(msf, 20, 60, fmt)).toBeNull(); expect(tileLines(msf, 90, 12, fmt)).toBeNull();
  });
  it("never cuts a name to a stub, and tries the edge of the tile before cutting", () => {
    const fmt = (v: number) => `S$${v}bn`;
    for (const name of ["Finance", "Organs of State", "Digital (part)", "Culture, Community and Youth", "Sustainability and the Environment"]) for (let w = 24; w < 120; w += 3) for (let h = 14; h < 100; h += 9)
      for (const line of tileLines({ name, v: 1.3 }, w, h, fmt)?.lines ?? []) if (typeof line === "string" && line.endsWith("…")) expect(line.length, `${name} at ${w}x${h}: ${line}`).toBeGreaterThan(5);
    expect(tileLines({ name: "Law", v: 0.6 }, 30, 60, fmt)!.lines).toEqual(["Law"]);
    expect(tileLines({ name: "Finance", v: 1.3 }, 30, 60, fmt)).toBeNull();
    const w = textWidth("Environment", { size: 11 });
    expect(tileLines({ name: "Sustainability and the Environment", short: "Environment", v: 3.7 }, w + 7, 20, fmt)).toMatchObject({ pad: 3, lines: ["Environment"] });
    // back to a whole word rather than part of a short piece, and no loose "and"
    expect(cutName("Security and external relations", 90, 1)).toEqual(["Security…"]);
    expect(cutName("Finance", 20, 1)).toBeNull();
  });
  it("lays a last group too thin for its name along the bottom, at the scale of the rest", () => {
    const node = (id: string, v: number) => ({ id, name: id, v, group: "", kids: [], up: null });
    const block = (id: string, ...v: number[]) => ({ node: node(id, v.reduce((a, b) => a + b, 0)), kids: v.map((x, i) => ({ node: node(`${id}${i}`, x), kids: [] })) });
    const pack = (small: number) => ({ node: node("all", 0), kids: [block("Social development", 22, 16, 10, 6, 4), block("Security", 25, 12), block("Economic development", 16, 11, 3), block("Government administration", ...[4, 3, 2, 2, 1].map((x) => x * small))] });
    for (const [small, w] of [[0.38, 820], [0.38, 310], [0.6, 820]] as const) {
      const { tiles, heads } = layTiles(pack(small), w, 384), head = heads.at(-1)!;
      expect(head).toMatchObject({ x0: 0, x1: 1, y1: 384, l: 0, r: 0 });
      const own = tiles.filter((t) => t.top.name.startsWith("Government")), first = Math.min(...own.map((t) => t.x0));
      expect(own).toHaveLength(5);
      // its name has a place no tile covers
      if (first > 0.01) expect(head.head!.x1).toBeCloseTo(first); else expect(Math.min(...own.map((t) => t.y0))).toBeGreaterThan(head.y0 + 20);
      const scale = (t: (typeof tiles)[number]) => ((t.x1 - t.x0) * w * (t.y1 - t.y0)) / t.node.v;
      for (const t of own) expect(Math.abs(scale(t) / scale(tiles[0]!) - 1), `${small} ${w}`).toBeLessThan(0.2);
      for (const a of tiles) {
        expect(a.x1).toBeLessThanOrEqual(1.000001); expect(a.y1).toBeLessThanOrEqual(384.001);
        for (const b of tiles) if (a !== b) expect(overlaps({ x0: a.x0 + 1e-6, x1: a.x1 - 1e-6, y0: a.y0 + 1e-6, y1: a.y1 - 1e-6 }, b)).toBe(false);
      }
    }
  });
  it("leaves paper between groups, but none at the chart's own edge", () => {
    const { container } = render(<Treemap data={tree} format={money} colorBy="sector" levels={2} />);
    const read = (sel: string) => [...container.querySelectorAll(sel)].map((r) => ({ y: Number(r.getAttribute("y")), end: Number(r.getAttribute("y")) + Number(r.getAttribute("height")) }));
    const all = read(".ub-tile"), under = read(".ub-tile[data-head]").filter((h) => h.y > 0);
    expect(Math.min(...all.map((t) => t.y))).toBe(0); expect(Math.max(...all.map((t) => t.end))).toBeCloseTo(380, 1);
    expect(under.length).toBeGreaterThan(0);
    for (const u of under) expect(all.some((t) => Math.abs(t.end + 3 - u.y) < 0.05), String(u.y)).toBe(true);
  });
  it("flips the hover card inside its box", () => {
    expect(placeTip(10, 10, 100, 50, 400, 300)).toEqual([24, 24]);
    expect(placeTip(390, 290, 100, 50, 400, 300)).toEqual([276, 226]);
    const [x] = placeTip(150, 10, 200, 50, 280, 300);
    expect(x).toBeGreaterThanOrEqual(4); expect(x + 200).toBeLessThanOrEqual(276);
  });
  it("keeps the card clear of a finger, and inside what shows of the window", () => {
    const W = 330, H = 280, room = { x0: -15, y0: -120, x1: 345, y1: 500 };
    for (const beside of [false, true]) for (const [w, h] of [[120, 60], [150, 140], [220, 90]] as const) for (let x = 4; x < W; x += 13) for (let y = 4; y < H; y += 13) {
      const [l, t] = placeTip(x, y, w, h, W, H, { beside, touch: true, room }), at = `${beside} ${w}x${h} at ${x},${y}: ${l},${t}`;
      expect(l, at).toBeGreaterThanOrEqual(4); expect(l + w, at).toBeLessThanOrEqual(W - 4);
      expect(t, at).toBeGreaterThanOrEqual(room.y0 + 4); expect(t + h, at).toBeLessThanOrEqual(room.y1 - 4);
      expect(x > l - 20 && x < l + w + 20 && y > t - 20 && y < t + h + 20, at).toBe(false);
    }
    // a mouse's card too stays out of the part of a tall chart that has scrolled off the screen
    expect(placeTip(100, 590, 120, 80, 400, 2000, { room: { x0: 0, y0: 200, x1: 400, y1: 600 } })[1] + 80).toBeLessThanOrEqual(596);
  });
  it("fits a line", () => { expect(fitLine([[0, 1], [1, 3], [2, 5]])).toEqual({ a: 1, b: 2 }); expect(fitLine([[1, 1], [1, 2]])).toBeNull(); });
  it("has tiers that match chart.css", () => {
    const css = readFileSync("src/css/chart.css", "utf8");
    for (const t of TIERS.slice(1)) expect(css).toContain(`${t}px`);
  });
});

describe("in the browser", () => {
  let spy: ReturnType<typeof vi.spyOn>;
  beforeEach(() => { spy = vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(640); });
  afterEach(() => { cleanup(); spy.mockRestore(); });
  const plot = () => screen.getByRole("application");

  it("static: an image with a name and a summary, no tab stop", () => {
    const html = renderToString(<LineChart name="Spending" data={trend} x="year" y="amount" series="ministry" format={money} />);
    expect(html).toContain('role="img"'); expect(html).toContain('aria-label="Spending"'); expect(html).not.toContain("tabindex");
    expect(html).toContain("6 series, 2016 to 2026");
  });
  it("hydrates every chart without a mismatch", () => {
    const wrong: unknown[] = [];
    for (const [name, el] of Object.entries(cases)) {
      const div = document.createElement("div");
      div.innerHTML = renderToString(el);
      document.body.append(div);
      let root!: Root;
      act(() => { root = hydrateRoot(div, el, { onRecoverableError: (e) => { wrong.push([name, String(e)]); } }); });
      act(() => root.unmount());
      div.remove();
    }
    expect(wrong).toEqual([]);
  });
  it("reads every point from the keyboard", () => {
    render(cases["line, six series"]!);
    fireEvent.keyDown(plot(), { key: "ArrowRight" });
    expect(screen.getByRole("status")).toHaveProperty("textContent", expect.stringContaining("2016"));
    fireEvent.keyDown(plot(), { key: "End" });
    expect(screen.getByRole("status")).toHaveProperty("textContent", expect.stringContaining("2026"));
    expect(document.querySelector(".ub-datatip")!.hasAttribute("hidden")).toBe(false);
    fireEvent.keyDown(plot(), { key: "Escape" });
    expect(document.querySelector(".ub-datatip")!.hasAttribute("hidden")).toBe(true);
  });
  /** What a browser sends for a tap: no moves, the finger leaves at once, then the mouse events it makes up, then a click. */
  const tap = (el: Element, x: number, y: number) => {
    const at = { clientX: x, clientY: y }, p = { ...at, pointerId: 5, pointerType: "touch", isPrimary: true };
    fireEvent.pointerDown(el, p); fireEvent.pointerUp(el, p); fireEvent.pointerLeave(el, p);
    fireEvent.mouseMove(el, at); fireEvent.mouseDown(el, at); fireEvent.mouseUp(el, at); fireEvent.click(el, at);
  };
  const slide = (el: Element, steps: [number, number][], last: "pointerUp" | "pointerCancel" = "pointerUp") => {
    const p = ([clientX, clientY]: [number, number]) => ({ clientX, clientY, pointerId: 6, pointerType: "touch", isPrimary: true }), seen: (string | null)[] = [];
    fireEvent.pointerDown(el, p(steps[0]!));
    for (const s of steps.slice(1)) { fireEvent.pointerMove(el, p(s)); seen.push(card()); }
    fireEvent[last](el, p(steps.at(-1)!));
    return seen;
  };
  const card = () => { const el = document.querySelector(".ub-datatip")!; return el.hasAttribute("hidden") ? null : el.querySelector(".ub-datatip-title")!.textContent; };

  it("opens the card on a tap, keeps it, and closes it on a tap elsewhere", () => {
    render(<><LineChart data={trend} x="year" y="amount" series="ministry" /><p>words</p></>);
    tap(plot(), 60, 100);
    const first = card(); expect(first).toMatch(/^20/);
    tap(plot(), 400, 100); expect(card()).toMatch(/^20/); expect(card()).not.toBe(first);
    const p = { pointerId: 7, pointerType: "touch", isPrimary: true };
    // a swipe that scrolls the page ends in a cancel, not a lift
    fireEvent.pointerDown(screen.getByText("words"), p); fireEvent.pointerCancel(screen.getByText("words"), p); expect(card()).not.toBeNull();
    fireEvent.pointerDown(screen.getByText("words"), p); fireEvent.pointerUp(screen.getByText("words"), p); expect(card()).toBeNull();
  });
  it("reads along the line under a finger that slides, and leaves a scroll alone", () => {
    render(<LineChart data={trend} x="year" y="amount" series="ministry" bind="t.slide" />);
    expect(slide(plot(), [[60, 100], [61, 112], [62, 130]], "pointerCancel")).toEqual([null, null]);
    expect(card()).toBeNull();
    const seen = slide(plot(), [[60, 100], [63, 100], [80, 102], [250, 140], [420, 190], [5000, 190]]);
    expect(seen[0]).toBeNull(); expect(new Set(seen.slice(1)).size).toBeGreaterThan(2);
    expect(card()).toBe("2026"); // off the end, still on the last point
    fireEvent.click(plot(), { clientX: 420, clientY: 190 }); // should a browser send one after a slide
    expect(getShared("t.slide") ?? null).toBeNull();
    tap(plot(), 60, 100); expect(getShared("t.slide")).toBeTruthy();
  });
  it("puts the card on the bar that was tapped, and drops it when a tap opens other tiles", () => {
    const { unmount } = render(<BarChart data={ministries} label="name" value="amount" />);
    tap(plot(), 200, 100);
    expect(card()).toBe(document.querySelector("[data-active] text")!.textContent);
    unmount();
    render(<Treemap data={tree} format={money} bind="t.tap" />);
    const tile = document.querySelectorAll('.ub-tile')[1]!;
    tap(plot(), 1 + (parseFloat(tile.getAttribute("x")!) / 100) * 638 + 10, Number(tile.getAttribute("y")) + 10);
    expect(getShared("t.tap")).toBeTruthy(); expect(card()).toBeNull();
  });
  it("gives a small dot a wider reach under a finger", () => {
    render(<ScatterChart data={[{ n: "A", x: 0, y: 0 }, { n: "B", x: 10, y: 10 }]} x="x" y="y" label="n" />);
    const dot = document.querySelector(".ub-point")!, svg = document.querySelector<SVGSVGElement>(".ub-chart-svg")!, ml = parseFloat(svg.style.marginLeft), w = 640 - parseFloat(/- (\d+)px/.exec(svg.style.width)![1]!);
    const x = ml + (parseFloat(dot.getAttribute("cx")!) / 100) * w, y = Number(dot.getAttribute("cy"));
    fireEvent.pointerMove(plot(), { pointerType: "mouse", clientX: x + 25, clientY: y }); expect(card()).toBeNull();
    tap(plot(), x + 25, y); expect(card()).toBe(dot === document.querySelectorAll(".ub-point")[0] ? "A" : "B");
  });
  it("gives every row at least 24px", () => {
    render(<BarChart data={ministries} label="name" value="amount" barSize={6} />);
    const h = Number(document.querySelector(".ub-chart-svg")!.getAttribute("height"));
    expect(h / ministries.length).toBeGreaterThanOrEqual(24);
  });
  it("fills the screen when expanded, and again when it is turned", () => {
    const rect = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) { return { top: 0, bottom: this.tagName === "FIGCAPTION" ? 380 : 0, left: 0, right: 0, width: 0, height: 0, x: 0, y: 0, toJSON: () => "" }; });
    const plotH = vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(280);
    const { container } = render(<LineChart title="T" source="S" expand data={trend} x="year" y="amount" series="ministry" />);
    const height = () => Number(container.querySelector(".ub-chart-svg")!.getAttribute("height")), was = window.innerHeight;
    Object.defineProperty(document, "fullscreenElement", { configurable: true, value: container.querySelector("figure") });
    try {
      window.innerHeight = 900; fireEvent(document, new Event("fullscreenchange")); expect(height()).toBe(900 - 100 - 8);
      window.innerHeight = 500; fireEvent(window, new Event("resize")); expect(height()).toBe(500 - 100 - 8);
    } finally { window.innerHeight = was; delete (document as { fullscreenElement?: unknown }).fullscreenElement; rect.mockRestore(); plotH.mockRestore(); }
  });
  it("follows a shared highlight and sets it on a click", () => {
    render(<BarChart data={ministries} label="name" value="amount" bind="t.pick" format={money} />);
    act(() => setShared("t.pick", "Health"));
    expect(document.querySelectorAll(".ub-bar:not([data-quiet])")).toHaveLength(1);
    fireEvent.keyDown(plot(), { key: "Home" }); fireEvent.keyDown(plot(), { key: "Enter" });
    expect(getShared("t.pick")).toBe("Defence");
    fireEvent.keyDown(plot(), { key: "Enter" });
    expect(getShared("t.pick")).toBeNull();
  });
  it("ignores a highlight this chart doesn't have", () => {
    render(<BarChart data={ministries} label="name" value="amount" highlight="Nowhere" />);
    expect(document.querySelectorAll(".ub-bar[data-quiet]")).toHaveLength(0);
  });
  it("lets a separate legend hide a series, which keeps the others' colours", () => {
    const items = names.map((id) => ({ id, color: "red" }));
    render(<><Legend items={items} bind="t.hidden" /><LineChart data={trend} x="year" y="amount" series="ministry" bindHidden="t.hidden" /></>);
    const before = document.querySelector<SVGPathElement>('[data-series="Education"]')!.style.stroke;
    fireEvent.click(screen.getByRole("button", { name: "Health" }));
    expect(getShared("t.hidden")).toEqual(["Health"]);
    expect(document.querySelector('[data-series="Health"]')).toBeNull();
    expect(document.querySelector<SVGPathElement>('[data-series="Education"]')!.style.stroke).toBe(before);
  });
  it("shows only what a multiselect chose", () => {
    render(<LineChart data={trend} x="year" y="amount" series="ministry" bindShow="t.show" />);
    expect(document.querySelectorAll("[data-series]")).toHaveLength(6);
    act(() => setShared("t.show", ["Health", "Defence"]));
    expect(document.querySelectorAll("[data-series]")).toHaveLength(2);
  });
  it("glides when the figures change, not when the width does", () => {
    const { rerender, container } = render(<BarChart data={ministries} label="name" value="amount" />);
    expect(container.querySelector(".ub-chart")!.hasAttribute("data-moving")).toBe(false);
    rerender(<BarChart data={ministries.map((m) => ({ ...m, amount: m.amount * 2 }))} label="name" value="amount" />);
    expect(container.querySelector(".ub-chart")!.hasAttribute("data-moving")).toBe(true);
  });
  it("opens a treemap block and goes back by the path", () => {
    render(<Treemap data={tree} format={money} bind="t.open" />);
    fireEvent.keyDown(plot(), { key: "ArrowRight" }); fireEvent.keyDown(plot(), { key: "ArrowRight" });
    fireEvent.keyDown(plot(), { key: "Enter" });
    expect(getShared("t.open")).toBe("sp:h-O");
    const path = screen.getByRole("navigation", { name: "Open part" });
    expect(within(path).getByText("Health")).toBeTruthy();
    fireEvent.click(within(path).getByRole("button"));
    expect(getShared("t.open")).toBeNull();
  });
  it("names every treemap tile with room for its name or figure, on the server too", () => {
    for (const W of [640, 980]) {
      spy.mockReturnValue(W);
      const still = document.createElement("div"), el = <Treemap data={tree} format={money} colorBy="sector" levels={2} />;
      still.innerHTML = renderToString(el);
      const { container } = render(el), live = visible(container, W)[0]!, was = visible(still, W)[0]!;
      const boxes = [...live.querySelectorAll(".ub-tile:not([data-head])")].filter((t) => (parseFloat(t.getAttribute("width")!) / 100) * (W - 2) >= 56 && Number(t.getAttribute("height")) >= 15);
      const own = (svg: Element) => textsAt(svg, W).texts;
      for (const b of boxes) {
        const x = (parseFloat(b.getAttribute("x")!) / 100) * (W - 2) + 1, y = Number(b.getAttribute("y")), w = (parseFloat(b.getAttribute("width")!) / 100) * (W - 2), h = Number(b.getAttribute("height"));
        for (const svg of [live, was]) expect(own(svg).filter((t) => t.x0 >= x && t.x1 <= x + w + 1 && t.y0 >= y - 1 && t.y1 <= y + h + 1).length, `${W}: ${x},${y} ${w}x${h}`).toBeGreaterThan(0);
      }
      expect(own(live).map((t) => t.text)).toEqual(own(was).map((t) => t.text));
      cleanup();
    }
  });
  it("adds a treemap up from its parts, and shows only what a filter chose", () => {
    const rows = [{ id: "all", parent: null, label: "All", value: null }, { id: "a", parent: "all", label: "A", value: null }, { id: "b", parent: "all", label: "B", value: 5 }, { id: "a1", parent: "a", label: "A1", value: 4 }, { id: "a2", parent: "a", label: "A2", value: 3 }];
    render(<Treemap title="T" data={rows} bindShow="t.map" />);
    const cells = () => [...document.querySelectorAll("tbody tr")].map((r) => r.textContent);
    expect(cells()).toEqual(["A758%", "B542%"].map((t) => t.replace("58%", "58.3%").replace("42%", "41.7%")));
    act(() => setShared("t.map", ["A2"]));
    expect(cells()).toEqual(["A3100.0%"]);
  });
  it("draws equal scales with labelWidth and domain, whatever the names and figures", () => {
    const edge = (data: { n: string; v: number }[]) => { const { container } = render(<BarChart data={data} label="n" value="v" format={money} labelWidth={120} domain={[0, 40]} />); const s = container.querySelector<SVGSVGElement>(".ub-chart-svg")!.style; cleanup(); return [s.marginLeft, s.width]; };
    expect(edge([{ n: "GST", v: 1 }])).toEqual(edge([{ n: "Sustainability and the Environment", v: 37.8 }]));
  });
  it("keeps few columns narrow, and tells gains from losses", () => {
    const { container } = render(<BarChart data={signed} label="n" value="v" orientation="vertical" signed format={money} />);
    const bars = [...container.querySelectorAll<SVGRectElement>(".ub-bar")];
    const plot = 640 - parseFloat(/- (\d+)px/.exec(container.querySelector<SVGSVGElement>(".ub-chart-svg")!.style.width)![1]!);
    for (const b of bars) expect((parseFloat(b.getAttribute("width")!) / 100) * plot).toBeLessThanOrEqual(48.1);
    expect(new Set(bars.map((b) => b.style.fill)).size).toBe(2);
    expect(container.textContent).toContain("+S$2.4bn"); expect(container.textContent).toContain("−S$1.9bn");
  });
  it("keeps the zero line off names that sit above their bars", () => {
    spy.mockReturnValue(400);
    const { container } = render(<BarChart data={ministries} label="name" value="amount" format={money} />);
    const lines = [...container.querySelectorAll(".ub-baseline")], { texts } = textsAt(container.querySelector(".ub-chart-svg")!, 400);
    expect(lines).toHaveLength(ministries.length);
    for (const l of lines) for (const t of texts.filter((t) => t.x0 < 2)) expect(Number(l.getAttribute("y1")) >= t.y1 - 1 || Number(l.getAttribute("y2")) <= t.y0 + 1).toBe(true);
  });
  it("frames itself when it has a title, with a table of its figures", () => {
    render(<BarChart title="Ministries" subtitle="S$ billion" source="MOF" data={ministries} label="name" value="amount" format={money} colorBy="sector" />);
    expect(screen.getByRole("figure", { name: "Ministries" })).toBeTruthy();
    expect(screen.getByRole("radio", { name: "Table" })).toBeTruthy();
    const table = document.querySelector("table")!;
    expect(table.querySelectorAll("tbody tr")).toHaveLength(ministries.length);
    expect(table.textContent).toContain("S$22.5bn");
    expect(document.querySelectorAll(".ub-legend button")).toHaveLength(new Set(ministries.map((m) => m.sector)).size);
  });
  it("adds up the tail", () => {
    render(<BarChart data={ministries} label="name" value="amount" limit={5} />);
    expect(document.querySelectorAll(".ub-bar")).toHaveLength(6);
    expect(document.body.textContent).toContain(`${ministries.length - 5} others`);
  });
  it("puts figures in the fixed order", () => {
    const { container } = render(<ChartFrame title="T" legend={<p>key</p>} source="S" table={{ columns: [{ key: "a", label: "A" }], rows: [{ a: 1 }] }}><i /></ChartFrame>);
    expect([...container.firstElementChild!.children].map((e) => e.className || e.tagName)).toEqual(["ub-chart-head", "P", "ub-chart-body", "ub-chart-foot"]);
  });
  it("draws small multiples on one scale", () => {
    render(<SmallMultiples title="By ministry" data={trend} facet="ministry" x="year" y="amount" context format={money} />);
    const axes = [...document.querySelectorAll(".ub-multiple")].map((p) => [...p.querySelectorAll(".ub-gridline .ub-tick, .ub-axis .ub-tick")].map((t) => t.textContent).join());
    expect(new Set(axes).size).toBe(1);
    expect(screen.getAllByRole("listitem").length).toBeGreaterThanOrEqual(6);
  });
  it("copes with nothing, one and missing", () => {
    for (const data of [[], [{ year: 2020, amount: 3, ministry: "A" }], [{ year: 2020, amount: null, ministry: "A" }, { year: 2021, amount: 4, ministry: "A" }]]) {
      const { container } = render(<><LineChart data={data} x="year" y="amount" series="ministry" /><AreaChart data={data} x="year" y="amount" series="ministry" /><BarChart data={data} label="year" value="amount" /><BarChart data={data} label="year" value="amount" orientation="vertical" /><ScatterChart data={data} x="year" y="amount" label="ministry" trend /><DotPlot data={data} label="year" to="amount" /><Treemap data={data} id="year" label="ministry" value="amount" /><Sparkline values={data.map((d) => d.amount)} label="x" /></>);
      expect(container.innerHTML).not.toMatch(/NaN|Infinity/);
      cleanup();
    }
  });
});
