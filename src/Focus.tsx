import type { CSSProperties } from "react";
import { useEffect, useRef, useState } from "react";
import {
  AudioLines,
  Check,
  Coffee,
  Flame,
  Maximize,
  Minimize,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  SquareDashed,
  Trees,
  Umbrella,
  Waves,
} from "lucide-react";
import type { FocusRecord, Goal } from "./data";
import { AmbientMixer, silent, sounds } from "./ambient";
import type { Levels, Sound } from "./ambient";
import {
  complete,
  completedAt,
  elapsed,
  formatTimer,
  isDue,
  modes,
  newTimer,
  pause,
  start,
} from "./timer";
import type { Mode, Timer } from "./timer";
import {
  configurationUrl,
  copyShareLink,
  downloadShareCard,
  readConfiguration,
} from "./share";
import "./focus.css";

export const environments = [
  ["misty-forest", "Misty Forest", "#26382b", "Forest"],
  ["rainy-cafe", "Rainy Café", "#372b24", "Indoor"],
  ["ocean-escape", "Ocean Escape", "#153e48", "Water"],
  ["zen-garden", "Zen Garden", "#364632", "Garden"],
  ["winter-cabin", "Winter Cabin", "#343a42", "Indoor"],
  ["grand-library", "Grand Library", "#3f3427", "Indoor"],
  ["tokyo-nights", "Tokyo Nights", "#39243e", "City"],
  ["alpine-retreat", "Alpine Retreat", "#304942", "Mountain"],
] as const;

const presets = [
  ["deep-work", "Deep work", 50],
  ["study", "Study", 25],
  ["reading", "Reading", 30],
  ["relaxation", "Relaxation", 10],
  ["creative", "Creative work", 45],
] as const;

const soundIcons = {
  rain: Umbrella,
  ocean: Waves,
  fireplace: Flame,
  forest: Trees,
  brown: AudioLines,
  cafe: Coffee,
} satisfies Record<Sound, typeof Trees>;

const modeLabels: Record<Mode, string> = {
  timer: "Countdown",
  stopwatch: "Stopwatch",
  pomodoro: "Pomodoro",
  clock: "Clock",
};
const defaultCategories = presets.map(([, label]) => label);
export const FOCUS_STORAGE_KEY = "lifecanvas.focus.v1";
const duration = (raw: unknown, fallback: number) => {
  const number = Number(raw);
  return Number.isInteger(number) && number >= 1 && number <= 180
    ? number
    : fallback;
};

type Preferences = {
  timer: Timer;
  work: number;
  rest: number;
  categories: string[];
  category: string;
  intention: string;
  goalId: string;
  environment: string;
  levels: Levels;
  volume: number;
  mute: boolean;
  appliedConfiguration?: string;
  pendingSessions: FocusRecord[];
};

function defaultPreferences(): Preferences {
  return {
    timer: newTimer("timer", "work", 25),
    work: 25,
    rest: 5,
    categories: defaultCategories,
    category: "Deep work",
    intention: "",
    goalId: "",
    environment: "misty-forest",
    levels: { ...silent, rain: 35 },
    volume: 65,
    mute: false,
    pendingSessions: [],
  };
}

function storagePreferences(): Preferences {
  const defaults = defaultPreferences();
  try {
    const value = JSON.parse(
      localStorage.getItem(FOCUS_STORAGE_KEY) || "null",
    ) as Preferences | null;
    if (!value || !value.timer || !modes.includes(value.timer.mode))
      return defaults;
    return { ...defaults, ...value };
  } catch {
    return defaults;
  }
}

function initialPreferences(): Preferences {
  const stored = storagePreferences();
  const params = new URLSearchParams(location.search);
  const routeMode = modes.find((mode) => mode === params.get("mode"));
  const preset = presets.find(([key]) => key === params.get("preset"));
  const requestedMinutes = duration(
    params.get("minutes"),
    preset?.[2] ?? stored.work,
  );
  const requestedSound = sounds.find(([key]) => key === params.get("sound"));
  const environment = environments.find(
    ([key]) =>
      key === (readConfiguration("environment") ?? params.get("environment")),
  );
  const configuration = location.search + (environment?.[0] ?? "");
  if (configuration === stored.appliedConfiguration) return stored;
  const configuresTimer =
    (routeMode || preset || params.has("minutes")) &&
    stored.timer.status !== "running" &&
    stored.timer.status !== "paused";
  return {
    ...stored,
    ...(configuration && { appliedConfiguration: configuration }),
    ...(configuresTimer && {
      category: preset?.[1] ?? stored.category,
      work: requestedMinutes,
      timer: newTimer(routeMode ?? "timer", "work", requestedMinutes),
    }),
    ...(environment && { environment: environment[0] }),
    ...(requestedSound && {
      levels: { ...silent, [requestedSound[0]]: 55 },
      mute: false,
    }),
  };
}

