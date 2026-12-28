import "ui-baseline/css/card.css";
import type { CSSProperties, HTMLAttributes, ReactNode } from "react";
import { series as seriesColor } from "../lib/chart-theme.js";
import { cx } from "../lib/cx.js";
import { useValue, type ValueProps } from "../state/index.js";
import { Icon, type IconName } from "./icon.js";

export interface SwatchProps extends Omit<HTMLAttributes<HTMLSpanElement>, "color"> {
  /** Which chart colour, counting from 0. */
  series?: number;
  /** Or any token: "var(--color-chart-context)". */
  color?: string;
  shape?: "square" | "dot" | "line";
}
/** The small colour key beside a name. Decorative: the name does the talking. */
export function Swatch({ series, color, shape = "square", className, style, ...rest }: SwatchProps) {
  const swatch = color ?? (series === undefined ? undefined : seriesColor(series));
  return <span aria-hidden="true" className={cx("ub-swatch", className)} data-shape={shape === "square" ? undefined : shape} style={{ "--swatch": swatch, ...style } as CSSProperties} {...rest} />;
}

export interface TagProps extends HTMLAttributes<HTMLSpanElement> {
  /** up, down and warn are for status only. */
  tone?: "neutral" | "accent" | "ink" | "up" | "down" | "warn";
  icon?: IconName;
  series?: number;
}
/** A static label: what kind of thing this is, or its status. */
export function Tag({ tone = "neutral", icon, series, className, children, ...rest }: TagProps) {
  return (
    <span className={cx("ub-tag", className)} data-tone={tone === "neutral" ? undefined : tone} {...rest}>
      {icon && <Icon name={icon} size="sm" />}{series !== undefined && <Swatch series={series} />}{children}
    </span>
  );
}

export interface ChipProps extends ValueProps<boolean> {
  /** With an href it is a link (a filter kept in the address), and `current` marks the one you are on. */
  href?: string;
  current?: boolean;
  series?: number;
  count?: ReactNode;
  disabled?: boolean;
  className?: string;
  children?: ReactNode;
}
/** A filter you press on and off. Share its value with other islands through `bind`. */
export function Chip({ href, current, series, count, disabled, className, children, ...value }: ChipProps) {
  const [on, setOn] = useValue<boolean>(value, false);
  const inner = <>{series !== undefined && <Swatch series={series} />}{children}{count !== undefined && <span className="ub-chip-count">{count}</span>}</>;
  if (href !== undefined) return <a className={cx("ub-chip", className)} href={href} aria-current={current || undefined}>{inner}</a>;
  return <button type="button" className={cx("ub-chip", className)} aria-pressed={on} disabled={disabled} onClick={() => setOn(!on)}>{inner}</button>;
}
/** Chips that filter the same thing. */
export const ChipRow = ({ label, className, children }: { label: string; className?: string; children: ReactNode }) =>
  <div role="group" aria-label={label} className={cx("ub-chip-row", className)}>{children}</div>;
