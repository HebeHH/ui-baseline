import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getShared } from "../src/state/index.js";
import { pickStep, readPlace, startAll, startScrolly, topFor } from "../src/scrolly/scrolly-observer.js";
import { coinSteps } from "../site/src/data/story.js";
import { plan, rowSet, tagHeight } from "../site/src/islands/page-story-coins.js";

const boxes = (...tops: number[]) => tops.map((top, i) => ({ top, bottom: tops[i + 1] ?? top + 500 }));

describe("pickStep", () => {
  it("stays on the first step until the second one passes the line", () => {
    expect(pickStep(boxes(900, 1400), 600)).toEqual({ index: 0, progress: 0 });
    expect(pickStep(boxes(100, 601), 600).index).toBe(0);
    expect(pickStep(boxes(99, 600), 600).index).toBe(1);
  });
  it("stays on the last step once everything has gone by", () => {
    expect(pickStep(boxes(-3000, -2000, -1000), 600)).toEqual({ index: 2, progress: 1 });
  });
  it("reports how far through a step the line is, however tall the step", () => {
    expect(pickStep([{ top: -2400, bottom: 3600 }, { top: 3600, bottom: 4000 }], 600)).toEqual({ index: 0, progress: 0.5 });
  });
  it("copes with no steps and with a step that has no height", () => {
    expect(pickStep([], 600).index).toBe(-1);
    expect(pickStep([{ top: 0, bottom: 0 }], 600)).toEqual({ index: 0, progress: 0 });
  });
});

describe("a place in a step", () => {
  const box = (top: number, h: number) => ({ top, bottom: top + h });
  it("puts a step that was where a link lands where a link would land it", () => {
    expect(readPlace(box(300, 400), 300, 480)).toBe(0);
    expect(topFor(0, 900, 16, 170)).toBe(16);
  });
  it("keeps the share of a long step that has gone by", () => {
    const at = readPlace(box(100, 800), 300, 480);
    expect(at).toBe(-0.25);
    expect(topFor(at, 400, 16, 170)).toBe(-84);
  });
  it("never lands in the step before or the next one", () => {
    for (const top of [479, 400, 300, 100, -200, -318]) for (const h of [180, 300, 2000]) {
      const at = topFor(readPlace(box(top, 800), 300, 480), h, 16, 170);
      expect(at).toBeLessThan(170);
      expect(at + h).toBeGreaterThan(170);
    }
  });
});

