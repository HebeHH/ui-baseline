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
import { type WritableAtom } from "nanostores";
export type Persist = 
/** Forget it when the page goes. */
false
/** Keep it in this browser (a chosen look, a dismissed note). */
 | "local"
/** Keep it for this tab. */
 | "session"
/** Put it in the address bar's query, so a filtered view can be linked. */
 | "url";
export interface SharedOptions<T> {
    initial?: T;
    persist?: Persist;
}
/**
 * The store behind a name, made on first use. The first caller's `initial`
 * and `persist` win. On the server every call gets a fresh store, so one
 * visitor's request can never see another's.
 */
export declare function shared<T>(key: string, options?: SharedOptions<T>): WritableAtom<T>;
/** Outside React: run a callback now and on every change. Returns the unsubscribe function. */
export declare function onShared<T>(key: string, callback: (value: T) => void, options?: SharedOptions<T>): () => void;
/** Outside React: read or set once. */
export declare const getShared: <T>(key: string) => T | undefined;
export declare const setShared: <T>(key: string, value: T) => void;
