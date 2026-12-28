/** Shared state between islands: see store.ts for how it works. This file adds the React hooks. */
import { useCallback, useState, useSyncExternalStore } from "react";
import { shared } from "./store.js";
export * from "./store.js";
/** React: like useState, but every island that names the same key shares it. */
export function useShared(key, options = {}) {
    const [store] = useState(() => shared(key, options));
    const value = useSyncExternalStore((cb) => store.listen(cb), () => store.get(), () => options.initial);
    const set = useCallback((next) => store.set(typeof next === "function" ? next(store.get()) : next), [store]);
    return [value, set];
}
/** What a control calls to support value / defaultValue / bind in one line. */
export function useValue(props, fallback) {
    const { value, defaultValue, onValueChange, bind, persist } = props;
    const initial = defaultValue ?? fallback;
    const [own, setOwn] = useState(initial);
    const [linked, setLinked] = useMaybeShared(bind, { initial, persist });
    const current = value !== undefined ? value : bind ? linked ?? initial : own;
    const set = useCallback((next) => {
        if (bind)
            setLinked(next);
        else if (value === undefined)
            setOwn(next);
        onValueChange?.(next);
    }, [bind, setLinked, value, onValueChange]);
    return [current, set];
}
const noop = () => () => { };
/** useShared, except that no key means no store. */
export function useMaybeShared(key, options = {}) {
    const [store] = useState(() => (key ? shared(key, options) : null));
    const value = useSyncExternalStore(store ? (cb) => store.listen(cb) : noop, () => (store ? store.get() : undefined), () => (key ? options.initial : undefined));
    const set = useCallback((next) => { store?.set(next); }, [store]);
    return [value, set];
}
