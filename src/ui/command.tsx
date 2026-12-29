import "ui-baseline/css/combobox.css";
import "ui-baseline/css/command.css";
import "ui-baseline/css/scroll.css";
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { Dialog } from "@base-ui/react/dialog";
import { cx } from "../lib/cx.js";
import { search, type Option } from "../lib/match.js";
import { setShared, useValue, type ValueProps } from "../state/index.js";
import { IconButton } from "./button.js";
import { Marked, reveal, usePointerMoved } from "./combobox.js";
import { KeyboardWatch } from "./dialog.js";
import { densityOf, grouped } from "./field.js";
import { Icon, type IconName } from "./icon.js";

export interface Command extends Option {
  icon?: IconName;
  /** A second, quieter line. */
  description?: string;
  /** Goes to this page. */
  href?: string;
  /** Sets a shared value, so another island acts on it: { bind: "budget.sectors", value: ["social"] }. */
  set?: { bind: string; value: unknown };
}
export interface CommandPaletteProps extends Pick<ValueProps<string>, "bind" | "onValueChange"> {
  commands: Command[];
  /** Names the button, the box and the dialog. */
  label?: string;
  /** With Ctrl or Cmd, opens it from anywhere. "" for none. */
  shortcut?: string;
  /** Draws the button that opens it. Without one, use the shortcut or `openBind`. */
  trigger?: boolean;
  /** The name of a shared true or false that opens it from another island. */
  openBind?: string;
  /** Rows drawn at most. */
  limit?: number;
  onSelect?: (command: Command) => void;
  className?: string;
}

/**
 * Every page and action behind one box, opened with Ctrl or Cmd + K. `bind`
 * holds the value of the last command picked; it is emptied each time the
 * palette opens, so picking the same one twice is still heard.
 */
export function CommandPalette(props: CommandPaletteProps) {
  const { commands, label = "Search or jump to", shortcut = "k", trigger = true, openBind, limit = 60, onSelect, className } = props;
  const [open, setOpenValue] = useValue<boolean>({ bind: openBind }, false);
  const [, setLast] = useValue<string>(props, "");
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [density, setDensity] = useState<string>();
  const uid = useId();
  const button = useRef<HTMLButtonElement>(null), input = useRef<HTMLInputElement>(null), list = useRef<HTMLDivElement>(null);
  const moved = usePointerMoved();
  // the key's name differs by system; drawn after loading so the server's page matches
  const [mod, setMod] = useState("Ctrl");
  useEffect(() => { if (/Mac|iPhone|iPad/.test(navigator.platform)) setMod("⌘"); }, []);

  const setOpen = (next: boolean) => {
    if (next) { setQuery(""); setActive(0); setLast(""); setDensity(densityOf(button.current)); }
    setOpenValue(next);
  };
  const flip = useRef(() => {});
  flip.current = () => setOpen(!open);
  useEffect(() => {
    if (!shortcut) return;
    const on = (e: globalThis.KeyboardEvent) => {
      if (e.key.toLowerCase() !== shortcut.toLowerCase() || !(e.metaKey || e.ctrlKey) || e.shiftKey || e.altKey) return;
      e.preventDefault();
      flip.current();
    };
    document.addEventListener("keydown", on);
    return () => document.removeEventListener("keydown", on);
  }, [shortcut]);

  // with nothing typed they sit under their headings; once typing, best match first
  const found = useMemo(() => search(commands, query), [commands, query]);
  const groups: Array<{ group?: string; options: Command[] }> = query ? [{ options: found.slice(0, limit) }] : grouped(found.slice(0, limit));
  const rows = groups.flatMap((g) => g.options);
  useLayoutEffect(() => { if (open) reveal(list.current, list.current?.querySelector(`[data-i="${active}"]`)); }, [active, open]);

  const run = (command?: Command) => {
    if (!command || command.disabled) return;
    setOpen(false);
    setLast(command.value);
    if (command.set) setShared(command.set.bind, command.set.value);
    onSelect?.(command);
    if (command.href) window.location.assign(command.href);
  };
  const onKeyDown = (e: KeyboardEvent) => {
    const n = rows.length;
    const to = { ArrowDown: active + 1, ArrowUp: active - 1, PageDown: Math.min(n - 1, active + 8), PageUp: Math.max(0, active - 8) }[e.key];
    if (to !== undefined && n) { e.preventDefault(); setActive((to + n) % n); }
    else if (e.key === "Enter") { e.preventDefault(); run(rows[active]); }
  };

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      {trigger && (
        <Dialog.Trigger ref={button} className={cx("ub-cmd-trigger", className)} aria-keyshortcuts={shortcut ? `Control+${shortcut} Meta+${shortcut}` : undefined}>
          <Icon name="search" /><span>{label}…</span>{shortcut && <kbd className="ub-kbd" aria-hidden="true">{mod} {shortcut.toUpperCase()}</kbd>}
        </Dialog.Trigger>
      )}
      <Dialog.Portal>
        <Dialog.Backdrop className="ub-cmd-scrim" />
        <Dialog.Popup className="ub-cmd" aria-label={label} data-density={density} initialFocus={input}>
          <KeyboardWatch />
          <div className="ub-cmd-head">
            <Icon name="search" />
            <input ref={input} role="combobox" aria-expanded="true" aria-controls={`${uid}-list`} aria-autocomplete="list" aria-activedescendant={rows[active] ? `${uid}-${active}` : undefined} aria-label={label} placeholder={`${label}…`} autoComplete="off" spellCheck={false}
              value={query} onChange={(e) => { setQuery(e.target.value); setActive(0); if (list.current) list.current.scrollTop = 0; }} onKeyDown={onKeyDown} />
            <Dialog.Close render={<IconButton icon="close" label="Close" size="sm" />} />
          </div>
          <div ref={list} className="ub-listbox ub-scroll-cue" id={`${uid}-list`} role="listbox" aria-label={label} onMouseDown={(e) => e.preventDefault()}>
            {groups.map((g, k) => {
              const before = groups.slice(0, k).reduce((n, x) => n + x.options.length, 0);
              return (
                <div key={g.group ?? k} className="ub-listbox-group" role="group" aria-label={g.group}>
                  {g.group && <div className="ub-listbox-head" aria-hidden="true">{g.group}</div>}
                  {g.options.map((o, j) => {
                    const i = before + j;
                    return (
                      <div key={o.value} id={`${uid}-${i}`} data-i={i} role="option" className="ub-option" aria-selected={i === active} aria-disabled={o.disabled || undefined} data-active={i === active ? "" : undefined}
                        onMouseMove={(e) => { if (moved(e) && i !== active) setActive(i); }} onClick={() => run(o)}>
                        {o.icon && <Icon name={o.icon} />}
                        <span className="ub-option-text"><span><Marked text={o.label} query={query} /></span>{o.description && <span className="ub-option-desc">{o.description}</span>}</span>
                        {o.hint ? <span className="ub-option-hint">{o.hint}</span> : query && o.group ? <span className="ub-option-hint">{o.group}</span> : null}
                      </div>
                    );
                  })}
                </div>
              );
            })}
            {!rows.length && <div className="ub-listbox-empty">Nothing matches “{query}”</div>}
          </div>
          <div className="ub-drop-foot"><span aria-live="polite">{found.length > rows.length ? `First ${rows.length} of ${found.length}. Keep typing to narrow it.` : `${found.length} ${found.length === 1 ? "result" : "results"}`}</span><span><kbd className="ub-kbd">↑</kbd> <kbd className="ub-kbd">↓</kbd> to move, <kbd className="ub-kbd">Enter</kbd> to go</span></div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
