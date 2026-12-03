import { metronomeBeat, type MetronomeSettings } from "./metronome";
export const sounds = [
  ["rain", "Rain"],
  ["ocean", "Ocean waves"],
  ["fireplace", "Fireplace"],
  ["forest", "Forest"],
  ["brown", "Brown noise"],
  ["cafe", "Café"],
] as const;

export type Sound = (typeof sounds)[number][0];
export type Levels = Record<Sound, number>;
export const silent: Levels = {
  rain: 0,
  ocean: 0,
  fireplace: 0,
  forest: 0,
  brown: 0,
  cafe: 0,
};

const tau = 2 * Math.PI;
const loopSeconds: Record<Sound, number> = {
  rain: 19,
  ocean: 23,
  fireplace: 17,
  forest: 21,
  brown: 13,
  cafe: 20,
};
const trackRms: Record<Sound, number> = {
  rain: 0.091,
  ocean: 0.106,
  fireplace: 0.079,
  forest: 0.085,
  brown: 0.106,
  cafe: 0.093,
};
export const ambientPeak = 0.44;
export const mixerHeadroom = 0.34;

export function synthesizeAmbient(
  sound: Sound,
  rate = 24_000,
  random = Math.random,
) {
  const length = rate * loopSeconds[sound];
  const seam = Math.round(rate * 0.4);
  const raw = new Float32Array(length + seam);
  let low = 0;
  let middle = 0;
  let high = 0;
  let gust = 0;
  let crackle = 0;
  let chirp = 0;
  let cluster = 0;
  let pitch = 0;
  let phase = 0;
  const lowSpeed = 1 - Math.exp((-tau * 62) / rate);
  const middleSpeed = 1 - Math.exp((-tau * 520) / rate);
  const highSpeed = 1 - Math.exp((-tau * 3300) / rate);
  const gustSpeed = 1 - Math.exp((-tau * 0.7) / rate);
  const rainDecay = Math.exp(-1 / (0.0026 * rate));
  const sparkDecay = Math.exp(-1 / (0.0045 * rate));
  const birdDecay = Math.exp(-1 / (0.068 * rate));
  const cupDecay = Math.exp(-1 / (0.033 * rate));

  for (let i = 0; i < raw.length; i++) {
    const noise = random() * 2 - 1;
    const time = i / rate;
    low += (noise - low) * lowSpeed;
    middle += (noise - middle) * middleSpeed;
    high += (noise - high) * highSpeed;
    gust += (Math.abs(low) - gust) * gustSpeed;
    let sample: number;
    switch (sound) {
      case "rain":
        crackle = random() < 91 / rate ? random() * 0.25 : crackle * rainDecay;
        sample =
          (high - middle) * (0.5 + gust * 2.5) +
          middle * 0.46 +
          (noise - high) * crackle;
        break;
      case "ocean": {
        const surge =
          0.52 +
          0.32 * Math.sin(time * 1.02 + Math.sin(time * 0.31)) +
          0.12 * Math.sin(time * 1.76 + 0.9);
        sample =
          low * (0.42 + surge * 0.96) +
          (middle - low) * surge * surge * 1.1 +
          (high - middle) * Math.max(0, surge - 0.22) * 0.3;
        break;
      }
      case "fireplace":
        crackle =
          random() < 18 / rate
            ? Math.max(crackle, 0.2 + random() ** 2 * 1.4)
            : crackle * sparkDecay;
        sample = low * 0.8 + middle * 0.12 + (noise - low) * crackle;
        break;
      case "forest":
        if (chirp < 0.025 && random() < 1.4 / rate) {
          pitch = 1480 + random() * 1310;
          chirp = 0.65 + random() * 0.35;
          phase = 0;
        }
        chirp *= birdDecay;
        phase += (tau * (pitch + 550 * chirp)) / rate;
        sample =
          low * (0.5 + gust * 5) +
          (middle - low) * 0.24 +
          Math.sin(phase) * chirp * (1 - chirp) * 0.19;
        break;
      case "brown":
        sample = low;
        break;
      case "cafe": {
        // Indistinct synthesized room murmur and occasional ceramic taps.
        cluster += (middle - low - cluster) * lowSpeed;
        if (random() < 0.55 / rate) {
          pitch = 640 + random() * 340;
          crackle = random() * 0.1;
          phase = 0;
        }
        crackle *= cupDecay;
        phase += (tau * pitch) / rate;
        const murmur =
          0.77 +
          Math.sin(time * 5.2) * 0.1 +
          Math.sin(time * 7.8 + 1.7) * 0.08 +
          Math.sin(time * 12.9) * 0.04;
        sample =
          (cluster * 2.1 + low * 0.52) * murmur +
          (Math.sin(phase) + Math.sin(phase * 2.65) * 0.32) * crackle;
        break;
      }
    }
    raw[i] = sample;
  }

  // Use the pre-roll as the final part of the loop so it joins the first sample naturally.
  const result = new Float32Array(length);
  result.set(raw.subarray(seam, length));
  for (let i = 0; i < seam; i++) {
    const mix = 0.5 - 0.5 * Math.cos((Math.PI * i) / (seam - 1));
    result[length - seam + i] = raw[length + i] * (1 - mix) + raw[i] * mix;
  }

  let sum = 0;
  let squares = 0;
  for (const sample of result) {
    sum += sample;
    squares += sample * sample;
  }
  const mean = sum / length;
  const variance = Math.max(0, squares / length - mean * mean);
  const gain = trackRms[sound] / Math.max(0.0001, Math.sqrt(variance));
  for (let i = 0; i < length; i++) {
    const sample = (result[i] - mean) * gain;
    result[i] = ambientPeak * Math.tanh(sample / ambientPeak);
  }
  return result;
}

