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

const oscillate = (cycles: number, progress: number) =>
  Math.sin(2 * Math.PI * cycles * progress);

function makeSound(context: AudioContext, sound: Sound) {
  const length = context.sampleRate * 8;
  const buffer = context.createBuffer(1, length, context.sampleRate);
  const samples = buffer.getChannelData(0);
  let low = 0;
  let middle = 0;
  let impulse = 0;
  for (let i = 0; i < length; i++) {
    const noise = Math.random() * 2 - 1;
    const progress = i / length;
    low += (noise - low) * 0.009;
    middle += (noise - middle) * 0.09;
    let sample = 0;
    switch (sound) {
      case "rain":
        sample = noise * 0.18 + middle * 0.36;
        break;
      case "ocean":
        sample =
          (low * 1.1 + middle * 0.4 + noise * 0.055) *
          (0.4 + 0.32 * oscillate(1, progress));
        break;
      case "fireplace":
        impulse = Math.random() < 0.0009 ? Math.random() * 0.6 : impulse * 0.91;
        sample = low * 0.7 + middle * 0.09 + impulse * noise;
        break;
      case "forest":
        sample =
          middle * 0.28 +
          low * 0.52 +
          oscillate(13_874, progress) *
            0.025 *
            Math.max(0, oscillate(3, progress)) ** 12;
        break;
      case "brown":
        sample = low * 1.35;
        break;
      case "cafe":
        sample =
          (middle * 0.38 + low * 0.55) *
            (0.67 + 0.23 * oscillate(11, progress)) +
          oscillate(2912, progress) *
            0.017 *
            Math.max(0, oscillate(5, progress)) ** 16;
        break;
    }
    // A short fade at the join suppresses discontinuities on each loop.
    const edge = Math.min(1, i / 300, (length - i - 1) / 300);
    samples[i] = sample * edge;
  }
  return buffer;
}

export class AmbientMixer {
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private tracks = new Map<
    Sound,
    { source: AudioBufferSourceNode; gain: GainNode }
  >();

  async connect() {
    if (!this.context) {
      this.context = new AudioContext();
      this.master = this.context.createGain();
      this.master.gain.value = 0;
      const compressor = this.context.createDynamicsCompressor();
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
      if (context.state !== "running") throw new Error("Audio did not start.");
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
    master.gain.setTargetAtTime(masterVolume / 100, context.currentTime, 0.05);
    for (const [key] of sounds) {
      let track = this.tracks.get(key);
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
        source.start();
      }
      track?.gain.gain.setTargetAtTime(
        levels[key] / 100,
        context.currentTime,
        0.05,
      );
    }
  }

  async stop() {
    if (this.context?.state === "running") await this.context.suspend();
  }

  close() {
    const { context } = this;
    this.context = null;
    this.master = null;
    this.tracks.clear();
    if (context) void context.close().catch(() => undefined);
  }
}
