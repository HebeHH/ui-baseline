import "ui-baseline/css/datatip.css";
import "ui-baseline/css/card.css";
import { useLayoutEffect, useRef, type CSSProperties } from "react";
import { cx } from "../lib/cx.js";
import { placeTip } from "./geometry.js";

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
  className?: string;
}

const swatch = (color: string) => ({ "--swatch": color }) as CSSProperties;

/**
 * The hover card for a mark. Put it inside the chart's positioned box: it sits
 * below right of the point and flips to stay in that box. It is a picture of what the
 * keyboard's announcement already says, so it is hidden from screen readers.
 */
export function Datatip({ content, x, y, beside, className }: DatatipProps) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current, box = el?.offsetParent as HTMLElement | null | undefined;
    if (!el || !box || !content) return;
    const [left, top] = placeTip(x, y, el.offsetWidth, el.offsetHeight, box.clientWidth, box.clientHeight, { beside });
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
