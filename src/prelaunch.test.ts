import { describe, expect, it } from "vitest";
import { emptyWorkspace, parseBackup } from "./data";
import {
  defaultMetronome,
  metronomeBeat,
  metronomePeak,
  metronomeTones,
  normalizeMetronome,
} from "./metronome";
import {
  defaultWisdom,
  optInWisdom,
  quoteForDay,
  wisdomQuotes,
} from "./wisdom";

describe("daily wisdom", () => {
  it("rotates by civil day and keeps religious material off by default", () => {
    expect(
      defaultWisdom.categories.some((category) => optInWisdom.has(category)),
    ).toBe(false);
    const first = quoteForDay(new Date(2026, 2, 8, 2), ["gita"]);
    expect(quoteForDay(new Date(2026, 2, 8, 23), ["gita"])).toEqual(first);
    expect(quoteForDay(new Date(2026, 2, 9), ["gita"])).not.toEqual(first);
    expect(quoteForDay(new Date(), [])).toBeUndefined();
    expect(
      wisdomQuotes
        .filter((quote) => optInWisdom.has(quote.category))
        .every(
          (quote) =>
            quote.url && quote.source.startsWith("Original paraphrase"),
        ),
    ).toBe(true);
  });

  it("keeps earlier backups readable and validates optional fields", () => {
    const chapter = {
      id: "work",
      title: "New work",
      start: "2024-01-01",
      end: "2025-01-01",
      color: "jade",
    };
    const workspace = {
      ...emptyWorkspace,
      profile: {
        ...emptyWorkspace.profile,
        wisdom: defaultWisdom,
        lifeChapters: [chapter],
      },
    };
    expect(parseBackup({ version: 1, workspace: emptyWorkspace })).toEqual(
      emptyWorkspace,
    );
    expect(parseBackup({ version: 1, workspace })).toEqual(workspace);
    expect(() =>
      parseBackup({
        version: 1,
        workspace: {
          ...workspace,
          profile: {
            ...workspace.profile,
            lifeChapters: [{ ...chapter, color: "__proto__" }],
          },
        },
      }),
    ).toThrow();
    expect(() =>
      parseBackup({
        version: 1,
        workspace: {
          ...workspace,
          profile: {
            ...workspace.profile,
            wisdom: { ...defaultWisdom, categories: ["unknown"] },
          },
        },
      }),
    ).toThrow();
  });
});

describe("metronome", () => {
  it("starts disabled and rejects out-of-range timing", () => {
    expect(normalizeMetronome(undefined)).toEqual(defaultMetronome);
    expect(
      normalizeMetronome({
        enabled: true,
        bpm: 0,
        volume: 120,
        tone: "invalid",
      }),
    ).toEqual({ enabled: true, bpm: 60, volume: 100, tone: "wood" });
  });

  it("separates ticks by the requested audio sample interval with headroom", () => {
    for (const bpm of [30, 60, 137, 180]) {
      for (const [tone] of metronomeTones) {
        const beat = metronomeBeat(48_000, bpm, tone);
        expect(Math.abs(beat.length - (48_000 * 60) / bpm)).toBeLessThanOrEqual(
          0.5,
        );
        expect(beat.some((sample) => Math.abs(sample) > 0.02)).toBe(true);
        expect(
          beat.every(
            (sample) =>
              Number.isFinite(sample) &&
              Math.abs(sample) <= metronomePeak + 1e-6,
          ),
        ).toBe(true);
        expect(beat[0]).toBe(0);
        expect(beat[beat.length - 1]).toBe(0);
      }
    }
  });
});
