import "ui-baseline/css/datatip.css";
import "ui-baseline/css/card.css";
import { useEffect, useLayoutEffect, useRef, type CSSProperties, type RefObject } from "react";
import { cx } from "../lib/cx.js";
import { placeTip, type Room } from "./geometry.js";

export interface TipFact { label: string; value: string; /** A colour value, for a key beside the label. */ color?: string; strong?: boolean }
/** What the card says. Plain text only, so a label in the data can't inject markup. */
export interface TipContent { kicker?: string; swatch?: string; title?: string; figure?: string; facts?: TipFact[]; hint?: string }

export interface DatatipProps {
  /** Null hides it. */
  content: TipContent | null;
  /** The pointer, or the focused mark, in the positioned parent's own pixels. */
  x: number;
  y: number;
  /** Level with the point, to its right or left, instead of below it. */
  beside?: boolean;
  /** The point is under a finger: keep clear of it. */
  touch?: boolean;
  className?: string;
}

const swatch = (color: string) => ({ "--swatch": color }) as CSSProperties;

/** The part of the window that isn't cut off by a scrolling or clipping box around `box`, in the box's own px. */
function roomFor(box: HTMLElement): Room {
  const at = box.getBoundingClientRect(), seen = { x0: 0, y0: 0, x1: window.innerWidth, y1: window.innerHeight };
  for (let el = box.parentElement; el && el !== document.body; el = el.parentElement) {
    if (getComputedStyle(el).overflow === "visible") continue;
    const r = el.getBoundingClientRect();
    seen.x0 = Math.max(seen.x0, r.left); seen.y0 = Math.max(seen.y0, r.top); seen.x1 = Math.min(seen.x1, r.right); seen.y1 = Math.min(seen.y1, r.bottom);
  }
  return { x0: seen.x0 - at.left, y0: seen.y0 - at.top, x1: seen.x1 - at.left, y1: seen.y1 - at.top };
}

/**
 * A card opened by a tap has no "leave" to close it: the next tap outside `ref` does. It listens for the finger
 * coming up, which a swipe that scrolls the page never reports, so the card stays while the reader scrolls to see it.
 */
export function useTapAway(ref: RefObject<Element | null>, open: boolean, close: () => void) {
  const latest = useRef(close);
  latest.current = close;
  useEffect(() => {
    if (!open) return;
    const up = (e: Event) => { if (!ref.current?.contains(e.target as Node)) latest.current(); };
    document.addEventListener("pointerup", up);
    return () => document.removeEventListener("pointerup", up);
  }, [ref, open]);
}

/**
 * The hover card for a mark. Put it inside the chart's positioned box: it sits
 * below right of the point and flips to stay in that box; under a finger it goes above. It is a picture of what the
 * keyboard's announcement already says, so it is hidden from screen readers.
 */
export function Datatip({ content, x, y, beside, touch, className }: DatatipProps) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current, box = el?.offsetParent as HTMLElement | null | undefined;
    if (!el || !box || !content) return;
    const [left, top] = placeTip(x, y, el.offsetWidth, el.offsetHeight, box.clientWidth, box.clientHeight, { beside, touch, room: roomFor(box) });
    el.style.translate = `${left}px ${top}px`;
  });
  return (
    <div ref={ref} className={cx("ub-datatip", className)} data-show={content ? "" : undefined} hidden={!content} aria-hidden="true">
      {content?.kicker && <span className="ub-datatip-kicker">{content.swatch && <span className="ub-swatch" style={swatch(content.swatch)} />}{content.kicker}</span>}
      {content?.title && <strong className="ub-datatip-title">{!content.kicker && content.swatch && <span className="ub-swatch" style={swatch(content.swatch)} />}{content.title}</strong>}
      {content?.figure && <span className="ub-datatip-figure">{content.figure}</span>}
      {!!content?.facts?.length && (
        <dl className="ub-datatip-facts">
          {content.facts.map((f, i) => (
            <div key={i} data-strong={f.strong ? "" : undefined}><dt>{f.color && <span className="ub-swatch" data-shape="line" style={swatch(f.color)} />}{f.label}</dt><dd>{f.value}</dd></div>
          ))}
        </dl>
      )}
      {content?.hint && <span className="ub-datatip-hint">{content.hint}</span>}
    </div>
  );
}

/** The card's words as one sentence, for the live region. */
export const tipText = (c: TipContent): string =>
  [c.kicker, c.title, c.figure, ...(c.facts ?? []).map((f) => `${f.label} ${f.value}`), c.hint].filter(Boolean).join(". ");
