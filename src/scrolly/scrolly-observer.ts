/**
 * The whole of scrollytelling's JavaScript: work out which step the reader is on and say so.
 *
 * It writes to two places, and nothing else on the page needs to know it exists:
 *   the root element   data-step, data-step-id and --scrolly-progress, for graphics made of CSS alone
 *   shared state       "<bind>.step", "<bind>.id" and, if asked, "<bind>.progress", for islands
 *
 * It moves the page in two cases only: to bring a step fully into view when someone reaches it by keyboard, and to keep
 * the reader where they were when the window changes shape (a phone turned, a fold opened).
 */
import { setShared } from "../state/store.js";

export interface Box { top: number; bottom: number }

/**
 * Pure: the current step is the last one whose top has passed the line. Before the first step gets there
 * it is the first; after the last one it stays the last. Only tops count, so a step may be shorter than
 * the text above it or taller than three screens.
 */
export function pickStep(boxes: readonly Box[], line: number): { index: number; progress: number } {
  if (!boxes.length) return { index: -1, progress: 0 };
  let index = 0;
  for (let i = 1; i < boxes.length; i++) if (boxes[i]!.top <= line) index = i;
  const { top, bottom } = boxes[index]!;
  const raw = bottom > top ? (line - top) / (bottom - top) : 0;
  // three decimals: finer than a pixel on a tall step, and it stops tiny scrolls waking every island
  return { index, progress: Math.round(Math.min(1, Math.max(0, raw)) * 1000) / 1000 };
}

/**
 * Pure: where in a step the reader is, in a form that outlives a change of layout. `land` is where a link to the step
 * puts its top. From 0 to 1 the top is still on its way up from the line to there, so the heading is in view; below 0
 * it is the share of the step that has gone by since.
 */
export function readPlace({ top, bottom }: Box, land: number, line: number): number {
  return top >= land ? (top - land) / Math.max(1, line - land) : (top - land) / Math.max(1, bottom - top);
}
/** Pure: the top that puts the reader back there, in a step now this tall. It never lands them in the step before, or (but for the last one) the next. */
export function topFor(place: number, height: number, land: number, line: number, last = false): number {
  const top = land + place * (place >= 0 ? Math.max(1, line - land) : height);
  return Math.min(line - 2, last ? top : Math.max(top, line - height + 2));
}

/** An address bar sliding away changes the height by less than this, and nobody's place is lost: the steps are sized in svh. */
const BAR = 150;
/** How long after a change the browser may still move the page by itself, in ms: a phone does so while it turns. */
const SETTLE = 500;
/** The one scrolly the reader is in, so two on a page don't both hold on to them. */
let reading: HTMLElement | null = null;

const running = new WeakMap<HTMLElement, () => void>();

