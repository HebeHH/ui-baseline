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

/** Outside React: run a callback now and on every change. Returns the unsubscribe function. */
export function onShared<T>(key: string, callback: (value: T) => void, options: SharedOptions<T> = {}): () => void {
  return shared<T>(key, options).subscribe((v) => callback(v as T));
}
/** Outside React: read or set once. */
export const getShared = <T,>(key: string): T | undefined => shared<T>(key).get();
export const setShared = <T,>(key: string, value: T): void => shared<T>(key).set(value);
