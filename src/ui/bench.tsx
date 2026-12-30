import "ui-baseline/css/bench.css";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { cx } from "../lib/cx.js";
import { formatter, type FormatSpec } from "../lib/format.js";
import { Button, IconButton } from "./button.js";
import type { IconName } from "./icon.js";
import { Slider } from "./slider.js";
import { ToggleGroup } from "./toggle.js";

export interface BenchProps {
  /** An <Answer>: what the reader's choices come to, in a sentence. */
  answer: ReactNode;
  /** A <Drawing>, or a drawing and its chart. */
  figure: ReactNode;
  /** The figure is two things that belong side by side: a drawing and its chart. */
  pair?: boolean;
  /** Under the figure: a <Playback>, or a <BenchBar> with the main button first. */
  bar?: ReactNode;
  /** Beside the figure: one or more <BenchGroup>. Settings first, then the reader's record. Leave it out when there is only one setting: that goes in the bar. */
  rail?: ReactNode;
  className?: string;
}
/**
 * One interactive thing on a page of its own: answer on top, figure, the bar that drives it, settings on the right.
 * It folds itself for tablets, phones and phones held sideways. DESIGN.md has the reasons.
 */
export function Bench({ answer, figure, pair, bar, rail, className }: BenchProps) {
  return (
    <div className={cx("ub-bench", className)}>
      <div className="ub-bench-answer">{answer}</div>
      <div className="ub-bench-figure" data-pair={pair ? "" : undefined}>{figure}</div>
      {bar && <div className="ub-bench-bar">{bar}</div>}
      {rail && <div className="ub-bench-rail">{rail}</div>}
    </div>
  );
}

/** A named part of the rail: "Your tea", "Words so far". Controls go straight in and are spaced for you. */
export function BenchGroup({ label, note, children }: { label: string; note?: ReactNode; children?: ReactNode }) {
  return <section className="ub-bench-group"><h2>{label}{note && <small>{note}</small>}</h2><div className="ub-bench-fields">{children}</div></section>;
}

export interface AnswerProps {
  /** The one figure, set in the accent: "14 min", "5am", "2 in 3". */
  figure: ReactNode;
  /** The rest of the sentence that starts with the figure: "until this tea is drinkable". */
  children: ReactNode;
  /** One quiet line: what follows from it. */
  detail?: ReactNode;
  /** One button that changes a setting to get a better answer: "Stay for 1 h 10 min instead". */
  action?: ReactNode;
  /** Read changes aloud. Turn it off while something is playing. Default true. */
  live?: boolean;
}
/** What it comes to, said as a sentence that starts with the key figure. The same place and form before, during and after. */
export function Answer({ figure, children, detail, action, live = true }: AnswerProps) {
  return (
    <div className="ub-answer">
      <div className="ub-answer-words" role="status" aria-live={live ? "polite" : "off"}>
        <p className="ub-answer-line"><b className="ub-answer-figure">{figure}</b> {children}</p>
        {detail && <p className="ub-answer-detail">{detail}</p>}
      </div>
      {action}
    </div>
  );
}

/** The bar under a figure that doesn't run in time: the main button first, then what goes with it. */
export const BenchBar = ({ children, className }: { children?: ReactNode; className?: string }) => <div className={cx("ub-playback", className)}>{children}</div>;