const clockFormat = new Intl.DateTimeFormat(undefined, {
  hour: "numeric",
  minute: "2-digit",
  second: "2-digit",
});
const historyFormat = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

export function Focus({
  sessions,
  goals,
  onSession,
}: {
  sessions: FocusRecord[];
  goals: Goal[];
  onSession: (session: FocusRecord) => Promise<boolean>;
}) {
  const [preferences, setPreferences] = useState(initialPreferences);
  const [now, setNow] = useState(Date.now);
  const [minimal, setMinimal] = useState(false);
  const [full, setFull] = useState(false);
  const [mixing, setMixing] = useState(false);
  const [soundBusy, setSoundBusy] = useState(false);
  const [audioNotice, setAudioNotice] = useState("");
  const [notifications, setNotifications] = useState(
    () => "Notification" in window && Notification.permission === "granted",
  );
  const [notice, setNotice] = useState("");
  const [storageIssue, setStorageIssue] = useState(false);
  const [sessionSaveFailed, setSessionSaveFailed] = useState(false);
  const [customCategory, setCustomCategory] = useState("");
  const [shareLink, setShareLink] = useState("");
  const [historyExpanded, setHistoryExpanded] = useState(false);
  const studio = useRef<HTMLElement>(null);
  const sessionSettings = useRef<HTMLHeadingElement>(null);
  const soundSettings = useRef<HTMLHeadingElement>(null);
  const mixer = useRef<AmbientMixer | null>(null);
  const saving = useRef<string | null>(null);
  const finalized = useRef<string | null>(null);
  const { timer } = preferences;
  const selectedEnvironment =
    environments.find(([key]) => key === preferences.environment) ??
    environments[0];
  const active = timer.status === "running";
  const locked = active || timer.status === "paused";

  useEffect(() => {
    const path = window.location.pathname.replace(/\/$/, "");
    if (
      (!path || path === "/focus") &&
      new URLSearchParams(window.location.search).get("panel") === "sounds"
    ) {
      soundSettings.current?.focus();
    }
  }, []);

  function update(fields: Partial<Preferences>) {
    setPreferences((current) => ({ ...current, ...fields }));
  }

  useEffect(() => {
    try {
      localStorage.setItem(FOCUS_STORAGE_KEY, JSON.stringify(preferences));
      setStorageIssue(false);
    } catch {
      setStorageIssue(true);
    }
  }, [preferences]);

  useEffect(() => {
    const resetFromTab = (event: StorageEvent) => {
      if (
        (event.key === FOCUS_STORAGE_KEY || event.key === null) &&
        event.newValue === null
      ) {
        setPreferences(defaultPreferences());
        setSessionSaveFailed(false);
        setMixing(false);
        mixer.current?.close();
        setNotice("");
      }
    };
    window.addEventListener("storage", resetFromTab);
    return () => window.removeEventListener("storage", resetFromTab);
  }, []);

  useEffect(() => {
    if (!active && timer.mode !== "clock") return;
    const refresh = () => setNow(Date.now());
    const interval = window.setInterval(refresh, 250);
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("pageshow", refresh);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("pageshow", refresh);
    };
  }, [active, timer.mode]);

  useEffect(() => {
    const refresh = () =>
      setFull(document.fullscreenElement === studio.current);
    document.addEventListener("fullscreenchange", refresh);
    return () => document.removeEventListener("fullscreenchange", refresh);
  }, []);

  useEffect(() => () => mixer.current?.close(), []);

  useEffect(() => {
    if (mixing)
      mixer.current?.setLevels(
        preferences.levels,
        preferences.mute ? 0 : preferences.volume,
      );
  }, [mixing, preferences.levels, preferences.mute, preferences.volume]);

  useEffect(() => {
    if (!isDue(timer, now) || finalized.current === timer.id) return;
    finalized.current = timer.id;
    const endTime = completedAt(timer, now);
    const session =
      timer.phase === "work" && timer.draft
        ? {
            ...timer.draft,
            id: timer.id,
            completedAt: endTime,
            durationMs: timer.limitMs,
          }
        : null;
    const title =
      timer.phase === "break" ? "Break complete" : "Focus session complete";
    setNotice(title);
    setPreferences((current) =>
      current.timer.id === timer.id
        ? {
            ...current,
            timer: complete(timer, endTime),
            pendingSessions: session
              ? [...current.pendingSessions, session]
              : current.pendingSessions,
          }
        : current,
    );
    if (
      notifications &&
      "Notification" in window &&
      Notification.permission === "granted"
    ) {
      try {
        new Notification(title, { tag: timer.id });
      } catch {
        // The live status remains available in browsers without a desktop notification constructor.
      }
    }
  }, [now, timer, notifications]);

  useEffect(() => {
    const session = preferences.pendingSessions[0];
    if (!session || saving.current || sessionSaveFailed) return;
    saving.current = session.id;
    void onSession(session).then(
      (saved) => {
        saving.current = null;
        if (saved) {
          setPreferences((current) => ({
            ...current,
            pendingSessions: current.pendingSessions.filter(
              ({ id }) => id !== session.id,
            ),
          }));
        } else {
          setSessionSaveFailed(true);
        }
      },
      () => {
        saving.current = null;
        setSessionSaveFailed(true);
      },
    );
  }, [onSession, preferences.pendingSessions, sessionSaveFailed]);

  function selectMode(mode: Mode) {
    setNotice("");
    update({ timer: newTimer(mode, "work", preferences.work) });
  }

  function applyPreset(preset: (typeof presets)[number]) {
    setNotice("");
    const [, category, work] = preset;
    update({
      category,
      work,
      timer: newTimer(
        timer.mode === "clock" ? "timer" : timer.mode,
        "work",
        work,
      ),
    });
  }

  function changeDuration(field: "work" | "rest", minutes: number) {
    const rebuild =
      field === "work" ? timer.phase === "work" : timer.phase === "break";
    update({
      [field]: minutes,
      ...(rebuild && { timer: newTimer(timer.mode, timer.phase, minutes) }),
    });
  }

  function handlePrimary() {
    const instant = Date.now();
    setNow(instant);
    if (isDue(timer, instant)) return;
    if (active) {
      update({ timer: pause(timer, instant) });
      return;
    }
    const draft = {
      category: preferences.category,
      ...(preferences.goalId &&
        goals.some((goal) => goal.id === preferences.goalId) && {
          goalId: preferences.goalId,
        }),
      ...(preferences.intention.trim() && {
        intention: preferences.intention.trim(),
      }),
    };
    if (timer.status === "complete" && timer.mode === "pomodoro") {
      changePhase();
      return;
    }
    const current =
      timer.status === "complete"
        ? newTimer(timer.mode, timer.phase, preferences.work)
        : timer;
    update({ timer: start(current, instant, draft) });
    setNotice("");
  }

  function saveStopwatch() {
    const instant = Date.now();
    const durationMs = elapsed(timer, instant);
    if (!timer.draft || durationMs < 1000 || finalized.current === timer.id)
      return;
    finalized.current = timer.id;
    const session = {
      ...timer.draft,
      id: timer.id,
      durationMs,
      completedAt: instant,
    };
    setPreferences((current) => ({
      ...current,
      timer: complete(timer, instant),
      pendingSessions: [...current.pendingSessions, session],
    }));
    setNotice("Stopwatch session complete");
  }

  function changePhase() {
    const phase = timer.phase === "work" ? "break" : "work";
    update({
      timer: newTimer(
        timer.mode,
        phase,
        phase === "work" ? preferences.work : preferences.rest,
      ),
    });
    setNotice(phase === "work" ? "Work interval ready" : "Break ready");
  }

  async function toggleFullscreen() {
    try {
      if (full) {
        await document.exitFullscreen();
      } else if (studio.current?.requestFullscreen) {
        await studio.current.requestFullscreen();
      } else {
        setMinimal(true);
        setNotice(
          "Fullscreen is unavailable on this browser. Minimal mode is on.",
        );
      }
    } catch {
      setNotice("Fullscreen could not be opened.");
    }
  }

  async function enableNotifications() {
    if (!("Notification" in window)) {
      setNotice("This browser does not support completion notifications.");
      return;
    }
    try {
      const granted = (await Notification.requestPermission()) === "granted";
      setNotifications(granted);
      setNotice(
        granted
          ? "Completion notifications enabled"
          : "Notifications are blocked. Completion still appears here.",
      );
    } catch {
      setNotice(
        "Notifications are unavailable. Completion still appears here.",
      );
    }
  }

  async function toggleSound() {
    if (soundBusy) return;
    setSoundBusy(true);
    setAudioNotice("");
    try {
      if (!mixer.current) mixer.current = new AmbientMixer();
      if (mixing) {
        await mixer.current.stop();
      } else {
        await mixer.current.connect();
      }
      setMixing(!mixing);
    } catch {
      setAudioNotice(
        "Audio could not start. Check your browser audio settings, then try again.",
      );
    } finally {
      setSoundBusy(false);
    }
  }

  async function shareEnvironment() {
    const url = configurationUrl("/", "environment", selectedEnvironment[0]);
    setShareLink(url);
    try {
      await copyShareLink(url);
      setNotice("Environment link copied");
    } catch {
      setNotice("Select the environment link to copy it.");
    }
  }

  function addCategory(event: React.FormEvent) {
    event.preventDefault();
    const name = customCategory.trim();
    if (!name) return;
    const existing = preferences.categories.find(
      (entry) => entry.toLowerCase() === name.toLowerCase(),
    );
    update({
      category: existing ?? name,
      categories: existing
        ? preferences.categories
        : [...preferences.categories, name],
    });
    setCustomCategory("");
  }

  const elapsedMs = elapsed(timer, now);
  const display =
    timer.mode === "clock"
      ? clockFormat.format(now)
      : formatTimer(
          timer.limitMs ? timer.limitMs - elapsedMs : elapsedMs,
          timer.limitMs > 0,
        );
  const started = timer.status !== "idle";
  const primaryLabel = active
    ? "Pause"
    : timer.status === "paused"
      ? "Resume"
      : timer.status === "complete" && timer.mode === "pomodoro"
        ? timer.phase === "work"
          ? "Prepare break"
          : "Prepare work"
        : timer.mode === "stopwatch"
          ? "Start stopwatch"
          : timer.phase === "break"
            ? "Start break"
            : "Start focus";
  const displayLabel =
    timer.mode === "clock"
      ? "LOCAL TIME"
      : timer.status === "complete"
        ? "SESSION COMPLETE"
        : active
          ? timer.phase === "break"
            ? "TAKE A BREATH"
            : "FOCUS IN PROGRESS"
          : timer.status === "paused"
            ? "PAUSED"
            : timer.phase === "break"
              ? "READY FOR A BREAK"
              : "READY TO FOCUS";

  return (
    <div className="lc-focus">
      <header className="lc-focus-intro">
        <h1>Focus Studio</h1>
        <p>A quiet space to do what matters.</p>
        <div className="lc-focus-shortcuts">
          <button
            type="button"
            className="lc-focus-secondary"
            onClick={() => sessionSettings.current?.focus()}
          >
            Session settings
          </button>
          <button
            type="button"
            className="lc-focus-secondary"
            onClick={() => soundSettings.current?.focus()}
          >
            Ambient sounds
          </button>
        </div>
      </header>

      <section
        ref={studio}
        className={`lc-focus-scene${minimal ? " lc-focus-minimal" : ""}${full ? " lc-focus-full" : ""}`}
        aria-label="Focus timer"
        style={
          {
            backgroundColor: selectedEnvironment[2],
            "--scene-image": `url('/environments/${selectedEnvironment[0]}.webp')`,
            ...(selectedEnvironment[0] === "misty-forest" && {
              "--scene-image-mobile":
                "url('/environments/misty-forest-mobile.webp')",
            }),
          } as CSSProperties
        }
      >
        <div className="lc-focus-scene-head">
          <span className="lc-focus-scene-name">
            <span aria-hidden="true">
              <Trees size={16} />
            </span>
            {selectedEnvironment[1]}
          </span>
          <div className="lc-focus-icons">
            <button
              type="button"
              onClick={() => setMinimal(!minimal)}
              aria-pressed={minimal}
              aria-label={
                minimal ? "Show all timer controls" : "Minimal timer mode"
              }
              title={minimal ? "Show controls" : "Minimal mode"}
            >
              <SquareDashed size={18} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => void toggleFullscreen()}
              aria-pressed={full}
              aria-label={full ? "Exit fullscreen" : "Enter fullscreen"}
              title={full ? "Exit fullscreen" : "Fullscreen"}
            >
              {full ? (
                <Minimize size={18} aria-hidden="true" />
              ) : (
                <Maximize size={18} aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
        <div className="lc-focus-center">
          <div className="lc-focus-modes" role="group" aria-label="Timer mode">
            {modes.map((mode) => (
              <button
                type="button"
                key={mode}
                aria-pressed={timer.mode === mode}
                disabled={locked && timer.mode !== mode}
                onClick={() => {
                  if (mode !== timer.mode) selectMode(mode);
                }}
              >
                {modeLabels[mode]}
              </button>
            ))}
          </div>
          <div
            className="lc-focus-timer"
            role="timer"
            aria-label={timer.mode === "clock" ? "Local time" : "Session time"}
          >
            {display}
          </div>
          <p className="lc-focus-timer-label">{displayLabel}</p>
          {timer.mode !== "clock" && (
            <div className="lc-focus-actions">
              <button
                className="lc-focus-start"
                type="button"
                onClick={handlePrimary}
              >
                {active ? (
                  <Pause size={16} aria-hidden="true" />
                ) : (
                  <Play size={16} aria-hidden="true" />
                )}{" "}
                {primaryLabel}
              </button>
              {started && (
                <button
                  type="button"
                  className="lc-focus-reset"
                  onClick={() => selectMode(timer.mode)}
                  aria-label="Reset timer"
                  title="Reset timer"
                >
                  <RotateCcw size={17} aria-hidden="true" />
                </button>
              )}
              {timer.mode === "pomodoro" && timer.status !== "complete" && (
                <button
                  type="button"
                  className="lc-focus-reset"
                  onClick={changePhase}
                  aria-label="Skip interval"
                  title="Skip interval"
                >
                  <SkipForward size={17} aria-hidden="true" />
                </button>
              )}
              {timer.mode === "stopwatch" && locked && elapsedMs >= 1000 && (
                <button
                  type="button"
                  className="lc-focus-reset lc-focus-save"
                  onClick={saveStopwatch}
                >
                  Save
                </button>
              )}
            </div>
          )}
        </div>
        {preferences.intention && (
          <p className="lc-focus-scene-intention">
            {timer.draft?.intention ?? preferences.intention}
          </p>
        )}
      </section>

      <div className="lc-focus-live">
        <span role="status">
          {notice}
          {storageIssue && " Timer settings could not be saved on this device."}
          {sessionSaveFailed &&
            " The completed session is waiting to be saved."}
        </span>
        {sessionSaveFailed && (
          <button
            className="lc-focus-secondary"
            type="button"
            onClick={() => setSessionSaveFailed(false)}
          >
            Retry save
          </button>
        )}
      </div>

      <section
        className="lc-focus-strip"
        aria-labelledby="lc-environment-label"
      >
        <div className="lc-focus-section-heading">
          <div>
            <h2 id="lc-environment-label">Environments</h2>
            <p>Set the scene for your session.</p>
          </div>
          <button
            className="lc-focus-secondary"
            type="button"
            onClick={() => void shareEnvironment()}
          >
            Share scene
          </button>
        </div>
        {shareLink && (
          <label className="lc-focus-share-url">
            Environment share link
            <input
              readOnly
              value={shareLink}
              onFocus={(event) => event.target.select()}
            />
          </label>
        )}
        <div className="lc-focus-env-grid">
          {environments.map(([key, title, color, type]) => (
            <button
              type="button"
              className="lc-focus-env"
              key={key}
              aria-pressed={key === selectedEnvironment[0]}
              onClick={() => {
                setShareLink("");
                update({ environment: key });
              }}
            >
              <span
                className="lc-focus-thumb"
                style={{ backgroundColor: color }}
              >
                <img
                  src={`/environments/thumbnails/${key}.webp`}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  width="180"
                  height="95"
                />
                {key === selectedEnvironment[0] && (
                  <span className="lc-focus-selection" aria-hidden="true">
                    <Check size={13} />
                  </span>
                )}
              </span>
              <span className="lc-focus-env-name">{title}</span>
              <span className="lc-focus-env-type">{type}</span>
            </button>
          ))}
        </div>
      </section>

      <div className="lc-focus-lower">
        <section className="lc-focus-panel" aria-labelledby="lc-sound-label">
          <div className="lc-focus-section-heading">
            <div>
              <h2 id="lc-sound-label" ref={soundSettings} tabIndex={-1}>
                Ambient sounds
              </h2>
              <p>Build a soundscape of your own.</p>
            </div>
            <button
              type="button"
              className="lc-focus-secondary"
              disabled={soundBusy}
              onClick={() => void toggleSound()}
            >
              {mixing ? "Stop audio" : "Play audio"}
            </button>
          </div>
          {audioNotice && (
            <p className="lc-focus-audio-notice" role="status">
              {audioNotice}
            </p>
          )}
          {!audioNotice &&
            mixing &&
            (preferences.mute ||
              preferences.volume === 0 ||
              !Object.values(preferences.levels).some(Boolean)) && (
              <p className="lc-focus-audio-notice" role="status">
                Audio is silent. Check mute, master volume, and the individual
                sound levels.
              </p>
            )}
          <div
            className="lc-focus-chips"
            role="group"
            aria-label="Sound presets"
          >
            <button
              type="button"
              onClick={() =>
                update({
                  levels: { ...silent, rain: 55, cafe: 25 },
                  mute: false,
                })
              }
            >
              Rainy café
            </button>
            <button
              type="button"
              onClick={() =>
                update({
                  levels: { ...silent, ocean: 55, brown: 24 },
                  mute: false,
                })
              }
            >
              Ocean hush
            </button>
            <button
              type="button"
              onClick={() =>
                update({
                  levels: { ...silent, forest: 45, fireplace: 27 },
                  mute: false,
                })
              }
            >
              Woodland
            </button>
          </div>
          <div className="lc-focus-master">
            <label>
              Master volume{" "}
              <input
                type="range"
                min="0"
                max="100"
                value={preferences.volume}
                onChange={(event) =>
                  update({ volume: Number(event.target.value) })
                }
              />
            </label>
            <button
              type="button"
              className="lc-focus-secondary"
              aria-pressed={preferences.mute}
              onClick={() => update({ mute: !preferences.mute })}
            >
              {preferences.mute ? "Unmute" : "Mute"}
            </button>
          </div>
          <div className="lc-focus-tracks">
            {sounds.map(([key, name]) => {
              const Icon = soundIcons[key];
              return (
                <label key={key}>
                  <Icon aria-hidden="true" size={18} strokeWidth={1.7} />
                  {name}
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={preferences.levels[key]}
                    onChange={(event) =>
                      update({
                        levels: {
                          ...preferences.levels,
                          [key]: Number(event.target.value),
                        },
                      })
                    }
                  />
                </label>
              );
            })}
          </div>
        </section>

        <section className="lc-focus-panel" aria-labelledby="lc-session-label">
          <div className="lc-focus-section-heading">
            <div>
              <h2 id="lc-session-label" ref={sessionSettings} tabIndex={-1}>
                Session settings
              </h2>
              <p>Give your time a direction.</p>
            </div>
          </div>
          <fieldset disabled={locked} className="lc-focus-settings">
            <legend className="lc-focus-visually-hidden">
              Settings apply to the next session
            </legend>
            <div
              className="lc-focus-chips"
              role="group"
              aria-label="Activity presets"
            >
              {presets.map((preset) => (
                <button
                  key={preset[0]}
                  type="button"
                  onClick={() => applyPreset(preset)}
                >
                  {preset[1]}
                </button>
              ))}
            </div>
            <div className="lc-focus-form-row">
              <label>
                Work minutes{" "}
                <input
                  type="number"
                  min="1"
                  max="180"
                  key={preferences.work}
                  defaultValue={preferences.work}
                  onBlur={(event) => {
                    const value = duration(
                      event.target.value,
                      preferences.work,
                    );
                    event.target.value = String(value);
                    if (value !== preferences.work)
                      changeDuration("work", value);
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") event.currentTarget.blur();
                  }}
                />
              </label>
              <label>
                Break minutes{" "}
                <input
                  type="number"
                  min="1"
                  max="180"
                  key={preferences.rest}
                  defaultValue={preferences.rest}
                  onBlur={(event) => {
                    const value = duration(
                      event.target.value,
                      preferences.rest,
                    );
                    event.target.value = String(value);
                    if (value !== preferences.rest)
                      changeDuration("rest", value);
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") event.currentTarget.blur();
                  }}
                />
              </label>
            </div>
            <label>
              Intention{" "}
              <input
                type="text"
                value={preferences.intention}
                maxLength={100}
                onChange={(event) => update({ intention: event.target.value })}
                placeholder="What will you focus on?"
              />
            </label>
            <label>
              Category{" "}
              <select
                value={preferences.category}
                onChange={(event) => update({ category: event.target.value })}
              >
                {preferences.categories.map((name) => (
                  <option key={name}>{name}</option>
                ))}
              </select>
            </label>
            <form
              className="lc-focus-form-row lc-focus-category"
              onSubmit={addCategory}
            >
              <label>
                Add category{" "}
                <input
                  value={customCategory}
                  onChange={(event) => setCustomCategory(event.target.value)}
                  maxLength={40}
                />
              </label>
              <button
                type="submit"
                className="lc-focus-secondary"
                disabled={!customCategory.trim()}
              >
                Add
              </button>
            </form>
            <label>
              Life Investment{" "}
              <select
                value={
                  goals.some((goal) => goal.id === preferences.goalId)
                    ? preferences.goalId
                    : ""
                }
                onChange={(event) => update({ goalId: event.target.value })}
              >
                <option value="">No linked goal</option>
                {goals.map(({ id, title }) => (
                  <option key={id} value={id}>
                    {title}
                  </option>
                ))}
              </select>
            </label>
          </fieldset>
          <button
            type="button"
            className="lc-focus-secondary lc-focus-notify"
            disabled={notifications}
            onClick={() => void enableNotifications()}
          >
            {notifications ? "Notifications enabled" : "Enable notifications"}
          </button>
        </section>
      </div>

      <section
        className="lc-focus-panel lc-focus-history"
        aria-labelledby="lc-history-label"
      >
        <div className="lc-focus-section-heading">
          <div>
            <h2 id="lc-history-label">Session history</h2>
            <p>Time spent on what matters to you.</p>
          </div>
          {sessions.length > 5 && (
            <button
              className="lc-focus-secondary"
              type="button"
              aria-expanded={historyExpanded}
              onClick={() => setHistoryExpanded(!historyExpanded)}
            >
              {historyExpanded ? "Show less" : "View all"}
            </button>
          )}
        </div>
        {sessions.length === 0 ? (
          <p className="lc-focus-empty">
            Your first completed session will appear here.
          </p>
        ) : (
          <ul>
            {[...sessions]
              .sort((a, b) => b.completedAt - a.completedAt)
              .slice(0, historyExpanded ? undefined : 5)
              .map((item) => (
                <li key={item.id}>
                  <div>
                    <strong>{item.category}</strong>
                    {item.intention && <p>{item.intention}</p>}
                    <time dateTime={new Date(item.completedAt).toISOString()}>
                      {historyFormat.format(item.completedAt)}
                    </time>
                  </div>
                  <div>
                    <span>{formatTimer(item.durationMs, false)}</span>
                    <button
                      className="lc-focus-secondary"
                      type="button"
                      aria-label={`Download ${item.category} achievement card`}
                      onClick={() =>
                        void Promise.resolve()
                          .then(() =>
                            downloadShareCard({
                              eyebrow: "FOCUS SESSION",
                              title: "Time well spent",
                              detail: `${formatTimer(item.durationMs, false)} · ${item.category}`,
                            }),
                          )
                          .catch(() =>
                            setNotice(
                              "The achievement card could not be downloaded.",
                            ),
                          )
                      }
                    >
                      Share card
                    </button>
                  </div>
                </li>
              ))}
          </ul>
        )}
      </section>
    </div>
  );
}
