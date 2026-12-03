import { expect, test } from "vitest";
import { goalDuration, goalPercent, goalTargetHours } from "./goal-time";

test("normalizes targets and preserves seconds in remaining time", () => {
  expect(goalTargetHours("1", "minutes")).toBe(1 / 60);
  expect(goalTargetHours("0.1", "hours")).toBe(0.1);
  expect(goalTargetHours("0.05", "hours")).toBe(0.05);
  expect(goalTargetHours("0.05", "minutes")).toBeNull();
  expect(goalTargetHours("0.12345", "hours")).toBeNull();
  expect(goalTargetHours("-5", "hours")).toBeNull();
  expect(goalDuration(1.5 * 3_600_000)).toBe("1 hr 30 min");
  expect(goalDuration(100 * 3_600_000 - 4000, true)).toBe(
    "99 hr 59 min 56 sec",
  );
  expect(goalDuration(23_900)).toBe("23 sec");
  expect(goalPercent(0.999)).toBe(99);
  expect(goalPercent(1.2)).toBe(100);
});
