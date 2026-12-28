import "ui-baseline/css/feedback.css";
import type { CSSProperties, HTMLAttributes, ReactNode } from "react";
import { cx } from "../lib/cx.js";
import type { IconName } from "../lib/icons.js";
import { Icon } from "./icon.js";

export interface SkeletonProps {
  shape?: "text" | "block" | "circle";
  /** text only: this many lines, the last one short. */
  lines?: number;
  /** Token or relative sizes: "60%", "var(--space-16)". */
  width?: string;
  height?: string;
  /** Said to screen readers. Give it to one skeleton of a group, not all of them. */
  label?: string;
  className?: string;
}
/** The shape of what is coming, so the page doesn't jump when it does. */
export function Skeleton({ shape = "text", lines = 1, width, height, label, className }: SkeletonProps) {
  const style = { "--skeleton-width": width, "--skeleton-height": height } as CSSProperties;
  const bar = (key?: number) => <span key={key} className={cx("ub-skeleton", lines === 1 && className)} data-shape={shape === "text" ? undefined : shape} style={style} aria-hidden="true" />;
  return (
    <>
      {label && <span className="ub-sr-only" role="status">{label}</span>}
      {lines > 1 ? <span className={cx("ub-skeleton-lines", className)}>{Array.from({ length: lines }, (_, i) => bar(i))}</span> : bar()}
    </>
  );
}

/** Waiting, with no idea how long. The words are always there; `hideLabel` keeps them for screen readers only. */
export function Spinner({ label = "Loading", hideLabel, size = "md", className }: { label?: string; hideLabel?: boolean; size?: "sm" | "md" | "lg"; className?: string }) {
  return <span role="status" className={cx("ub-spinner", className)} data-size={size}><span className={hideLabel ? "ub-sr-only" : undefined}>{label}</span></span>;
}

export interface ProgressProps extends Omit<HTMLAttributes<HTMLDivElement>, "children"> {
  label: string;
  /** Leave it out when you don't know how far along it is. */
  value?: number;
  max?: number;
  /** Words in place of the percentage: "12 of 17 tables". */
  valueText?: string;
}
/** How far along a job is. For a share of a total, use Meter. */
export function Progress({ label, value, max = 100, valueText, className, ...rest }: ProgressProps) {
  const known = value !== undefined;
  const pct = known ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
  const text = valueText ?? (known ? `${Math.round(pct)}%` : undefined);
  return (
    <div className={cx("ub-progress", className)} data-indeterminate={known ? undefined : ""} {...rest}>
      <span aria-hidden="true">{label}</span>
      {text && <span className="ub-progress-value" aria-hidden="true">{text}</span>}
      <div className="ub-progress-track" role="progressbar" aria-label={label} aria-valuemin={known ? 0 : undefined} aria-valuemax={known ? max : undefined} aria-valuenow={value} aria-valuetext={valueText}>
        <div className="ub-progress-fill" style={known ? ({ "--value": `${pct}%` } as CSSProperties) : undefined} />
      </div>
    </div>
  );
}

export interface EmptyProps extends Omit<HTMLAttributes<HTMLDivElement>, "title"> {
  /** What is missing: "No programmes match “parks”". */
  title: ReactNode;
  icon?: IconName;
  /** The way out: "Clear filters". */
  actions?: ReactNode;
  size?: "sm" | "md";
}
/** Why there is nothing here, and what to do about it. */
export function Empty({ title, icon, actions, size = "md", className, children, ...rest }: EmptyProps) {
  return (
    <div className={cx("ub-empty", className)} data-size={size === "sm" ? "sm" : undefined} {...rest}>
      {icon && <span className="ub-empty-icon"><Icon name={icon} /></span>}
      <p className="ub-empty-title">{title}</p>
      {children && <div className="ub-empty-body">{children}</div>}
      {actions && <div className="ub-empty-actions">{actions}</div>}
    </div>
  );
}
