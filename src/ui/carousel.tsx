import "ui-baseline/css/carousel.css";
import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cx } from "../lib/cx.js";
import { IconButton } from "./button.js";

export interface CarouselProps {
  /** Names the row for screen readers, and is its heading when `showLabel` is set. */
  label: string;
  showLabel?: boolean;
  /** How many fit across on a wide screen. Phones show one. */
  per?: 1 | 2 | 3 | 4;
  /** Each child is one item. */
  children?: ReactNode;
  className?: string;
}
/** Children of the track, or of the <astro-slot> an .astro page wraps them in. */
const itemsOf = (track: HTMLElement) => {
  const first = track.firstElementChild;
  return Array.from((first?.localName === "astro-slot" ? first : track).children) as HTMLElement[];
};

/**
 * A row of like things to move through sideways: charts in a series, pages of a
 * document. The browser does the scrolling. Not for hiding content that matters;
 * use a grid when it all fits.
 */
export function Carousel({ label, showLabel, per = 1, children, className }: CarouselProps) {
  const track = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState({ first: 0, last: 0, total: 0 });

  const measure = useCallback(() => {
    const el = track.current;
    if (!el) return;
    const items = itemsOf(el), box = el.getBoundingClientRect();
    // an item counts as shown when at least 90% of it is; the one peeking in doesn't
    const shown = items.flatMap((it, i) => { const r = it.getBoundingClientRect(); return Math.min(r.right, box.right) - Math.max(r.left, box.left) >= r.width * 0.9 ? [i] : []; });
    const next = { first: shown[0] ?? 0, last: shown.at(-1) ?? 0, total: items.length };
    setAt((was) => (was.first === next.first && was.last === next.last && was.total === next.total ? was : next));
  }, []);

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    measure();
    let frame = 0;
    const onScroll = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(measure); };
    el.addEventListener("scroll", onScroll, { passive: true });
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    ro?.observe(el);
    return () => { cancelAnimationFrame(frame); el.removeEventListener("scroll", onScroll); ro?.disconnect(); };
  }, [measure]);

  const go = (index: number) => {
    const el = track.current;
    if (!el) return;
    const items = itemsOf(el), to = items[Math.max(0, Math.min(items.length - 1, index))];
    if (to) el.scrollTo({ left: to.offsetLeft - (items[0]?.offsetLeft ?? 0) });
  };
  const start = at.first <= 0, end = at.last >= at.total - 1, fits = at.total > 0 && start && end;
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.target !== track.current) return;
    const to = { ArrowRight: at.first + 1, ArrowLeft: at.first - 1, Home: 0, End: at.total - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    go(to);
  };
  const position = at.total === 0 ? "" : at.first === at.last ? `${at.first + 1} of ${at.total}` : `${at.first + 1}–${at.last + 1} of ${at.total}`;
  return (
    <section className={cx("ub-carousel", className)} data-per={per} data-fits={fits ? "" : undefined} aria-label={label} aria-roledescription="carousel">
      <div className="ub-carousel-head">
        {showLabel && <h3 className="ub-carousel-title">{label}</h3>}
        <span className="ub-carousel-position" aria-live="polite">{position}</span>
        {!fits && (
          <>
            <IconButton icon="arrow-left" label="Previous" size="sm" variant="default" aria-disabled={start} onClick={() => !start && go(at.first - 1)} />
            <IconButton icon="arrow-right" label="Next" size="sm" variant="default" aria-disabled={end} onClick={() => !end && go(at.first + 1)} />
          </>
        )}
      </div>
      <div className="ub-carousel-track" ref={track} tabIndex={0} role="group" aria-label={label} onKeyDown={onKeyDown}>{children}</div>
    </section>
  );
}
