import "ui-baseline/css/alert.css";
import type { HTMLAttributes, ReactNode } from "react";
import { cx } from "../lib/cx.js";
import type { IconName } from "../lib/icons.js";
import { Icon } from "./icon.js";

export type AlertTone = "info" | "success" | "warning" | "error";
const tones: Record<AlertTone, { icon: IconName; word: string }> = {
  info: { icon: "info", word: "Note" }, success: { icon: "success", word: "Done" }, warning: { icon: "warning", word: "Warning" }, error: { icon: "error", word: "Error" },
};

export interface AlertProps extends Omit<HTMLAttributes<HTMLDivElement>, "title"> {
  tone?: AlertTone;
  title?: ReactNode;
  /** Swap the tone's icon. */
  icon?: IconName;
  /** Buttons or links that deal with it. */
  actions?: ReactNode;
  /** It appears after the page has loaded, so screen readers should announce it. */
  live?: boolean;
}
/** Something to know before going on. For an aside in reading text, use Callout. */
export function Alert({ tone = "info", title, icon, actions, live, className, children, ...rest }: AlertProps) {
  return (
    <div className={cx("ub-alert", className)} data-tone={tone} role={live ? (tone === "error" ? "alert" : "status") : undefined} {...rest}>
      <span className="ub-alert-icon"><Icon name={icon ?? tones[tone].icon} label={tones[tone].word} /></span>
      <div className="ub-alert-main">
        <div className="ub-alert-body">{title && <p className="ub-alert-title">{title}</p>}{children}</div>
        {actions && <div className="ub-alert-actions">{actions}</div>}
      </div>
    </div>
  );
}

export interface CalloutProps extends Omit<HTMLAttributes<HTMLElement>, "title"> {
  title?: ReactNode;
  tone?: "note" | "warn";
  /** On a sunk fill instead of between two hairlines. */
  boxed?: boolean;
}
/** An aside in reading text: a definition, a method note, a revision. */
export function Callout({ title, tone = "note", boxed, className, children, ...rest }: CalloutProps) {
  return (
    <div role="note" className={cx("ub-callout", className)} data-tone={tone === "note" ? undefined : tone} data-boxed={boxed ? "" : undefined} {...rest}>
      {title && <p className="ub-callout-title">{title}</p>}
      <div>{children}</div>
    </div>
  );
}
