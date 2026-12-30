import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, expect, it, vi } from "vitest";
import { clock, duration, formatter } from "../src/lib/format.js";
import { Playback, usePlayback } from "../src/ui/bench.js";

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

it("writes times of day one way", () => {
  expect([0, 300, 532, 720, 1080, 1441, -60].map(clock)).toEqual(["midnight", "5am", "8:52am", "noon", "6pm", "12:01am", "11pm"]);
  expect(formatter({ kind: "clock" })(75)).toBe("1:15am");
});
it("writes lengths of time one way", () => {
  expect([duration(45, "s"), duration(75, "s"), duration(14), duration(70), duration(3.4), duration(0), duration(0, "s"), duration(51, "h"), duration(-5), duration(59.6, "s"), duration(599.8, "s"), duration(1439.9)])
    .toEqual(["45 s", "1 min 15 s", "14 min", "1 h 10 min", "3 min 24 s", "0 min", "0 s", "2 days 3 h", "−5 min", "1 min", "10 min", "1 day"]);
});

function Run({ reduced }: { reduced?: boolean }) {
  vi.stubGlobal("matchMedia", () => ({ matches: !!reduced, addEventListener() {}, removeEventListener() {} }));
  const { at, setAt, playing, setPlaying } = usePlayback({ to: 60, seconds: 1 });
  const [n] = useState(0);
  return <Playback key={n} label="Pour" track="Minute" playing={playing} onPlayingChange={setPlaying} at={at} onAtChange={setAt} max={60} format={{ kind: "duration" }} />;
}
it("plays to the end, says Pause while it runs and offers to go again", async () => {
  render(<Run />);
  fireEvent.click(screen.getByRole("button", { name: "Pour" }));
  expect(screen.getByRole("button", { name: "Pause" })).toBeTruthy();
  expect(await screen.findByRole("button", { name: "Pour again" }, { timeout: 8000 })).toBeTruthy();
  expect(screen.getAllByText("1 h").length).toBeGreaterThan(0);
  fireEvent.click(screen.getByRole("button", { name: "Pour again" }));
  expect(screen.getByRole("button", { name: "Pause" })).toBeTruthy();
}, 12000);
it("goes straight to the end with reduced motion", () => {
  render(<Run reduced />);
  fireEvent.click(screen.getByRole("button", { name: "Pour" }));
  expect(screen.getByRole("button", { name: "Pour again" })).toBeTruthy();
});
