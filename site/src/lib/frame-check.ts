// What can be measured about a page at a size: run on a frame of the devices page, or on the page you are in.
// It finds faults you can count (sideways scrolling, small targets, cut names). It can't say whether a page looks right.

export interface Fault { kind: string; what: string; more?: string }

/** Things met only by a screen reader or the keyboard, and a slider's own hidden input: no finger lands on them. */
const UNSEEN = ".ub-skip, .ub-sr-only, .ub-slider input, [aria-hidden=true], [inert]";

const INTERACTIVE = "a[href], button, input:not([type=hidden]), select, textarea, summary, [role=button], [role=tab], [role=option], [role=menuitem], [role=slider], [role=switch], [tabindex='0']";

const name = (el: Element) => {
  const cls = [...el.classList].filter((c) => !c.startsWith("astro-")).slice(0, 2).join(".");
  const words = (el.getAttribute("aria-label") || el.textContent || (el as HTMLInputElement).placeholder || "").trim().replace(/\s+/g, " ").slice(0, 28);
  return `${el.tagName.toLowerCase()}${cls ? `.${cls}` : ""}${words ? ` “${words}”` : ""}`;
};

/** Makes a document answer as if a finger were the pointer: rewrites its (pointer) and (hover) media queries in place. */
export function pretendTouch(doc: Document): number {
  let changed = 0;
  const swap = (s: string) => s.replace(/\((?:any-)?pointer:\s*coarse\)/g, "(min-width: 0px)").replace(/\((?:any-)?hover:\s*hover\)|\((?:any-)?pointer:\s*fine\)/g, "(max-width: 0px)").replace(/\((?:any-)?hover:\s*none\)/g, "(min-width: 0px)"); /* check-tokens: ok always true and never true */
  const walk = (rules: CSSRuleList) => { for (const r of rules) {
    const m = (r as CSSMediaRule).media;
    if (m && /pointer|hover/.test(m.mediaText)) { m.mediaText = swap(m.mediaText); changed++; }
    if ((r as CSSGroupingRule).cssRules) walk((r as CSSGroupingRule).cssRules);
  } };
  const win = doc.defaultView!, real = win.matchMedia.bind(win);
  win.matchMedia = (query) => real(swap(query));
  const bars = doc.createElement("style"); bars.textContent = "* { scrollbar-width: none !important }"; doc.head.append(bars); // a phone's scrollbars take no room
  for (const sheet of doc.styleSheets) try { walk(sheet.cssRules); } catch { /* another site's sheet */ }
  return changed;
}

