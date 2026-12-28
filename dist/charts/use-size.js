import { useLayoutEffect, useEffect, useState, useSyncExternalStore } from "react";
const never = () => () => { };
/** False on the server and while hydrating, true after: for controls that only work with JavaScript. */
export const useMounted = () => useSyncExternalStore(never, () => true, () => false);
/** The element's inner width in px, kept up to date; null on the server and until it has been measured. */
export function useSize(ref) {
    const [width, setWidth] = useState(null);
    useLayoutEffect(() => {
        const el = ref.current;
        if (!el)
            return;
        // whole pixels, so a scrollbar or zoom rounding can't set off a loop of redraws
        const measure = () => { const w = Math.floor(el.clientWidth); if (w > 0)
            setWidth(w); };
        measure();
        if (typeof ResizeObserver === "undefined")
            return;
        const ro = new ResizeObserver(measure);
        ro.observe(el);
        return () => ro.disconnect();
    }, [ref]);
    return width;
}
/**
 * True from the render in which `deps` changed until the move is over. Marks only
 * have geometry transitions while it is true, so new data glides and a window
 * resize doesn't. The durations are tokens (0 under reduced motion).
 */
export function useMoving(deps) {
    const [seen, setSeen] = useState(deps);
    const [turn, setTurn] = useState(0);
    const [done, setDone] = useState(0);
    if (deps.length !== seen.length || deps.some((d, i) => !Object.is(d, seen[i]))) {
        setSeen(deps);
        setTurn(turn + 1);
    }
    useEffect(() => {
        if (turn === 0)
            return;
        const t = setTimeout(() => setDone(turn), 600); // longer than --duration-slow
        return () => clearTimeout(t);
    }, [turn]);
    return turn !== done;
}