/** Starts one <Scrolly>. Safe to call twice. Returns a function that stops it. */
export function startScrolly(root: HTMLElement): () => void {
  const already = running.get(root);
  if (already) return already;
  const steps = [...root.querySelectorAll<HTMLElement>("[data-scrolly-step]")].filter((s) => s.closest("[data-scrolly]") === root);
  if (!steps.length) return () => {};
  const links = [...root.querySelectorAll<HTMLAnchorElement>("[data-scrolly-link]")];
  const bind = root.dataset.bind;
  const wantsProgress = root.dataset.progress !== undefined;
  let line = 0, lands: number[] = [], step = -1, progress = -1, frame = 0, listening = false;

  const readLine = () => {
    line = ((parseFloat(getComputedStyle(root).getPropertyValue("--scrolly-line")) || 60) / 100) * window.innerHeight;
    const under = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    lands = steps.map((s) => under + (parseFloat(getComputedStyle(s).scrollMarginTop) || 0));
  };

  /*
   * A new shape gives the steps new heights, or puts them beside the graphic instead of under it, and the browser keeps
   * only how many px the page was scrolled: that is now another step. So the reader's place is noted as they scroll, and
   * put back for as long as the window is settling, or until they touch the page themselves.
   */
  let place: { index: number; at: number } | null = null, seenY = -Infinity, width = window.innerWidth, height = window.innerHeight, holding = 0;
  const HANDS = ["wheel", "touchstart", "touchmove", "pointerdown", "keydown"] as const;
  const letGo = () => {
    if (!holding) return;
    clearTimeout(holding);
    holding = 0;
    for (const e of HANDS) window.removeEventListener(e, letGo, true);
  };
  const hold = () => {
    if (holding) clearTimeout(holding); else for (const e of HANDS) window.addEventListener(e, letGo, { capture: true, passive: true });
    holding = window.setTimeout(letGo, SETTLE);
  };
  const putBack = ({ index, at }: { index: number; at: number }) => {
    const { top, bottom } = steps[index]!.getBoundingClientRect();
    const by = Math.round(top - topFor(at, bottom - top, lands[index]!, line, index === steps.length - 1));
    if (by) window.scrollBy({ top: by, behavior: "instant" });
    seenY = window.scrollY;
  };

  const update = () => {
    frame = 0;
    if (!root.isConnected) return stop();
    if (holding && place) putBack(place);
    const boxes = steps.map((s) => s.getBoundingClientRect());
    let now = pickStep(boxes, line);
    // a scrolly at the very end of a page: the last steps may never rise as far as the line
    const page = document.documentElement;
    const last = boxes.length - 1;
    if (page.scrollHeight > window.innerHeight && window.scrollY + window.innerHeight >= page.scrollHeight - 2 && boxes[last]!.top < window.innerHeight && boxes[last]!.bottom > 0) now = { index: last, progress: 1 };
    // only when the reader has scrolled: after a change of shape the old place still counts, however often it changes
    if (Math.abs(window.scrollY - seenY) > 1) {
      seenY = window.scrollY;
      place = boxes[0]!.top <= line && boxes[last]!.bottom > 0 ? { index: now.index, at: readPlace(boxes[now.index]!, lands[now.index]!, line) } : null;
      if (place) reading = root; else if (reading === root) reading = null;
    }
    if (now.index !== step) {
      step = now.index;
      const id = steps[step]!.id;
      steps.forEach((s, i) => s.toggleAttribute("data-active", i === step));
      for (const a of links) { if (a.dataset.scrollyLink === id) a.setAttribute("aria-current", "step"); else a.removeAttribute("aria-current"); }
      root.dataset.step = String(step);
      root.dataset.stepId = id;
      if (bind) { setShared(`${bind}.id`, id); setShared(`${bind}.step`, step); }
    }
    if (wantsProgress && now.progress !== progress) {
      progress = now.progress;
      root.style.setProperty("--scrolly-progress", String(progress));
      if (bind) setShared(`${bind}.progress`, progress);
    }
  };
  const queue = () => { frame ||= requestAnimationFrame(update); };
  const resize = () => {
    readLine();
    if (window.innerWidth !== width || Math.abs(window.innerHeight - height) > BAR) {
      width = window.innerWidth; height = window.innerHeight;
      if (place && reading === root) hold();
    }
    queue();
  };

  /** Listen to scrolling only while the scrolly is near the screen. */
  const listen = (on: boolean) => {
    if (on === listening) return;
    listening = on;
    if (on) window.addEventListener("scroll", queue, { passive: true }); else window.removeEventListener("scroll", queue);
  };
  const seen = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver((entries) => {
    listen(entries[entries.length - 1]!.isIntersecting);
    queue(); // also on the way out: a jump past the whole thing must still leave it on the right step
  }, { rootMargin: "25% 0px" });
  if (seen) seen.observe(root); else listen(true);
  window.addEventListener("resize", resize);

  /** Tab reaches every step. Bring a step to where a link to it would, or it could be focused but not current. */
  const focus = (e: FocusEvent) => {
    const target = e.target as HTMLElement;
    if (steps.includes(target) && target.matches(":focus-visible")) target.scrollIntoView({ block: "start" });
  };
  /** In the progress list the arrow keys walk through the steps, with focus staying in the list. */
  const keys = (e: KeyboardEvent) => {
    const from = links.indexOf(e.target as HTMLAnchorElement);
    if (from < 0 || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const to = e.key === "ArrowRight" || e.key === "ArrowDown" ? from + 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? from - 1 : e.key === "Home" ? 0 : e.key === "End" ? links.length - 1 : -1;
    const link = links[to];
    if (!link) return;
    e.preventDefault();
    link.focus({ preventScroll: true });
    steps.find((s) => s.id === link.dataset.scrollyLink)?.scrollIntoView({ block: "start" });
  };
  /** Whether focus is being moved with keys: the ring on a step shows only then. The key goes down before focus arrives, so listen everywhere. */
  const tabbing = (e: KeyboardEvent) => { if (e.key === "Tab") root.dataset.keys = ""; };
  const pointing = () => { delete root.dataset.keys; };
  document.addEventListener("keydown", tabbing, true);
  document.addEventListener("pointerdown", pointing, true);
  root.addEventListener("focusin", focus);
  root.addEventListener("keydown", keys);

  const stop = () => {
    listen(false);
    letGo();
    if (reading === root) reading = null;
    seen?.disconnect();
    cancelAnimationFrame(frame);
    window.removeEventListener("resize", resize);
    root.removeEventListener("focusin", focus);
    root.removeEventListener("keydown", keys);
    document.removeEventListener("keydown", tabbing, true);
    document.removeEventListener("pointerdown", pointing, true);
    delete root.dataset.live;
    delete root.dataset.keys;
    running.delete(root);
  };
  running.set(root, stop);
  readLine();
  update();
  root.dataset.live = ""; // from here on the other steps may be dimmed
  return stop;
}

export function startAll(scope: ParentNode = document) {
  for (const root of scope.querySelectorAll<HTMLElement>("[data-scrolly]")) startScrolly(root);
}
