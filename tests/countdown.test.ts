import { emptyWorkspace, parseBackup } from "../src/data";
import { describe, expect, it } from "vitest";
import { countdownTarget, timeLeft, toLocalInput } from "../src/countdown-time";

describe("countdown targets", () => {
  it("round trips local wall time through an absolute timestamp", () => {
    const original = "2032-02-29T12:34:00.000Z";
    expect(countdownTarget(toLocalInput(original))).toBe(original);
  });

  it("preserves the original instant when only event details change", () => {
    const original = "2032-02-29T12:34:45.000Z";
    expect(countdownTarget(toLocalInput(original), original)).toBe(original);
  });

  it("rejects calendar dates that silently roll into the next month", () => {
    expect(countdownTarget("2031-02-29T12:00")).toBeNull();
    expect(countdownTarget("2032-02-29")).toBeNull();
  });
});

describe("countdown display", () => {
  it("keeps the last partial second visible and clamps expired targets to zero", () => {
    const target = "2032-02-29T12:00:00.000Z";
    expect(
      timeLeft(target, Date.parse(target) - 1).map(({ value }) => value),
    ).toEqual([0, 0, 0, 1]);
    expect(
      timeLeft(target, Date.parse(target) + 1).map(({ value }) => value),
    ).toEqual([0, 0, 0, 0]);
  });

  it("keeps full days and wraps the smaller units", () => {
    const target = "2032-02-29T12:00:00.000Z";
    const remaining = (2 * 86400 + 12 * 3600 + 9 * 60 + 45) * 1000;
    expect(
      timeLeft(target, Date.parse(target) - remaining).map(
        ({ value }) => value,
      ),
    ).toEqual([2, 12, 9, 45]);
  });
});

it("restores old countdowns and whitelists the optional occasion", () => {
  const event = {
    id: "countdown",
    date: "2032-02-29T12:00:00.000Z",
    title: "Travel",
    theme: "ocean",
  };
  const backup = (events: unknown[]) => ({
    version: 1,
    workspace: { ...emptyWorkspace, events },
  });
  expect(parseBackup(backup([event])).events).toEqual([event]);
  const vacation = { ...event, occasion: "Vacation" };
  expect(parseBackup(backup([vacation])).events).toEqual([vacation]);
  expect(() =>
    parseBackup(backup([{ ...event, occasion: "invalid" }])),
  ).toThrow(/invalid workspace/);
});