function makeSound(context: AudioContext, sound: Sound) {
  const rate = 24_000;
  const samples = synthesizeAmbient(sound, rate);
  const buffer = context.createBuffer(1, samples.length, rate);
  buffer.copyToChannel(samples, 0);
  return buffer;
}

export class AmbientMixer {
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private beat: {
    source: AudioBufferSourceNode;
    gain: GainNode;
    key: string;
  } | null = null;
  private tracks = new Map<
    Sound,
    { source: AudioBufferSourceNode; gain: GainNode }
  >();

  async connect(onRunningChange?: (running: boolean) => void) {
    if (!this.context) {
      this.context = new AudioContext();
      this.master = this.context.createGain();
      this.master.gain.value = 0;
      const compressor = this.context.createDynamicsCompressor();
      compressor.threshold.value = -12;
      compressor.ratio.value = 4;
      this.master.connect(compressor);
      compressor.connect(this.context.destination);
    }
    const context = this.context;
    let timeout: number | undefined;
    try {
      await Promise.race([
        context.resume(),
        new Promise<never>((_, reject) => {
          timeout = window.setTimeout(
            () => reject(new Error("Audio did not start.")),
            4000,
          );
        }),
      ]);
      if (this.context !== context || context.state !== "running")
        throw new Error("Audio did not start.");
      context.onstatechange = onRunningChange
        ? () => {
            if (this.context === context)
              onRunningChange(context.state === "running");
          }
        : null;
    } catch (error) {
      if (this.context === context) this.close();
      throw error;
    } finally {
      window.clearTimeout(timeout);
    }
  }

  setLevels(levels: Levels, masterVolume: number) {
    const { context, master } = this;
    if (!context || !master) return;
    master.gain.cancelScheduledValues(context.currentTime);
    master.gain.setTargetAtTime(
      (masterVolume / 100) * mixerHeadroom,
      context.currentTime,
      0.06,
    );
    for (const [key] of sounds) {
      let track = this.tracks.get(key);
      if (track && levels[key] === 0) {
        track.gain.gain.setTargetAtTime(0, context.currentTime, 0.012);
        track.source.stop(context.currentTime + 0.06);
        this.tracks.delete(key);
        continue;
      }
      if (!track && levels[key] > 0) {
        const source = context.createBufferSource();
        source.buffer = makeSound(context, key);
        source.loop = true;
        const gain = context.createGain();
        gain.gain.value = 0;
        source.connect(gain);
        gain.connect(master);
        track = { source, gain };
        this.tracks.set(key, track);
        source.onended = () => gain.disconnect();
        source.start();
      }
      track?.gain.gain.setTargetAtTime(
        levels[key] / 100,
        context.currentTime,
        0.05,
      );
    }
  }

