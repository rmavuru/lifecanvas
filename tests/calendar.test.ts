import { describe, expect, it } from "vitest";
import {
  addDays,
  anniversary,
  calendarDaysBetween,
  civilDate,
  elapsedFraction,
  localDate,
  startOfWeek,
} from "../src/calendar";

describe("civil calendar calculations", () => {
  it("rejects impossible dates and validates leap days", () => {
    expect(civilDate("2025-02-29")).toBeNull();
    expect(civilDate("2024-02-30")).toBeNull();
    expect(civilDate("2024-02-29T12:00:00")).toBeNull();
    const leap = civilDate("2024-02-29");
    expect(leap && localDate(leap)).toBe("2024-02-29");
  });

  it("counts leap days and crosses daylight-saving boundaries by calendar date", () => {
    expect(
      calendarDaysBetween(new Date(2024, 0, 1), new Date(2025, 0, 1)),
    ).toBe(366);
    expect(
      calendarDaysBetween(new Date(2025, 0, 1), new Date(2026, 0, 1)),
    ).toBe(365);
    expect(
      calendarDaysBetween(new Date(2026, 2, 7), new Date(2026, 2, 9)),
    ).toBe(2);
    expect(
      calendarDaysBetween(new Date(2026, 9, 31), new Date(2026, 10, 2)),
    ).toBe(2);
  });

  it("clamps anniversaries to the last day of the month", () => {
    const birthday = new Date(2000, 1, 29);
    expect(localDate(anniversary(birthday, 25))).toBe("2025-02-28");
    expect(localDate(anniversary(birthday, 24))).toBe("2024-02-29");
  });

  it("uses Monday as the start of the week across months", () => {
    const date = new Date(2026, 10, 1, 19, 23);
    expect(localDate(startOfWeek(date))).toBe("2026-10-26");
    expect(localDate(addDays(date, 1))).toBe("2026-11-02");
  });

  it("measures day progress against the local day boundaries", () => {
    const start = new Date(2026, 2, 8);
    const end = addDays(start, 1);
    const middle = new Date((start.getTime() + end.getTime()) / 2);
    expect(elapsedFraction(middle, start, end)).toBe(0.5);
    expect(elapsedFraction(addDays(start, -1), start, end)).toBe(0);
    expect(elapsedFraction(addDays(start, 2), start, end)).toBe(1);
  });
});
