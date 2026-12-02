export const metronomeTones = [
  ["soft", "Soft tick"],
  ["wood", "Wooden click"],
  ["clock", "Mechanical clock"],
  ["digital", "Digital pulse"],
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
  volume: 40,
  tone: "soft",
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
        : 40,
    tone: metronomeTones.find(([key]) => key === value.tone)?.[0] ?? "soft",
  };
}

export function metronomeBeat(
  sampleRate: number,
  bpm: number,
  tone: MetronomeTone,
) {
  const samples = new Float32Array(Math.round((60 / bpm) * sampleRate));
  const [pitch, overtone, duration] = {
    soft: [620, 910, 0.047],
    wood: [480, 1150, 0.043],
    clock: [1080, 1510, 0.032],
    digital: [760, 1520, 0.061],
  }[tone];
  const audible = Math.round(duration * sampleRate);
  for (let index = 0; index < audible; index++) {
    const time = index / sampleRate;
    const envelope =
      Math.sin((Math.PI * index) / audible) ** 2 * Math.exp(-time * 38);
    samples[index] =
      envelope *
      (0.17 * Math.sin(2 * Math.PI * pitch * time) +
        0.04 * Math.sin(2 * Math.PI * overtone * time));
  }
  return samples;
}
