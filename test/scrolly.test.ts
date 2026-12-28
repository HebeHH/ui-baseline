import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getShared } from "../src/state/index.js";
import { pickStep, startAll, startScrolly } from "../src/scrolly/scrolly-observer.js";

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

describe("startScrolly", () => {
  let y = 0, frames: FrameRequestCallback[] = [], seen: (on: boolean) => void = () => {}, n = 0;
  const TOPS = [0, 700, 1400];
  const flush = () => { const f = frames; frames = []; f.forEach((cb) => cb(0)); };
  const scrollTo = (to: number) => { y = to; window.dispatchEvent(new Event("scroll")); flush(); };
  let stops: Array<() => void> = [];

  const page = (attrs = "") => {
    const bind = `t${++n}`;
    document.body.innerHTML = `<section data-scrolly data-bind="${bind}" ${attrs}><nav>${["a", "b", "c"].map((id) => `<a href="#${id}" data-scrolly-link="${id}">${id}</a>`).join("")}</nav>${["a", "b", "c"].map((id) => `<div id="${id}" data-scrolly-step tabindex="0"></div>`).join("")}</section>`;
    const root = document.querySelector<HTMLElement>("[data-scrolly]")!;
    root.querySelectorAll<HTMLElement>("[data-scrolly-step]").forEach((s, i) => {
      s.getBoundingClientRect = () => ({ top: TOPS[i]! - y, bottom: TOPS[i]! + 700 - y }) as DOMRect;
      s.scrollIntoView = vi.fn(() => scrollTo(TOPS[i]!));
    });
    stops.push(startScrolly(root));
    seen(true);
    flush();
    return { root, bind };
  };

  beforeEach(() => {
    y = 0; frames = []; stops = [];
    vi.stubGlobal("innerHeight", 1000); // the line falls at 600
    vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => frames.push(cb));
    vi.stubGlobal("cancelAnimationFrame", () => { frames = []; });
    vi.stubGlobal("IntersectionObserver", class {
      constructor(cb: (e: Array<{ isIntersecting: boolean }>) => void) { seen = (on) => cb([{ isIntersecting: on }]); }
      observe() {} disconnect() {}
    });
  });
  afterEach(() => { stops.forEach((s) => s()); vi.unstubAllGlobals(); });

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