export interface PlaybackProps {
  playing: boolean;
  onPlayingChange: (playing: boolean) => void;
  /** What pressing it does here: "Pour", "Walk it", "Ring". While it runs the button says Pause. */
  label?: string;
  icon?: IconName;
  /** Where it is, from min to max. */
  at: number;
  onAtChange: (at: number) => void;
  min?: number;
  max: number;
  step?: number;
  /** What the track measures, for screen readers: "Time of day", "Minute". */
  track: string;
  /** How the value reads: { kind: "clock" }, { kind: "duration" }. */
  format?: FormatSpec;
  /** Marks under the track. */
  scale?: boolean | number[];
  /** Speeds, slowest first. Use ["½×", "1×", "4×"], or leave them out. */
  speeds?: string[];
  speed?: string;
  onSpeedChange?: (speed: string) => void;
  /** Adds buttons for one step back and forward. */
  steps?: boolean;
  /** Adds a button that goes back to the start. */
  onRestart?: () => void;
  /** Anything else that belongs in the bar, at its end. */
  children?: ReactNode;
}
/** Play, the value now, the track, then speed: the one way to run something through time. Pair it with usePlayback. */
export function Playback({ playing, onPlayingChange, label = "Play", icon = "play", at, onAtChange, min = 0, max, step = 1, track, format, scale, speeds, speed, onSpeedChange, steps, onRestart, children }: PlaybackProps) {
  const write = formatter(format), done = at >= max && !playing;
  const wide = Math.max(write(min).length, write(max).length, write((min + max) / 2 + step).length);
  const move = (by: number) => onAtChange(Math.min(max, Math.max(min, at + by)));
  return (
    <div className="ub-playback" role="group" aria-label={track}>
      <Button className="ub-playback-go" variant="primary" icon={playing ? "pause" : icon} onClick={() => { if (done) onAtChange(min); onPlayingChange(!playing); }}>{playing ? "Pause" : done ? `${label} again` : label}</Button>
      {steps && <span className="ub-playback-steps ub-playback-end"><IconButton icon="chevron-left" label="One step back" variant="default" disabled={at <= min} onClick={() => move(-step)} /><IconButton icon="chevron-right" label="One step on" variant="default" disabled={at >= max} onClick={() => move(step)} /></span>}
      <output className="ub-playback-now" style={{ "--now-width": `${wide}ch` } as CSSProperties}>{write(at)}</output>
      <div className="ub-playback-track"><Slider label={track} labelHidden output={false} min={min} max={max} step={step} value={Math.min(max, Math.max(min, at))} onValueChange={(v) => { onPlayingChange(false); onAtChange(v); }} format={format} scale={scale} /></div>
      {(speeds || onRestart || children) && <span className="ub-playback-end">
      {speeds && <ToggleGroup label="Speed" labelHidden size="sm" options={speeds} value={speed ?? speeds[0]!} onValueChange={onSpeedChange} />}
      {onRestart && <IconButton icon="undo" label="Back to the start" onClick={onRestart} />}
      {children}
      </span>}
    </div>
  );
}

export interface PlaybackOptions {
  from?: number;
  to: number;
  /** How long the whole run takes at normal speed. Six to twelve seconds for most things. */
  seconds: number;
  /** 2 is twice as fast. */
  rate?: number;
  /** Where it stands before anyone plays it. Default `from`. */
  start?: number;
}
/** Runs a value from `from` to `to`. With reduced motion, play goes straight to the end. It stops when the tab is hidden. */
export function usePlayback({ from = 0, to, seconds, rate = 1, start = from }: PlaybackOptions) {
  const [at, show] = useState(start), [playing, setPlaying] = useState(false);
  const now = useRef(start);
  const setAt = useCallback((next: number) => { now.current = next; show(next); }, []);
  useEffect(() => {
    if (!playing) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { setAt(to); setPlaying(false); return; }
    let frame = 0, last = performance.now();
    const tick = (t: number) => {
      const next = Math.min(to, now.current + ((to - from) / (seconds * 1000)) * rate * Math.min(100, t - last));
      last = t; setAt(next);
      if (next >= to) setPlaying(false); else frame = requestAnimationFrame(tick);
    };
    const hide = () => { if (document.hidden) setPlaying(false); };
    frame = requestAnimationFrame(tick);
    document.addEventListener("visibilitychange", hide);
    return () => { cancelAnimationFrame(frame); document.removeEventListener("visibilitychange", hide); };
  }, [playing, from, to, seconds, rate, setAt]);
  const restart = useCallback(() => { setPlaying(false); setAt(from); }, [from, setAt]);
  return { at, setAt, playing, setPlaying, restart };
}
