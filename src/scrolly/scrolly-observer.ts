/**
 * The whole of scrollytelling's JavaScript: work out which step the reader is on and say so.
 *
 * It writes to two places, and nothing else on the page needs to know it exists:
 *   the root element   data-step, data-step-id and --scrolly-progress, for graphics made of CSS alone
 *   shared state       "<bind>.step", "<bind>.id" and, if asked, "<bind>.progress", for islands
 *
 * It never moves the page, except to bring a step fully into view when someone reaches it by keyboard.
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
  let line = 0, step = -1, progress = -1, frame = 0, listening = false;

  const readLine = () => { line = ((parseFloat(getComputedStyle(root).getPropertyValue("--scrolly-line")) || 60) / 100) * window.innerHeight; };

  const update = () => {
    frame = 0;
    if (!root.isConnected) return stop();
    const boxes = steps.map((s) => s.getBoundingClientRect());
    let now = pickStep(boxes, line);
    // a scrolly at the very end of a page: the last steps may never rise as far as the line
    const page = document.documentElement;
    const last = boxes.length - 1;
    if (page.scrollHeight > window.innerHeight && window.scrollY + window.innerHeight >= page.scrollHeight - 2 && boxes[last]!.top < window.innerHeight && boxes[last]!.bottom > 0) now = { index: last, progress: 1 };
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
  const resize = () => { readLine(); queue(); };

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
