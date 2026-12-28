import "ui-baseline/css/code.css";
import "ui-baseline/css/button.css";
import { useEffect, useRef, useState } from "react";
import { cx } from "../lib/cx.js";
import { Icon } from "./icon.js";

export interface CodeBlockProps {
  code: string;
  /** A file name, or what it does. */
  title?: string;
  /** Written at the right of the bar: "SQL", "CSV". */
  lang?: string;
  /** Wrap long lines instead of scrolling. */
  wrap?: boolean;
  className?: string;
}
/** Code with a title and a copy button. */
export function CodeBlock({ code, title, lang, wrap, className }: CodeBlockProps) {
  const [state, setState] = useState<"idle" | "done" | "failed">("idle");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const copy = async () => {
    try { await navigator.clipboard.writeText(code); setState("done"); } catch { setState("failed"); }
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setState("idle"), 2000);
  };
  return (
    <div className={cx("ub-code", className)} data-wrap={wrap ? "" : undefined}>
      <div className="ub-code-bar">
        {title && <span className="ub-code-title">{title}</span>}
        {lang && <span className="ub-code-lang">{lang}</span>}
        <button type="button" className="ub-btn ub-code-copy" data-variant="ghost" data-size="sm" data-done={state === "done" ? "" : undefined} onClick={copy}>
          <Icon name="copy" size="sm" /><Icon name="check" size="sm" data-done-icon="" />
          <span aria-live="polite">{state === "done" ? "Copied" : state === "failed" ? "Couldn’t copy" : "Copy"}</span>
        </button>
      </div>
      <pre className="ub-code-pre" tabIndex={0} role="region" aria-label={title ?? "Code"}><code>{code}</code></pre>
    </div>
  );
}
