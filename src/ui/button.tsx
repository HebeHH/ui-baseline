import "ui-baseline/css/button.css";
import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from "react";
import { cx } from "../lib/cx.js";
import { Icon, type IconName } from "./icon.js";

export type ButtonVariant = "primary" | "secondary" | "default" | "ghost" | "link";
export type ButtonSize = "sm" | "md" | "lg";
interface Own {
  /** primary: the one main action. secondary: big but not main. default: everyday. ghost: toolbars. link: reads as text. */
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: IconName;
  iconEnd?: IconName;
  busy?: boolean;
  className?: string;
  children?: ReactNode;
}
type AsButton = Own & Omit<ButtonHTMLAttributes<HTMLButtonElement>, keyof Own> & { href?: undefined };
type AsLink = Own & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, keyof Own> & { href: string };
export type ButtonProps = AsButton | AsLink;

/** A button, or a link that looks like one when it has an href. */
export function Button({ variant = "default", size = "md", icon, iconEnd, busy, className, children, ...rest }: ButtonProps) {
  const shared = { className: cx("ub-btn", className), "data-variant": variant, "data-size": size, "aria-busy": busy || undefined };
  const inner = <>{icon && <Icon name={icon} />}{children}{iconEnd && <Icon name={iconEnd} />}</>;
  if (rest.href !== undefined) return <a {...shared} {...(rest as AnchorHTMLAttributes<HTMLAnchorElement>)}>{inner}</a>;
  return <button type="button" {...shared} {...(rest as ButtonHTMLAttributes<HTMLButtonElement>)}>{inner}</button>;
}

export type IconButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "aria-label" | "children"> & {
  icon: IconName;
  /** Read aloud, and shown as the browser's tooltip. Required, because an icon alone doesn't say what it does. */
  label: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
};
/** A square button with only an icon. */
export function IconButton({ icon, label, variant = "ghost", size = "md", className, ...rest }: IconButtonProps) {
  return (
    <button type="button" className={cx("ub-btn", className)} data-variant={variant} data-size={size} data-icon-only="" aria-label={label} title={label} {...rest}>
      <Icon name={icon} />
    </button>
  );
}

/** Commands that belong together, spaced or joined into one strip. */
export function ButtonGroup({ joined, className, children, label }: { joined?: boolean; className?: string; children: ReactNode; label?: string }) {
  return <div role="group" aria-label={label} className={cx(joined ? "ub-btn-group" : "ub-btn-row", className)}>{children}</div>;
}
