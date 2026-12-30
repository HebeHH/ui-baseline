// The worked example for ui/bench and ui/drawing: how long a wall takes to paint. Rough sums, one drawing, no chart.
import { useMemo, useState } from "react";
import { Answer, Bench, BenchGroup, Playback, usePlayback } from "ui-baseline/ui/bench";
import { Cut, Drawing, Person } from "ui-baseline/ui/drawing";
import { Button } from "ui-baseline/ui/button";
import { Slider } from "ui-baseline/ui/slider";
import { clock, duration } from "ui-baseline/lib/format";

const START = 9 * 60, TALL = 2.4, PACE = 5, DRY = 120; // minutes past midnight, metres, minutes a square metre, minutes between coats
const M = 74, GROUND = 330, LEFT = 40; // units in a metre, where the floor is, where the wall starts

export function PaintWall() {
  const [long, setLong] = useState(8), [coats, setCoats] = useState(2), [people, setPeople] = useState(1);
  const coat = (long * TALL * PACE) / people, total = coat * coats + DRY * (coats - 1);
  const { at, setAt, playing, setPlaying, restart } = usePlayback({ to: total, seconds: 9, start: coat * 0.55 });
  const now = Math.min(at, total), round = Math.min(coats - 1, Math.floor(now / (coat + DRY))), within = now - round * (coat + DRY);
  const done = Math.min(1, within / coat), drying = within > coat && round < coats - 1, over = now >= total;
  const wall = long * M, part = wall / people, last = coats - 1 === round;
  const stripes = useMemo(() => Array.from({ length: people }, (_, i) => LEFT + i * part), [people, part]);
  return (
    <Bench
      answer={<Answer figure={duration(total)} live={!playing} action={people === 1 && <Button onClick={() => setPeople(2)}>Ask a friend to help</Button>}
        detail={coats > 1 ? `${duration(DRY * (coats - 1))} of that is waiting for paint to dry. Start at ${clock(START)} and you finish at ${clock(START + total)}.` : `Start at ${clock(START)} and you finish at ${clock(START + total)}.`}>
        to paint this wall
      </Answer>}
      figure={
        <Drawing width={LEFT * 2 + 12 * M} height={370} label={`A wall ${long} metres long, ${over ? "finished" : drying ? "drying" : `coat ${round + 1}, ${Math.round(done * 100)}% done`}.`}>
          <rect data-ink="object" x={LEFT} y={GROUND - TALL * M} width={wall} height={TALL * M} />
          {round > 0 && <rect data-ink="tint" style={{ "--tint": "var(--color-tint-1)" } as React.CSSProperties} x={LEFT} y={GROUND - TALL * M} width={wall} height={TALL * M} />}
          {stripes.map((x) => <rect key={x} data-ink="tint" style={{ "--tint": last ? "var(--color-accent)" : "var(--color-tint-1)" } as React.CSSProperties} x={x} y={GROUND - TALL * M} width={part * done} height={TALL * M} />)}
          <rect data-ink="line" x={LEFT} y={GROUND - TALL * M} width={wall} height={TALL * M} />
          <path data-ink="line" d={`M0 ${GROUND}H${LEFT * 2 + 12 * M}`} />
          {stripes.map((x, i) => {
            const px = drying || over ? x + part - 60 : x + part * done;
            return <g key={x}>
              {!drying && !over && <path data-ink="fine" d={`M${px + 22} ${GROUND - 78}L${px + 2} ${GROUND - 150 - ((now * 3) % 26)}`} />}
              <Person x={px + 30} y={GROUND} height={124} pose={drying ? "sit" : over ? "wave" : "stand"} yours={i === 0} flip={!drying} />
              {drying && <rect data-ink="solid" x={px + 20} y={GROUND - 36} width={26} height={36} />}
              <path data-ink="object" d={`M${px + 62} ${GROUND - 30}H${px + 92}L${px + 88} ${GROUND}H${px + 66}Z`} />
              <Cut x={px + 74} y={GROUND - 27} width={14} height={24} count={3} />
            </g>;
          })}
          <text x={LEFT} y={GROUND + 24}>{long} m long, {TALL} m high</text>
          <text data-quiet="" x={LEFT + wall} y={GROUND - TALL * M - 12} textAnchor="end">{over ? "Done" : drying ? `Coat ${round + 1} is drying` : `Coat ${round + 1} of ${coats}`}</text>
        </Drawing>
      }
      bar={<Playback label="Paint" track="Time of day" playing={playing} onPlayingChange={setPlaying} at={START + now} onAtChange={(v) => setAt(v - START)} min={START} max={START + total} format={{ kind: "clock" }} onRestart={restart} />}
      rail={
        <BenchGroup label="Your wall">
          <Slider label="Length" min={3} max={12} step={0.5} value={long} onValueChange={setLong} format={{ kind: "number", digits: 1, suffix: " m" }} />
          <Slider label="Coats" min={1} max={3} value={coats} onValueChange={setCoats} scale={[1, 2, 3]} />
          <Slider label="People painting" min={1} max={3} value={people} onValueChange={setPeople} scale={[1, 2, 3]} />
        </BenchGroup>
      }
    />
  );
}
