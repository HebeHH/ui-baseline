import "ui-baseline/css/figure.css";
import "ui-baseline/css/surface.css";
import type { CSSProperties, HTMLAttributes, ReactNode } from "react";
import { cx } from "../lib/cx.js";

export interface FigureProps extends HTMLAttributes<HTMLElement> {
  src?: string;
  /** What the picture shows. "" only if the caption already says it. */
  alt?: string;
  width?: number;
  height?: number;
  caption?: ReactNode;
  /** Who made it, or where it is from. */
  credit?: ReactNode;
  framed?: boolean;
}
/** A picture, print or stage with a caption and credit. Give `src`, or put anything inside. For charts, use the chart frame. */
export function Figure({ src, alt = "", width, height, caption, credit, framed, className, children, ...rest }: FigureProps) {
  return (
    <figure className={cx("ub-figure", className)} data-framed={framed ? "" : undefined} {...rest}>
      <div className="ub-figure-media">{src && <img src={src} alt={alt} width={width} height={height} loading="lazy" decoding="async" />}{children}</div>
      {(caption || credit) && <figcaption>{caption && <span className="ub-figure-caption">{caption}</span>}{credit && <span className="ub-figure-credit">{credit}</span>}</figcaption>}
    </figure>
  );
}

/** One big number and the sentence that explains it. */
export function PullFigure({ value, className, children, ...rest }: HTMLAttributes<HTMLDivElement> & { value: ReactNode }) {
  return <div className={cx("ub-pull-figure ub-on-feature", className)} {...rest}><b className="ub-pull-figure-value">{value}</b><p className="ub-pull-figure-text">{children}</p></div>;
}

/** Keeps its shape while the picture, map or frame inside it loads. */
export function AspectRatio({ ratio = "16 / 9", fit = "cover", className, style, ...rest }: HTMLAttributes<HTMLDivElement> & { /** "3 / 2", or a number. */ ratio?: string | number; fit?: "cover" | "contain" }) {
  return <div className={cx("ub-ratio", className)} data-fit={fit === "contain" ? "contain" : undefined} style={{ "--ratio": ratio, ...style } as CSSProperties} {...rest} />;
}
