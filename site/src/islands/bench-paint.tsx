// The worked example for ui/bench and ui/drawing: how long a wall takes to paint. Rough sums, one drawing, no chart.
import { useState, type CSSProperties } from "react";
import { Answer, Bench, BenchGroup, Playback, usePlayback } from "ui-baseline/ui/bench";
import { Drawing, Person } from "ui-baseline/ui/drawing";
import { Button } from "ui-baseline/ui/button";
import { Slider } from "ui-baseline/ui/slider";
import { clock, duration } from "ui-baseline/lib/format";

const START = 9 * 60, TALL = 2.4, PACE = 5, DRY = 120; // minutes past midnight, metres, minutes a square metre, minutes between coats
const LONGEST = 10; // metres: the scale is set for this, so a longer wall looks longer

export function PaintWall() {
  const [long, setLong] = useState(8), [coats, setCoats] = useState(2), [people, setPeople] = useState(1);
  const coat = (long * TALL * PACE) / people, total = coat * coats + DRY * (coats - 1);
  const { at, setAt, playing, setPlaying, restart } = usePlayback({ to: total, seconds: 9, start: coat * 0.55 });
  const now = Math.min(at, total), round = Math.min(coats - 1, Math.floor(now / (coat + DRY))), within = now - round * (coat + DRY);
  const done = Math.min(1, within / coat), drying = within > coat && round < coats - 1, over = now >= total;
  return (
    <Bench
      answer={<Answer figure={duration(total)} live={!playing} action={people === 1 && <Button onClick={() => setPeople(2)}>Ask a friend to help</Button>}
        detail={coats > 1 ? `${duration(DRY * (coats - 1))} of that is waiting for paint to dry. Start at ${clock(START)} and you finish at ${clock(START + total)}.` : `Start at ${clock(START)} and you finish at ${clock(START + total)}.`}>
        to paint this wall
      </Answer>}
      figure={
        <Drawing ratio={0.34} label={`A wall ${long} metres long, ${over ? "finished" : drying ? "drying" : `coat ${round + 1}, ${Math.round(done * 100)}% done`}.`}>{(w, h) => {
          const floor = h - 26, m = Math.min((w - 48) / LONGEST, (floor - 28) / TALL), left = 24, wall = long * m, top = floor - TALL * m, part = wall / people, tall = 1.65 * m, tint = (c: string) => ({ "--tint": `var(${c})` }) as CSSProperties;
          return <>
            <rect data-ink="object" x={left} y={top} width={wall} height={TALL * m} />
            {round > 0 && <rect data-ink="tint" style={tint("--color-tint-1")} x={left} y={top} width={wall} height={TALL * m} />}
            {Array.from({ length: people }, (_, i) => <rect key={i} data-ink="tint" style={tint(round === coats - 1 ? "--color-accent" : "--color-tint-1")} x={left + i * part} y={top} width={part * done} height={TALL * m} />)}
            <rect data-ink="line" x={left} y={top} width={wall} height={TALL * m} />
            <path data-ink="line" d={`M0 ${floor}H${w}`} />
            {Array.from({ length: people }, (_, i) => {
              const at = left + i * part + (drying || over ? part * 0.6 : Math.min(part * done, part - tall * 0.5)), b = tall * 0.17;
              return <g key={i}>
                {!drying && !over && <path data-ink="fine" d={`M${at + tall * 0.1} ${floor - tall * 0.5}L${at} ${floor - tall * (1.05 + 0.25 * Math.sin(now / 2))}`} />}
                {drying && <rect data-ink="solid" x={at + tall * 0.08} y={floor - tall * 0.28} width={tall * 0.2} height={tall * 0.28} />}
                <Person x={at + tall * 0.18} y={floor} height={tall} pose={drying ? "sit" : over ? "wave" : "stand"} yours={i === 0} flip={!drying} />
                <path data-ink="object" d={`M${at + tall * 0.42} ${floor - b * 1.2}h${b * 1.3}l${-b * 0.15} ${b * 1.2}h${-b}Z`} />
              </g>;
            })}
            <text x={left} y={floor + 20}>{long} m long</text>
            <text data-quiet="" x={left + wall} y={top - 10} textAnchor="end">{over ? "Done" : drying ? `Coat ${round + 1} is drying` : `Coat ${round + 1} of ${coats}`}</text>
          </>;
        }}
        </Drawing>
      }
      bar={<Playback label="Paint" track="Time of day" playing={playing} onPlayingChange={setPlaying} at={START + now} onAtChange={(v) => setAt(v - START)} min={START} max={START + total} format={{ kind: "clock" }} onRestart={restart} />}
      rail={
        <BenchGroup label="Your wall">
          <Slider label="Length" min={3} max={LONGEST} step={0.5} value={long} onValueChange={setLong} format={{ kind: "number", digits: 1, suffix: " m" }} />
          <Slider label="Coats" min={1} max={3} value={coats} onValueChange={setCoats} scale={[1, 2, 3]} />
          <Slider label="People painting" min={1} max={3} value={people} onValueChange={setPeople} scale={[1, 2, 3]} />
        </BenchGroup>
      }
    />
  );
}
