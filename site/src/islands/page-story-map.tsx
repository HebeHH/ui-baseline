// What a finger, a pointer or the arrow keys read off the map of programmes. The blocks and their names are HTML under
// this (story.astro) and need no script; this lays the library's hover card over them, because only the big ones have
// room for a name.
import { useLayoutEffect, useRef, useState } from "react";
import { Canvas, ChartBox } from "ui-baseline/charts/plot";
import { fill } from "ui-baseline/lib/chart-theme";
import { money, share } from "ui-baseline/lib/format";

/** Where a block is, as shares of the map, then what its card says. */
export type MapTile = [x: number, y: number, w: number, h: number, slot: number, value: number, name: string, ministry: string];
export interface MapCardsProps { tiles: MapTile[]; /** What it all adds up to. */ total: number; name: string; summary: string }

const pct = (v: number) => `${v * 100}%`;

export function MapCards({ tiles, total, name, summary }: MapCardsProps) {
  const box = useRef<HTMLDivElement>(null), [height, setHeight] = useState(0);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const read = () => setHeight(Math.floor(el.clientHeight));
    read();
    const watch = new ResizeObserver(read);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  return (
    <div ref={box} className="story-map-cards">
      <ChartBox moveOn={[]}>
        <Canvas name={name} summary={summary} height={height} ml={0} mr={0}
          nav={{
            count: height ? tiles.length : 0,
            at: (i) => { const [x, y, w, h, slot, value, title, ministry] = tiles[i]!; return { f: x + w / 2, y: (y + h / 2) * height, tip: { kicker: ministry === title ? undefined : ministry, swatch: fill(slot), title, figure: money(value, { symbol: "S$" }), facts: [{ label: "Of all ministry spending", value: share(value, total) }] } }; },
            locate: (f, y) => { const i = tiles.findIndex((t) => f >= t[0] && f < t[0] + t[2] && y >= t[1] * height && y < (t[1] + t[3]) * height); return i < 0 ? null : i; },
          }}>
          {(active) => { const t = active === null ? null : tiles[active]!; return t && <rect className="ub-tile" data-active="" fill="none" x={pct(t[0])} y={t[1] * height} width={pct(t[2])} height={t[3] * height} />; }}
        </Canvas>
      </ChartBox>
    </div>
  );
}
