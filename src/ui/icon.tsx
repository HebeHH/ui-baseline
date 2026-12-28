import "ui-baseline/css/reset.css";
import type { SVGProps } from "react";
import { cx } from "../lib/cx.js";
import { iconPaths, type IconName } from "../lib/icons.js";

export type { IconName };
export interface IconProps extends Omit<SVGProps<SVGSVGElement>, "name"> {
  name: IconName;
  size?: "sm" | "md";
  /** Only when the icon carries meaning on its own; otherwise it is hidden from screen readers. */
  label?: string;
}

/** An inline icon. Its stroke weight and line caps come from the look. */
export function Icon({ name, size = "md", label, className, ...rest }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={cx("ub-icon", className)} data-size={size === "sm" ? "sm" : undefined}
      role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true} {...rest}>
      <path d={iconPaths[name]} />
    </svg>
  );
}
