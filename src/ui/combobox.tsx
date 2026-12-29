import "ui-baseline/css/form.css";
import "ui-baseline/css/combobox.css";
import "ui-baseline/css/scroll.css";
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type RefObject } from "react";
import { markParts, norm, search, type Option } from "../lib/match.js";
import type { ValueProps } from "../state/index.js";
import { asOptions, useControl, useFormValue, useTyped, type ControlProps } from "./field.js";
import { Icon } from "./icon.js";

/* ---------- shared with MultiSelect and the command palette ---------- */

/** The label with the part that was typed marked. */
export function Marked({ text, query }: { text: string; query: string }) {
  const [before, hit, after] = markParts(text, query);
  return hit ? <>{before}<mark>{hit}</mark>{after}</> : <>{text}</>;
}

const MARGIN = 8; // between a dropdown and the edge of the screen
const ROOM = 240; // less than this under a finger is about four rows
const finger = () => !!window.matchMedia?.("(pointer: coarse)").matches;
/** Left edges in line; right edges in line when that runs off the screen; the middle ground when neither fits. */
export function dropX(control: { left: number; right: number }, width: number, screen: number): number {
  if (control.left + width <= screen - MARGIN) return control.left;
  if (control.right - width >= MARGIN) return control.right - width;
  return Math.max(MARGIN, screen - MARGIN - width);
}

/**
 * Hangs a dropdown on its control while focus stays in the control. The
 * dropdown stays where it is in the page, so it keeps its density, but is
 * drawn in the browser's top layer, so nothing can clip or cover it.
 * Give the dropdown popover="manual" and data-anchored.
 */
export function useAnchored(open: boolean, control: RefObject<HTMLElement | null>, drop: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const box = control.current, el = drop.current;
    if (!open || !box || !el) return;
    // without popover support it is still fixed to the control, only not above everything
    if (!el.showPopover) el.removeAttribute("popover");
    else try { el.showPopover(); } catch { /* already showing */ }
    let side: "top" | "bottom" | undefined;
    const place = (choose: boolean) => {
      const width = document.documentElement.clientWidth, height = window.innerHeight;
      const room = () => {
        // an iPhone's keyboard covers the page instead of shortening it; what is left to see is the visual viewport
        const see = window.visualViewport, zoomed = !see || see.scale !== 1, r = box.getBoundingClientRect();
        const from = zoomed ? 0 : Math.max(0, see.offsetTop), to = zoomed ? height : Math.min(height, see.offsetTop + see.height);
        return { r, below: Math.max(0, to - r.bottom), above: Math.max(0, r.top - from) };
      };
      let { r, below, above } = room();
      // the side is chosen when it opens and on resize, not while the list changes length
      if (!side || choose) {
        el.style.removeProperty("--available-height"); // measured at the height it would like
        const wants = el.offsetHeight;
        // too little room either way, as with a keyboard open: move the control to the top and use all that is under it.
        // That scroll can also slide the visible part down the page, so all of it is measured again
        if (Math.max(above, below) < Math.min(wants, ROOM) && finger()) { box.scrollIntoView?.({ block: "start", behavior: "instant" }); ({ r, below, above } = room()); }
        side = below < wants && above > below ? "top" : "bottom";
      }
      el.dataset.side = side;
      el.style.setProperty("--anchor-width", `${r.width}px`);
      el.style.setProperty("--available-height", `${side === "top" ? above : below}px`);
      el.style.setProperty("--drop-y", `${side === "top" ? height - r.top : r.bottom}px`);
      el.style.setProperty("--drop-x", `${dropX(r, el.offsetWidth, width)}px`);
    };
    const move = (e?: Event) => { if (!(e?.target instanceof Node && el.contains(e.target))) place(false); };
    const resize = () => place(true);
    place(true);
    window.addEventListener("scroll", move, { capture: true, passive: true });
    window.addEventListener("resize", resize);
    const see = window.visualViewport;
    see?.addEventListener("resize", resize);
    see?.addEventListener("scroll", move);
    const watch = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => place(false));
    watch?.observe(box);
    return () => {
      window.removeEventListener("scroll", move, { capture: true });
      window.removeEventListener("resize", resize);
      see?.removeEventListener("resize", resize);
      see?.removeEventListener("scroll", move);
      watch?.disconnect();
      try { el.hidePopover?.(); } catch { /* already gone */ }
    };
  }, [open, control, drop]);
}

