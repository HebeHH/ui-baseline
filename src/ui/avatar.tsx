import "ui-baseline/css/avatar.css";
import type { CSSProperties } from "react";
import { fill } from "../lib/chart-theme.js";
import { cx } from "../lib/cx.js";

const small = new Set(["of", "the", "and", "for", "de", "van", "der", "&"]);
/** "Ministry of Health" → MH, "Hebe" → H. Skips the joining words. */
export function initials(name: string): string {
  const words = name.split(/[\s-]+/).filter((w) => w && !small.has(w.toLowerCase()));
  const first = words[0]?.[0] ?? "", last = words.length > 1 ? words[words.length - 1]![0]! : "";
  return (first + last).toUpperCase();
}

export interface AvatarProps {
  /** Read aloud, and where the initials come from. */
  name: string;
  src?: string;
  /** round: a person. square: an organisation. emblem: a crest or logo, shown whole. flag: 3 to 2. */
  shape?: "round" | "square" | "emblem" | "flag";
  size?: "sm" | "md" | "lg";
  /** A chart colour behind the initials, counting from 0, when the same colour stands for it in a chart. */
  series?: number;
  /** The name is already written beside it. */
  decorative?: boolean;
  className?: string;
}
/** A picture over initials: if the picture fails to load, the initials are what is left. */
export function Avatar({ name, src, shape = "round", size = "md", series, decorative, className }: AvatarProps) {
  const whole = src && (shape === "emblem" || shape === "flag");
  const style = series === undefined ? undefined : ({ "--avatar-fill": fill(series), "--avatar-ink": "var(--color-on-fill)" } as CSSProperties);
  return (
    <span className={cx("ub-avatar", className)} data-shape={shape} data-size={size} style={style}
      role={decorative ? undefined : "img"} aria-label={decorative ? undefined : name} aria-hidden={decorative || undefined}>
      {!whole && <span>{initials(name)}</span>}
      {src && <img src={src} alt="" loading="lazy" decoding="async" />}
    </span>
  );
}

export interface AvatarGroupProps { people: AvatarProps[]; /** Show this many, then "+3 more". */ max?: number; size?: AvatarProps["size"]; label?: string; className?: string }
export function AvatarGroup({ people, max = 5, size = "md", label, className }: AvatarGroupProps) {
  const rest = people.length - max;
  return (
    <span className={cx("ub-avatar-group", className)} role="group" aria-label={label}>
      {people.slice(0, max).map((p, i) => <Avatar key={i} size={size} {...p} />)}
      {rest > 0 && <span className="ub-avatar-more">+{rest} more</span>}
    </span>
  );
}
