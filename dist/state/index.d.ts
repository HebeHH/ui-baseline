import { type Persist, type SharedOptions } from "./store.js";
export * from "./store.js";
/** React: like useState, but every island that names the same key shares it. */
export declare function useShared<T>(key: string, options?: SharedOptions<T>): [T, (next: T | ((prev: T) => T)) => void];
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
export declare function useValue<T>(props: ValueProps<T>, fallback: T): [T, (next: T) => void];
/** useShared, except that no key means no store. */
export declare function useMaybeShared<T>(key: string | undefined, options?: SharedOptions<T>): [T | undefined, (next: T) => void];
