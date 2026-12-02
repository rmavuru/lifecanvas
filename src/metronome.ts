export const metronomeTones = [
  ["soft", "Soft Pulse"],
  ["wood", "Wooden Pendulum"],
  ["clock", "Antique Clock"],
  ["mechanical", "Mechanical Metronome"],
  ["digital", "Digital Metronome"],
] as const;

export type MetronomeTone = (typeof metronomeTones)[number][0];
export type MetronomeSettings = {
  enabled: boolean;
  bpm: number;
  volume: number;
  tone: MetronomeTone;
};

export const defaultMetronome: MetronomeSettings = {
  enabled: false,
  bpm: 60,
  volume: 26,
  tone: "wood",
};

export function normalizeMetronome(input: unknown): MetronomeSettings {
  if (!input || typeof input !== "object") return defaultMetronome;
  const value = input as Partial<MetronomeSettings>;
  return {
    enabled: value.enabled === true,
    bpm:
      typeof value.bpm === "number" &&
      Number.isInteger(value.bpm) &&
      value.bpm >= 30 &&
      value.bpm <= 180
        ? value.bpm
        : 60,
    volume:
      typeof value.volume === "number" && Number.isFinite(value.volume)
        ? Math.min(100, Math.max(0, value.volume))
        : defaultMetronome.volume,
    tone:
      metronomeTones.find(([key]) => key === value.tone)?.[0] ??
      defaultMetronome.tone,
  };
}

export function metronomeBeat(
  sampleRate: number,
  bpm: number,
  tone: MetronomeTone,
  alternate = false,
) {
  const samples = new Float32Array(Math.round((60 / bpm) * sampleRate));
  const [pitch, overtone, duration] = {
    soft: [620, 910, 0.047],
    wood: alternate ? [390, 920, 0.073] : [510, 1190, 0.062],
    clock: alternate ? [630, 1430, 0.056] : [840, 1610, 0.048],
    mechanical: [590, 1880, 0.068],
    digital: [760, 1520, 0.061],
  }[tone];
  const audible = Math.round(duration * sampleRate);
  for (let index = 0; index < audible; index++) {
    const time = index / sampleRate;
    const envelope =
      Math.sin((Math.PI * index) / audible) ** 2 * Math.exp(-time * 38);
    const resonance =
      tone === "wood" || tone === "clock" || tone === "mechanical"
        ? 0.035 *
          Math.sin(2 * Math.PI * overtone * 2.39 * time) *
          Math.exp(-time * 110)
        : 0;
    samples[index] =
      envelope *
      (0.17 * Math.sin(2 * Math.PI * pitch * time) +
        0.04 * Math.sin(2 * Math.PI * overtone * time) +
        resonance);
  }
  return samples;
}
