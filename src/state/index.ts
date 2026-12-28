/**
 * Shared state, kept apart from the components.
 *
 * Astro islands are separate React trees, so they can't share context or
 * useState. They can share a store. A store here has a name (a string), and
 * a string is the one thing an .astro page can hand to several islands:
 *
 *   <MultiSelect client:visible bind="budget.ministries" options={…} />
 *   <BarChart    client:visible bind="budget.ministries" … />
 *
 * Both now read and write the same value. Under each name is a Nano Stores
 * atom, so anything that speaks Nano Stores can use it too.
 */
import { useCallback, useState, useSyncExternalStore } from "react";
import { atom, type WritableAtom } from "nanostores";

export type Persist =
  /** Forget it when the page goes. */
  | false
  /** Keep it in this browser (a chosen look, a dismissed note). */
  | "local"
  /** Keep it for this tab. */
  | "session"
  /** Put it in the address bar's query, so a filtered view can be linked. */
  | "url";

export interface SharedOptions<T> { initial?: T; persist?: Persist }

interface Entry { store: WritableAtom<unknown>; initial: unknown; persist: Persist }

// one registry per page, even if a bundler ends up shipping this module twice
const REGISTRY = Symbol.for("ui-baseline.state");
type Host = { [REGISTRY]?: Map<string, Entry> };
const isServer = typeof window === "undefined";
const registry = (): Map<string, Entry> => ((globalThis as Host)[REGISTRY] ??= new Map());

const storageFor = (p: Persist) => {
  try { return p === "local" ? window.localStorage : p === "session" ? window.sessionStorage : null; } catch { return null; }
};
const storageKey = (key: string) => `ub:${key}`;

function read(key: string, persist: Persist): unknown {
  try {
    if (persist === "url") { const raw = new URLSearchParams(location.search).get(key); return raw == null ? undefined : parseUrl(raw); }
    const raw = storageFor(persist)?.getItem(storageKey(key));
    return raw == null ? undefined : JSON.parse(raw);
  } catch { return undefined; }
}
// plain strings stay readable in the address bar; everything else is JSON
const parseUrl = (raw: string) => { try { return JSON.parse(raw); } catch { return raw; } };
const toUrl = (v: unknown) => (typeof v === "string" && parseUrl(v) === v ? v : JSON.stringify(v));
const isEmpty = (v: unknown) => v == null || v === "" || (Array.isArray(v) && v.length === 0);

function write(key: string, value: unknown, entry: Entry) {
  try {
    if (entry.persist === "url") {
      const url = new URL(location.href);
      if (isEmpty(value) || JSON.stringify(value) === JSON.stringify(entry.initial)) url.searchParams.delete(key);
      else url.searchParams.set(key, toUrl(value));
      history.replaceState(history.state, "", url);
    } else storageFor(entry.persist)?.setItem(storageKey(key), JSON.stringify(value));
  } catch { /* storage can be blocked; the page still works, it just forgets */ }
}

/**
 * The store behind a name, made on first use. The first caller's `initial`
 * and `persist` win. On the server every call gets a fresh store, so one
 * visitor's request can never see another's.
 */
export function shared<T>(key: string, options: SharedOptions<T> = {}): WritableAtom<T> {
  if (isServer) return atom(options.initial as T);
  const map = registry();
  const found = map.get(key);
  if (found) {
    // an island that only reads may have made the store before the one that knows its starting value
    if (found.initial === undefined && options.initial !== undefined) {
      found.initial = options.initial;
      if (found.store.get() === undefined) found.store.set(options.initial);
    }
    if (!found.persist && options.persist) startPersisting(key, found, options.persist);
    return found.store as WritableAtom<T>;
  }
  const entry: Entry = { store: atom(options.initial as unknown), initial: options.initial, persist: false };
  map.set(key, entry);
  if (options.persist) startPersisting(key, entry, options.persist);
  return entry.store as WritableAtom<T>;
}

function startPersisting(key: string, entry: Entry, persist: Persist) {
  entry.persist = persist;
  const saved = read(key, persist);
  if (saved !== undefined) entry.store.set(saved);
  entry.store.listen((v) => write(key, v, entry));
}

/** React: like useState, but every island that names the same key shares it. */
export function useShared<T>(key: string, options: SharedOptions<T> = {}): [T, (next: T | ((prev: T) => T)) => void] {
  const [store] = useState(() => shared<T>(key, options));
  const value = useSyncExternalStore(
    (cb) => store.listen(cb),
    () => store.get() as T,
    () => options.initial as T, // what the server drew; React re-renders after hydration if the store has moved on
  );
  const set = useCallback((next: T | ((prev: T) => T)) => store.set(typeof next === "function" ? (next as (p: T) => T)(store.get() as T) : next), [store]);
  return [value, set];
}

/** Outside React: run a callback now and on every change. Returns the unsubscribe function. */
export function onShared<T>(key: string, callback: (value: T) => void, options: SharedOptions<T> = {}): () => void {
  return shared<T>(key, options).subscribe((v) => callback(v as T));
}
/** Outside React: read or set once. */
export const getShared = <T,>(key: string): T | undefined => shared<T>(key).get();
export const setShared = <T,>(key: string, value: T): void => shared<T>(key).set(value);

/** The props every control with a value takes. Use one of the three ways, not two at once. */
export interface ValueProps<T> {
  /** Controlled: you hold the value. */
  value?: T;
  /** Uncontrolled: it holds its own, starting here. */
  defaultValue?: T;
  onValueChange?: (value: T) => void;
  /** Shared: the value lives in the store with this name, for other islands to use. */
  bind?: string;
  /** With `bind`: also remember it. */
  persist?: Persist;
}

/** What a control calls to support value / defaultValue / bind in one line. */
export function useValue<T>(props: ValueProps<T>, fallback: T): [T, (next: T) => void] {
  const { value, defaultValue, onValueChange, bind, persist } = props;
  const initial = defaultValue ?? fallback;
  const [own, setOwn] = useState<T>(initial);
  const [linked, setLinked] = useMaybeShared<T>(bind, { initial, persist });
  const current = value !== undefined ? value : bind ? linked ?? initial : own;
  const set = useCallback((next: T) => {
    if (bind) setLinked(next); else if (value === undefined) setOwn(next);
    onValueChange?.(next);
  }, [bind, setLinked, value, onValueChange]);
  return [current, set];
}

const noop = () => () => {};
/** useShared, except that no key means no store. */
export function useMaybeShared<T>(key: string | undefined, options: SharedOptions<T> = {}): [T | undefined, (next: T) => void] {
  const [store] = useState(() => (key ? shared<T>(key, options) : null));
  const value = useSyncExternalStore<T | undefined>(
    store ? (cb) => store.listen(cb) : noop,
    () => (store ? (store.get() as T) : undefined),
    () => (key ? options.initial : undefined),
  );
  const set = useCallback((next: T) => { store?.set(next); }, [store]);
  return [value, set];
}
