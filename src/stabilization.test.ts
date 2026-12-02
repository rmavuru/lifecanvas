import { describe, expect, it } from "vitest";
import { wrapCardText } from "./share";
import {
  ambientPeak,
  mixerHeadroom,
  sounds,
  synthesizeAmbient,
} from "./ambient";
import { metronomeBeat, metronomePeak, metronomeTones } from "./metronome";

describe("adaptive export wrapping", () => {
  it.each([
    "Short title",
    "Let something ordinary be enough to make today memorable.",
    "A long international title with combinations ééé and illustrated emoji 👩🏽‍💻👩🏽‍💻",
    "非常に長いタイトルであっても切り捨てずに表示します",
  ])("keeps all text in %s", (text) => {
    const segmenter = new Intl.Segmenter(undefined, {
      granularity: "grapheme",
    });
    const measure = (input: string) => [...segmenter.segment(input)].length;
    const lines = wrapCardText(text, 10, measure);
    expect(lines.every((line) => measure(line) <= 10)).toBe(true);
    expect(lines.join("").replace(/\s/g, "")).toBe(text.replace(/\s/g, ""));
    expect(lines.join("")).not.toContain("…");
  });
});

describe("mix calibration", () => {
  it("keeps all ambient layers and the louder tick within the peak budget", () => {
    expect(
      (ambientPeak * sounds.length + metronomePeak) * mixerHeadroom,
    ).toBeLessThan(1);
    for (const [tone] of metronomeTones) {
      for (const alternate of [false, true]) {
        const beat = metronomeBeat(24_000, 60, tone, alternate);
        expect(beat.some((sample) => Math.abs(sample) > 0.18)).toBe(true);
        expect(beat[0]).toBe(0);
        expect(beat.at(-1)).toBe(0);
      }
    }
    for (const [sound] of sounds) {
      const samples = synthesizeAmbient(sound);
      const rms = Math.sqrt(
        samples.reduce((sum, sample) => sum + sample ** 2, 0) / samples.length,
      );
      expect(rms).toBeGreaterThan(0.07);
      expect(rms).toBeLessThan(0.11);
    }
  });
});
