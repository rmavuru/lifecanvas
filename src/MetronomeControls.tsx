import {
  metronomeTones,
  normalizeMetronome,
  type MetronomeSettings,
} from "./metronome";

export function MetronomeControls({
  value,
  change,
  preview,
  previewDisabled,
}: {
  value: MetronomeSettings;
  change: (value: MetronomeSettings) => void;
  preview: () => void;
  previewDisabled: boolean;
}) {
  return (
    <fieldset className="lc-focus-metronome">
      <legend>Metronome</legend>
      <label className="lc-focus-metronome-toggle">
        <input
          type="checkbox"
          checked={value.enabled}
          onChange={(event) =>
            change({ ...value, enabled: event.target.checked })
          }
        />{" "}
        Enable metronome
      </label>
      {value.enabled && (
        <div className="lc-focus-metronome-controls">
          <label>
            Tempo <output>{value.bpm} BPM</output>
            <input
              aria-label="Metronome tempo"
              type="range"
              min="30"
              max="180"
              value={value.bpm}
              onChange={(event) =>
                change({ ...value, bpm: Number(event.target.value) })
              }
            />
          </label>
          <label>
            Metronome volume{" "}
            <input
              type="range"
              min="0"
              max="100"
              value={value.volume}
              onChange={(event) =>
                change({ ...value, volume: Number(event.target.value) })
              }
            />
          </label>
          <label>
            Metronome tone{" "}
            <select
              value={value.tone}
              onChange={(event) =>
                change(
                  normalizeMetronome({ ...value, tone: event.target.value }),
                )
              }
            >
              {metronomeTones.map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            className="lc-focus-secondary"
            disabled={previewDisabled}
            onClick={preview}
          >
            Preview tone
          </button>
        </div>
      )}
    </fieldset>
  );
}