describe("startScrolly", () => {
  let y = 0, frames: FrameRequestCallback[] = [], seen: (on: boolean) => void = () => {}, n = 0;
  const EVEN = [0, 700, 1400];
  let TOPS = EVEN, TALL = 700;
  const flush = () => { const f = frames; frames = []; f.forEach((cb) => cb(0)); };
  const scrollTo = (to: number, now = true) => { y = to; vi.stubGlobal("scrollY", y); window.dispatchEvent(new Event("scroll")); if (now) flush(); };
  /** The window changes shape, and with it every step's height. The browser leaves the page scrolled as many px as before. */
  const turn = (w: number, h: number, tall: number) => { TALL = tall; TOPS = [0, tall, 2 * tall]; vi.stubGlobal("innerWidth", w); vi.stubGlobal("innerHeight", h); window.dispatchEvent(new Event("resize")); flush(); flush(); };
  let stops: Array<() => void> = [];

  const page = (attrs = "") => {
    const bind = `t${++n}`;
    document.body.innerHTML = `<section data-scrolly data-bind="${bind}" ${attrs}><nav>${["a", "b", "c"].map((id) => `<a href="#${id}" data-scrolly-link="${id}">${id}</a>`).join("")}</nav>${["a", "b", "c"].map((id) => `<div id="${id}" data-scrolly-step tabindex="0"></div>`).join("")}</section>`;
    const root = document.querySelector<HTMLElement>("[data-scrolly]")!;
    root.querySelectorAll<HTMLElement>("[data-scrolly-step]").forEach((s, i) => {
      s.getBoundingClientRect = () => ({ top: TOPS[i]! - y, bottom: TOPS[i]! + TALL - y }) as DOMRect;
      s.scrollIntoView = vi.fn(() => scrollTo(TOPS[i]!));
    });
    stops.push(startScrolly(root));
    seen(true);
    flush();
    return { root, bind };
  };

  beforeEach(() => {
    y = 0; frames = []; stops = []; TOPS = EVEN; TALL = 700;
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    vi.stubGlobal("scrollY", 0);
    vi.stubGlobal("innerWidth", 400);
    vi.stubGlobal("scrollBy", ({ top }: { top: number }) => scrollTo(y + top, false));
    vi.stubGlobal("innerHeight", 1000); // the line falls at 600
    vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => frames.push(cb));
    vi.stubGlobal("cancelAnimationFrame", () => { frames = []; });
    vi.stubGlobal("IntersectionObserver", class {
      constructor(cb: (e: Array<{ isIntersecting: boolean }>) => void) { seen = (on) => cb([{ isIntersecting: on }]); }
      observe() {} disconnect() {}
    });
  });
  afterEach(() => { stops.forEach((s) => s()); vi.unstubAllGlobals(); vi.useRealTimers(); });

  it("starts on the first step and writes it to the root and to shared state", () => {
    const { root, bind } = page();
    expect(root.dataset.step).toBe("0");
    expect(root.dataset.live).toBe("");
    expect(getShared(`${bind}.step`)).toBe(0);
    expect(getShared(`${bind}.id`)).toBe("a");
  });
  it("follows the scroll, forwards and back", () => {
    const { root, bind } = page();
    scrollTo(150);
    expect(getShared(`${bind}.step`)).toBe(1);
    expect(root.dataset.stepId).toBe("b");
    expect([...root.querySelectorAll("[data-active]")].map((e) => e.id)).toEqual(["b"]);
    expect(root.querySelector("[aria-current]")!.textContent).toBe("b");
    scrollTo(0);
    expect(getShared(`${bind}.step`)).toBe(0);
  });
  it("catches up when a jump skips over all the steps", () => {
    const { bind } = page();
    y = 5000; seen(false); flush();
    expect(getShared(`${bind}.step`)).toBe(2);
  });
  it("stops listening while it is off the screen", () => {
    const { bind } = page();
    seen(false); flush();
    scrollTo(1000);
    expect(getShared(`${bind}.step`)).toBe(0);
  });
  it("reports progress only when asked", () => {
    const quiet = page();
    scrollTo(100);
    expect(getShared(`${quiet.bind}.progress`)).toBeUndefined();
    y = 0;
    const { root, bind } = page("data-progress");
    scrollTo(450); // the line is 350 into b, which is 700 tall
    expect(getShared(`${bind}.progress`)).toBe(0.5);
    expect(root.style.getPropertyValue("--scrolly-progress")).toBe("0.5");
  });
  it("walks the steps with the arrow keys from the progress list", () => {
    const { bind } = page();
    const links = document.querySelectorAll<HTMLAnchorElement>("[data-scrolly-link]");
    links[0]!.focus();
    const press = (key: string) => document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
    press("ArrowRight");
    expect(document.activeElement).toBe(links[1]);
    expect(getShared(`${bind}.step`)).toBe(1);
    press("End");
    expect(getShared(`${bind}.step`)).toBe(2);
    press("ArrowRight"); // already at the end
    expect(document.activeElement).toBe(links[2]);
  });
  it("leaves arrow keys alone everywhere else, so the page still scrolls", () => {
    page();
    const step = document.getElementById("a")!;
    step.focus();
    const e = new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true, cancelable: true });
    step.dispatchEvent(e);
    expect(e.defaultPrevented).toBe(false);
  });
  it("says when focus is moved with keys, so a link to a step doesn't draw a box round it", () => {
    const { root } = page();
    expect(root.dataset.keys).toBeUndefined();
    document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", bubbles: true }));
    expect(root.dataset.keys).toBe("");
    document.body.dispatchEvent(new Event("pointerdown", { bubbles: true }));
    expect(root.dataset.keys).toBeUndefined();
  });
  it("keeps the reader in the same step and place when the window turns, and back again", () => {
    const { root, bind } = page();
    scrollTo(600); // the heading of b is 100 down
    expect(root.dataset.step).toBe("1");
    turn(800, 400, 300); // 600 would now be c
    expect(root.dataset.step).toBe("1");
    expect(getShared(`${bind}.step`)).toBe(1);
    expect(y).toBe(260);
    turn(400, 1000, 700);
    expect(y).toBe(600);
  });
  it("puts them back again when the browser moves the page while it settles, but not after they touch it", () => {
    const { root } = page();
    scrollTo(600);
    turn(800, 400, 300);
    scrollTo(20); flush();
    expect(y).toBe(260);
    window.dispatchEvent(new Event("touchstart"));
    scrollTo(20); flush();
    expect(y).toBe(20);
    expect(root.dataset.step).toBe("0");
  });
  it("lets go by itself once the window has settled", () => {
    page();
    scrollTo(600);
    turn(800, 400, 300);
    vi.advanceTimersByTime(600);
    scrollTo(20); flush();
    expect(y).toBe(20);
  });
  it("leaves the page alone when only an address bar slides away", () => {
    page();
    scrollTo(600);
    turn(400, 1100, 700);
    expect(y).toBe(600);
    TOPS = [0, 710, 1420]; // whatever else moved
    window.dispatchEvent(new Event("resize")); flush();
    expect(y).toBe(600);
  });
  it("does nothing for someone who isn't in it", () => {
    page();
    scrollTo(3000);
    turn(800, 400, 300);
    expect(y).toBe(3000);
  });
  it("starts each scrolly once and lets go when stopped", () => {
    const { root, bind } = page();
    const again = startScrolly(root);
    expect(again).toBe(stops[0]);
    startAll();
    again();
    expect(root.dataset.live).toBeUndefined();
    scrollTo(150);
    expect(getShared(`${bind}.step`)).toBe(0);
  });
});