  setMetronome(settings: MetronomeSettings) {
    const { context, master } = this;
    if (!context || !master) return;
    const key =
      settings.enabled && settings.volume > 0
        ? `${settings.bpm}:${settings.tone}`
        : "";
    if (this.beat && this.beat.key !== key) {
      this.beat.gain.gain.setTargetAtTime(0, context.currentTime, 0.012);
      this.beat.source.stop(context.currentTime + 0.05);
      this.beat = null;
    }
    if (!key) return;
    if (!this.beat) {
      const samples = metronomeBeat(
        context.sampleRate,
        settings.bpm,
        settings.tone,
      );
      const source = context.createBufferSource();
      const gain = context.createGain();
      source.buffer = context.createBuffer(
        1,
        samples.length * 2,
        context.sampleRate,
      );
      source.buffer.copyToChannel(samples, 0);
      source.buffer.copyToChannel(
        metronomeBeat(context.sampleRate, settings.bpm, settings.tone, true),
        0,
        samples.length,
      );
      source.loop = true;
      gain.gain.value = 0;
      source.connect(gain);
      gain.connect(master);
      source.onended = () => gain.disconnect();
      source.start();
      this.beat = { source, gain, key };
    }
    this.beat.gain.gain.setTargetAtTime(
      settings.volume / 100,
      context.currentTime,
      0.02,
    );
  }

  finish(chimeVolume: number, keepContext = false) {
    const { context, master } = this;
    if (!context || !master || context.state !== "running") {
      this.close();
      return;
    }
    if (!keepContext) this.master = null;
    const sources = [...this.tracks.values()].map(({ source }) => source);
    if (this.beat) sources.push(this.beat.source);
    this.tracks.clear();
    this.beat = null;
    const end = context.currentTime + 0.09;
    master.gain.cancelScheduledValues(context.currentTime);
    master.gain.setTargetAtTime(0, context.currentTime, 0.012);
    master.gain.setValueAtTime(0, end);
    sources.forEach((source) => source.stop(end));
    const close = () => {
      window.clearTimeout(fallback);
      if (keepContext) return;
      if (this.context === context) this.context = null;
      if (context.state !== "closed")
        void context.close().catch(() => undefined);
    };
    const fallback = window.setTimeout(close, chimeVolume > 0 ? 3450 : 300);
    // The silent oscillator also provides an audio-clock deadline for cleanup.
    [523.25, 659.25, 783.99, 1046.5]
      .slice(0, chimeVolume > 0 ? 4 : 1)
      .forEach((pitch, index) => {
        const tone = context.createOscillator();
        const envelope = context.createGain();
        const start = end + index * 0.38;
        const stop = start + (chimeVolume > 0 ? 1.53 : 0.01);
        tone.type = "sine";
        tone.frequency.value = pitch;
        envelope.gain.setValueAtTime(0, start);
        envelope.gain.linearRampToValueAtTime(
          chimeVolume * 0.00165,
          start + 0.008,
        );
        if (chimeVolume > 0)
          envelope.gain.exponentialRampToValueAtTime(
            chimeVolume * 0.00012,
            stop - 0.06,
          );
        envelope.gain.linearRampToValueAtTime(0, stop);
        tone.connect(envelope).connect(context.destination);
        tone.start(start);
        tone.stop(stop);
        if (index === (chimeVolume > 0 ? 3 : 0)) {
          tone.onended = close;
        }
      });
  }

  close() {
    const { context } = this;
    this.context = null;
    this.master = null;
    this.tracks.clear();
    this.beat = null;
    if (context) void context.close().catch(() => undefined);
  }
}
