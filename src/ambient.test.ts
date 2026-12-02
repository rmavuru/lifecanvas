import { describe, expect, it } from "vitest";
import {
  ambientPeak,
  mixerHeadroom,
  sounds,
  synthesizeAmbient,
} from "./ambient";

function seededRandom() {
  let state = 184673;
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
}

describe("procedural ambience", () => {
  it.each(sounds)(
    "keeps %s within the mixer's headroom with consistent level and no padded loop silence",
    (key) => {
      const samples = synthesizeAmbient(key, 24_000, seededRandom());
      let peak = 0;
      let energy = 0;
      let seamEnergy = 0;
      for (let index = 0; index < samples.length; index++) {
        const sample = samples[index];
        peak = Math.max(peak, Math.abs(sample));
        energy += sample ** 2;
        if (index < 1200 || index >= samples.length - 1200)
          seamEnergy += sample ** 2;
      }
      expect(peak).toBeLessThanOrEqual(ambientPeak + 1e-6);
      expect(Math.sqrt(energy / samples.length)).toBeGreaterThan(0.045);
      expect(Math.sqrt(energy / samples.length)).toBeLessThan(0.12);
      expect(Math.sqrt(seamEnergy / 2400)).toBeGreaterThan(0.015);
      const wrapDelta = Math.abs(samples[0] - samples[samples.length - 1]);
      expect(wrapDelta).toBeLessThan(0.39);
      expect(ambientPeak * mixerHeadroom * sounds.length).toBeLessThan(1);
    },
  );
});