describe("the story's coins", () => {
  // phones upright and sideways, open folds, tablets, desktops: the box the coins get, after the text and the headings
  const BOXES = [[320, 240], [328, 300], [372, 330], [294, 160], [418, 200], [370, 290], [520, 300], [500, 510], [667, 380], [700, 540], [640, 1100], [860, 660], [900, 250], [280, 165], [320, 185], [334, 190], [563, 240], [579, 225], [629, 330], [629, 350], [667, 277], [704, 460], [760, 420], [120, 60], [40, 400]] as const;
  it.each(BOXES)("are all inside a box of %i by %i, and none lies on a name", (w, h) => {
    for (const step of coinSteps) {
      const { spots, tags } = plan(step, w, h, rowSet(coinSteps, step, w, h));
      expect(spots.filter(Boolean)).toHaveLength(100);
      for (const [x, y, r] of spots) { expect(x - r).toBeGreaterThanOrEqual(-0.01); expect(y - r).toBeGreaterThanOrEqual(-0.01); expect(x + r).toBeLessThanOrEqual(w + 0.01); expect(y + r).toBeLessThanOrEqual(h + 0.01); }
      for (const t of tags) {
        if (!t.group.label || t.as !== "row" && t.as !== "line") continue;
        expect(t.y).toBeGreaterThanOrEqual(-0.01); expect(t.y + t.h).toBeLessThanOrEqual(h + 0.01);
        for (const [x, y, r] of spots) expect(x + r > t.x + 0.01 && x - r < t.x + t.w - 0.01 && y + r > t.y + 0.01 && y - r < t.y + t.h - 0.01).toBe(false);
      }
    }
  });
  it.each(BOXES)("have names in a box of %i by %i that stay in their own rows and off each other", (w, h) => {
    const size = w < 560 ? 12 : 13;
    for (const step of coinSteps) {
      // where a name's words end up: in the middle of a row, from the top of a pile
      const said = plan(step, w, h, rowSet(coinSteps, step, w, h)).tags.filter((t) => t.group.label).map((t) => {
        const high = tagHeight(t, size), top = t.as === "pile" ? t.y : t.y + (t.h - high) / 2;
        expect(high, `${t.text} in ${t.w} by ${t.h}`).toBeLessThanOrEqual(t.h + 1);
        return { name: t.text, x0: t.x, x1: t.x + t.w, y0: top, y1: top + high };
      });
      for (const [i, a] of said.entries()) for (const b of said.slice(i + 1)) {
        const over = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > 0.5 ? Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) : 0;
        expect(over, `${a.name} over ${b.name}`).toBeLessThanOrEqual(1);
      }
    }
  });
  it("say a ministry's short name where its row has one line, and the whole one where it has two", () => {
    const names = (w: number, h: number) => plan(coinSteps[3]!, w, h, rowSet(coinSteps, coinSteps[3]!, w, h)).tags.map((t) => t.text);
    expect(names(629, 340)).toEqual(expect.arrayContaining(["Environment", "Digital"]));
    expect(names(700, 540)).toContain("Sustainability and the Environment");
  });
  it("lie twenty to a row where a square would leave much of the width empty", () => {
    const across = (w: number, h: number) => { const xs = plan(coinSteps[0]!, w, h).spots.map(([x, , r]) => [x - r, x + r]); return (Math.max(...xs.map((x) => x[1]!)) - Math.min(...xs.map((x) => x[0]!))) / w; };
    expect(across(667, 277)).toBeGreaterThan(0.9);
    expect(across(629, 340)).toBeGreaterThan(0.9);
    expect(across(860, 660)).toBeGreaterThan(0.7);
  });
  it("stand in columns only where the box is wide and low", () => {
    const rows = coinSteps[3]!;
    expect(rowSet(coinSteps, rows, 418, 200).cols).toBeGreaterThan(1);
    for (const [w, h] of [[328, 300], [500, 510], [860, 660]] as const) expect(rowSet(coinSteps, rows, w, h)).toMatchObject({ cols: 1, amount: "beside" });
  });
});