/** Scrolls only the list, never the page, just enough to show a row. */
export function reveal(list: HTMLElement | null, row: Element | null | undefined) {
  if (!list || !row) return;
  const l = list.getBoundingClientRect(), r = row.getBoundingClientRect();
  if (r.top < l.top) list.scrollTop -= l.top - r.top;
  else if (r.bottom > l.bottom) list.scrollTop += r.bottom - l.bottom;
}

/** True only when the pointer itself moved, not when a row slid under it. */
export function usePointerMoved() {
  const last = useRef("");
  return (e: { clientX: number; clientY: number }) => {
    const now = `${e.clientX},${e.clientY}`, moved = now !== last.current;
    last.current = now;
    return moved;
  };
}

/** A key that focuses something from anywhere on the page, except while typing. */
export function useShortcut(key: string | undefined, run: () => void) {
  const latest = useRef(run);
  latest.current = run;
  useEffect(() => {
    if (!key) return;
    const on = (e: globalThis.KeyboardEvent) => {
      if (e.key !== key || e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented) return;
      if ((e.target as Element | null)?.closest?.("input, textarea, select, [contenteditable]")) return;
      e.preventDefault();
      latest.current();
    };
    document.addEventListener("keydown", on);
    return () => document.removeEventListener("keydown", on);
  }, [key]);
}

/* ---------- find one ---------- */

export interface ComboboxOption extends Option {
  /** A second, quieter line: a path, a parent. */
  description?: string;
}
export interface ComboboxProps extends ControlProps, ValueProps<string> {
  label: string;
  options: Array<ComboboxOption | string>;
  /**
   * "choose" holds its value and shows it in the box, like a select you can type in.
   * "jump" goes to one thing: the list waits for typing, and the box clears after a pick.
   */
  mode?: "choose" | "jump";
  /** Rows drawn at most; the foot says how many more there are. */
  limit?: number;
  /** A key that focuses the box from anywhere, usually "/". */
  shortcut?: string;
  /** Go to a page on picking: "/ministries/{value}/". */
  href?: string;
  placeholder?: string;
  /** Every pick, even of the same thing twice. */
  onSelect?: (option: ComboboxOption) => void;
}

