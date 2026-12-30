import "ui-baseline/css/bench.css";
import { type ReactNode } from "react";
import { type FormatSpec } from "../lib/format.js";
import type { IconName } from "./icon.js";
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
export declare function Bench({ answer, figure, pair, bar, rail, className }: BenchProps): import("react").JSX.Element;
/** A named part of the rail: "Your tea", "Words so far". Controls go straight in and are spaced for you. */
export declare function BenchGroup({ label, note, children }: {
    label: string;
    note?: ReactNode;
    children?: ReactNode;
}): import("react").JSX.Element;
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
export declare function Answer({ figure, children, detail, action, live }: AnswerProps): import("react").JSX.Element;
/** The bar under a figure that doesn't run in time: the main button first, then what goes with it. */
export declare const BenchBar: ({ children, className }: {
    children?: ReactNode;
    className?: string;
}) => import("react").JSX.Element;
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
export declare function Playback({ playing, onPlayingChange, label, icon, at, onAtChange, min, max, step, track, format, scale, speeds, speed, onSpeedChange, steps, onRestart, children }: PlaybackProps): import("react").JSX.Element;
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
export declare function usePlayback({ from, to, seconds, rate, start }: PlaybackOptions): {
    at: number;
    setAt: (next: number) => void;
    playing: boolean;
    setPlaying: import("react").Dispatch<import("react").SetStateAction<boolean>>;
    restart: () => void;
};
