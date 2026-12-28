/** Shared state between islands: see store.ts for how it works. This file adds the React hooks. */
import { useCallback, useState, useSyncExternalStore } from "react";
import { shared, type Persist, type SharedOptions } from "./store.js";
export * from "./store.js";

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