export function check(win: Window, touch: boolean): Fault[] {
  const doc = win.document, root = doc.documentElement, out: Fault[] = [];
  const W = root.clientWidth, H = win.innerHeight;
  const say = (kind: string, what: string, more?: string) => { if (!out.some((f) => f.kind === kind && f.what === what)) out.push({ kind, what, more }); };
  const shown = (el: Element) => { const r = el.getBoundingClientRect(); return r.width > 1 && r.height > 1 && (el as any).checkVisibility?.({ opacityProperty: true, visibilityProperty: true }) !== false; };
  const style = (el: Element) => win.getComputedStyle(el);
  /** The nearest ancestor that scrolls or hides what is outside it, sideways. */
  const holder = (el: Element) => { for (let p = el.parentElement; p && p !== doc.body && p !== root; p = p.parentElement) { const o = style(p).overflowX; if (o !== "visible") return { p, scrolls: o === "auto" || o === "scroll" }; } return null; };

  if (root.scrollWidth > W + 1) say("Page scrolls sideways", `by ${root.scrollWidth - W}px`);
  const all = [...doc.body.querySelectorAll("*")].filter((e) => !e.closest("svg") || e.tagName === "svg" || e.matches(INTERACTIVE) || e.tagName === "text");
  for (const el of all) {
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) continue;
    if ((r.right > W + 1 || r.left < -1) && r.top < 1e5) {
      const h = holder(el);
      const text = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim()) || el.matches(INTERACTIVE);
      if (text && shown(el) && !el.closest(UNSEEN)) { if (!h || (!h.scrolls && h.p.getBoundingClientRect().right > W + 1)) say("Runs off the screen", name(el), `${Math.round(Math.max(r.right - W, -r.left))}px`); }
    }
  }
  const targets = [...doc.querySelectorAll(INTERACTIVE)].filter((e) => shown(e) && !(e as HTMLButtonElement).disabled && !e.closest(UNSEEN));
  const boxes = targets.map((el) => {
    // a native box inside its label is as big as the label
    const area = el.matches("input[type=checkbox], input[type=radio]") ? el.closest("label") ?? el : el;
    return { el, r: area.getBoundingClientRect() };
  });
  const floor = touch ? 32 : 24;
  for (const { el, r } of boxes) {
    if (style(el).display === "inline" && el.tagName === "A") continue; // a link in a sentence
    if (el.closest("svg")) continue;
    // an invisible ::before or ::after can make the area bigger than the mark
    let w = r.width, h = r.height;
    for (const p of ["::before", "::after"]) { const s = win.getComputedStyle(el, p); if (s.content !== "none" && s.position === "absolute") { w = Math.max(w, parseFloat(s.width) || 0); h = Math.max(h, parseFloat(s.height) || 0); } }
    if (Math.min(w, h) < floor - 0.5) say(`Target under ${floor}px`, name(el), `${Math.round(w)}×${Math.round(h)}`);
  }
  if (touch) for (const el of doc.querySelectorAll("input:not([type=checkbox], [type=radio], [type=range], [type=hidden]), select, textarea")) if (shown(el) && parseFloat(style(el).fontSize) < 16) say("Field text under 16px", name(el), style(el).fontSize); /* check-tokens: ok words, not a size */
  for (let i = 0; i < boxes.length && boxes.length < 600; i++) for (let j = i + 1; j < boxes.length; j++) {
    const a = boxes[i]!, b = boxes[j]!;
    if (a.el.contains(b.el) || b.el.contains(a.el) || a.el.closest("svg") || b.el.closest("svg") || a.el.closest("label") && a.el.closest("label") === b.el.closest("label")) continue;
    if (a.el.closest(".ub-search") && a.el.closest(".ub-search") === b.el.closest(".ub-search")) continue; // a clear button sits in its box
    const w = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left), h = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
    if (w > 6 && h > 6 && w * h > 0.3 * Math.min(a.r.width * a.r.height, b.r.width * b.r.height)) {
      const mid = [(Math.max(a.r.left, b.r.left) + w / 2), (Math.max(a.r.top, b.r.top) + h / 2)] as const;
      const pinned = (e: Element) => { for (let p: Element | null = e; p; p = p.parentElement) if (/fixed|sticky/.test(style(p).position)) return true; return false; };
      if (!pinned(a.el) && !pinned(b.el) && mid[0] > 0) say("Controls overlap", `${name(a.el)} and ${name(b.el)}`);
    }
  }
  for (const el of all) {
    if (el.closest(UNSEEN)) continue;
    const s = style(el);
    if (/hidden|clip/.test(s.overflowX) && el.scrollWidth > el.clientWidth + 2 && el.clientWidth > 8 && [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim()) && shown(el)) say("Name cut short", name(el), `${el.clientWidth} of ${el.scrollWidth}px`);
    if (parseFloat(s.fontSize) < 10.9 && [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim()) && shown(el)) say("Text under 11px", name(el), s.fontSize); /* check-tokens: ok words, not a size */
    if (/fixed|sticky/.test(s.position)) { const r = el.getBoundingClientRect(); if (r.width > W * 0.6 && r.height > H * 0.4 && r.height < H * 1.5 && !el.closest(".ub-scrolly") && shown(el)) say("Pinned part takes much of the screen", name(el), `${Math.round((r.height / H) * 100)}% of the height`); }
  }
  return out;
}
