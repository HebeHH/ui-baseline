import { type RefObject } from "react";
/** False on the server and while hydrating, true after: for controls that only work with JavaScript. */
export declare const useMounted: () => boolean;
/** The element's inner width in px, kept up to date; null on the server and until it has been measured. */
export declare function useSize(ref: RefObject<HTMLElement | null>): number | null;
/**
 * True from the render in which `deps` changed until the move is over. Marks only
 * have geometry transitions while it is true, so new data glides and a window
 * resize doesn't. The durations are tokens (0 under reduced motion).
 */
export declare function useMoving(deps: readonly unknown[]): boolean;