/** Finds one thing by name, by its quiet keywords, or by part of either. */
export function Combobox(props: ComboboxProps) {
  const { label, mode = "choose", limit = 40, shortcut, href, placeholder, disabled, name, onSelect } = props;
  const jump = mode === "jump";
  const options = useMemo(() => asOptions<ComboboxOption>(props.options), [props.options]);
  const c = useControl(props);
  const [value, set] = useFormValue(c.id, props, "");
  const uid = useId();
  const [query, setQuery] = useState<string | null>(null); // null: not typing, so the box shows what is chosen
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const root = useRef<HTMLDivElement>(null), drop = useRef<HTMLDivElement>(null), list = useRef<HTMLDivElement>(null), input = useRef<HTMLInputElement>(null);
  const moved = usePointerMoved(), touched = useRef(false); // the click on its way is a finger's

  const chosen = options.find((o) => o.value === value);
  const typed = query ?? "";
  const found = useMemo(() => search(options, typed), [options, typed]);
  const rows = found.slice(0, limit);
  const shown = open && !(jump && !norm(typed));
  useAnchored(shown, root, drop);
  // left before the script came, it is as if it had been left after: a search nobody is in is over
  useTyped(c.id, (text, focused) => { if (focused) { setQuery(text); setActive(0); setOpen(true); } else input.current!.value = jump ? "" : chosen?.label ?? ""; });
  useShortcut(shortcut, () => { input.current?.focus(); input.current?.select(); });
  const showRow = (i: number) => reveal(list.current, list.current?.querySelector(`[data-i="${i}"]`));
  useLayoutEffect(() => { if (shown) showRow(active); }, [active, shown]);

  const start = () => { setActive(Math.max(0, query === null ? rows.findIndex((o) => o.value === value) : 0)); setOpen(true); };
  const close = () => { setOpen(false); setQuery(null); };
  /** `done`: picked by a finger, whose keyboard would stay up over what it went to. */
  const pick = (o?: ComboboxOption, done = false) => {
    if (!o || o.disabled) return;
    close();
    if (done) input.current?.blur();
    set(o.value);
    onSelect?.(o);
    if (href) window.location.assign(href.replaceAll("{value}", encodeURIComponent(o.value)));
  };
  const step = (by: number) => { if (rows.length) setActive((active + by + rows.length) % rows.length); };
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); if (shown) step(e.key === "ArrowDown" ? 1 : -1); else start(); }
    else if (e.key === "Enter" && shown) { e.preventDefault(); pick(rows[active], finger()); }
    else if (e.key === "Escape" && (shown || query)) { e.preventDefault(); e.stopPropagation(); close(); }
  };

  return c.frame(
    <div {...c.root("ub-cb")} ref={root} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) close(); }}>
      <span className="ub-search">
        <Icon name="search" />
        <input ref={input} id={c.id} {...c.aria} className="ub-input" type="search" role="combobox" autoComplete="off" spellCheck={false} disabled={disabled}
          aria-expanded={shown} aria-controls={`${uid}-list`} aria-autocomplete="list" aria-activedescendant={shown && rows[active] ? `${uid}-${active}` : undefined}
          placeholder={placeholder ?? (jump ? `${label}…` : "Type to find…")}
          value={query ?? (jump ? "" : chosen?.label ?? "")}
          onChange={(e) => { setQuery(e.target.value); setActive(0); setOpen(true); }}
          onClick={() => { if (!shown && !jump) start(); }}
          onFocus={(e) => { if (!jump && chosen) e.target.select(); }}
          onKeyDown={onKeyDown} />
        {typed && !disabled ? <button type="button" className="ub-clear" aria-label="Clear what you typed" onMouseDown={(e) => e.preventDefault()} onClick={() => { setQuery(""); setActive(0); input.current?.focus(); }}><Icon name="close" /></button>
          : !jump && chosen && query === null && !disabled ? <button type="button" className="ub-clear" aria-label={`Clear ${chosen.label}`} onClick={() => { set(""); input.current?.focus(); }}><Icon name="close" /></button>
          : shortcut && !typed ? <kbd className="ub-kbd" aria-hidden="true">{shortcut}</kbd> : null}
      </span>
      {name && <input type="hidden" name={name} value={value} />}
      {shown && (
        <div ref={drop} className="ub-drop" data-anchored="" popover="manual" onPointerDown={(e) => { touched.current = e.pointerType === "touch"; }} onMouseDown={(e) => e.preventDefault()}>
          <div ref={list} className="ub-listbox ub-scroll-cue" id={`${uid}-list`} role="listbox" aria-label={label}>
            {rows.map((o, i) => (
              <div key={o.value} id={`${uid}-${i}`} data-i={i} role="option" className="ub-option" aria-selected={jump ? i === active : o.value === value} data-active={i === active ? "" : undefined} aria-disabled={o.disabled || undefined}
                onMouseMove={(e) => { if (moved(e) && i !== active) setActive(i); }} onClick={() => pick(o, touched.current || finger())}>
                <span className="ub-option-text"><span><Marked text={o.label} query={typed} /></span>{o.description && <span className="ub-option-desc">{o.description}</span>}</span>
                {o.hint && <span className="ub-option-hint">{o.hint}</span>}
                {!jump && <Icon name="check" className="ub-option-tick" />}
              </div>
            ))}
            {!rows.length && <div className="ub-listbox-empty">Nothing matches “{typed}”</div>}
          </div>
          {rows.length > 0 && <div className="ub-drop-foot"><span>{found.length > limit ? `First ${limit} of ${found.length}. Keep typing to narrow it.` : `${found.length} ${found.length === 1 ? "match" : "matches"}`}</span><span><kbd className="ub-kbd">Enter</kbd> to {jump ? "go" : "choose"}</span></div>}
        </div>
      )}
      <span className="ub-sr-only" aria-live="polite">{shown && typed ? `${found.length} ${found.length === 1 ? "match" : "matches"}` : ""}</span>
    </div>,
  );
}
