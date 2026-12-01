import { describe, expect, it } from "vitest";
import {
  complete,
  completedAt,
  elapsed,
  formatTimer,
  isDue,
  newTimer,
  pause,
  start,
} from "./timer";

const draft = {
  category: "Reading",
  goalId: "test-goal",
  intention: "Read a chapter",
};

describe("shared timer engine", () => {
  it("restores a countdown from persisted timestamps after browser throttling", () => {
    const timer = start(newTimer("timer", "work", 25), 10_000, draft);
    const restored = JSON.parse(JSON.stringify(timer)) as typeof timer;
    expect(elapsed(restored, 610_000)).toBe(600_000);
    expect(isDue(restored, 2_000_000)).toBe(true);
    expect(completedAt(restored, 2_000_000)).toBe(1_510_000);
    expect(complete(restored, 2_000_000)).toMatchObject({
      elapsedMs: 1_500_000,
      status: "complete",
      startedAt: null,
    });
  });

  it("excludes paused time and keeps the original session draft", () => {
    const timer = start(newTimer("pomodoro", "work", 1), 10_000, draft);
    const paused = pause(timer, 40_000);
    expect(elapsed(paused, 999_999)).toBe(30_000);
    expect(isDue(paused, 999_999)).toBe(false);
    const resumed = start(paused, 900_000, { category: "Creative work" });
    expect(resumed.draft).toEqual(draft);
    expect(isDue(resumed, 930_000)).toBe(true);
    expect(completedAt(resumed, 940_000)).toBe(930_000);
  });

  it("tracks stopwatch elapsed time without a countdown limit", () => {
    const timer = start(newTimer("stopwatch", "work", 25), 8_000, draft);
    expect(elapsed(timer, 3_672_000)).toBe(3_664_000);
    expect(isDue(timer, 3_672_000)).toBe(false);
    expect(formatTimer(elapsed(timer, 3_672_000), false)).toBe("01:01:04");
  });

  it("keeps sub-second countdowns visible and clamps negative elapsed time", () => {
    expect(formatTimer(1, true)).toBe("00:01");
    const timer = start(newTimer("timer", "work", 7), 17_000, draft);
    expect(elapsed(timer, 5_000)).toBe(0);
  });
});
