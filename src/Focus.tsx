import sceneSizes from "./scene-sizes.json";
import { MetronomeControls } from "./MetronomeControls";
import {
  defaultMetronome,
  normalizeMetronome,
  type MetronomeSettings,
} from "./metronome";
import { quoteForDay, type WisdomSettings } from "./wisdom";
import type { CSSProperties, KeyboardEvent } from "react";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  AudioLines,
  Check,
  Coffee,
  Flame,
  Heart,
  History,
  Image,
  Maximize,
  Minimize,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  SlidersHorizontal,
  SquareDashed,
  Trees,
  Umbrella,
  Waves,
  X,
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
  type ShareFormat,
} from "./share";
import { ShareFormatSelect } from "./ShareFormatSelect";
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

type Environment = (typeof environments)[number];
type Panel = "environments" | "sounds" | "session" | "history";

const sceneMixes: Record<Environment[0], Partial<Levels>> = {
  "misty-forest": { forest: 48, rain: 26 },
  "rainy-cafe": { rain: 55, cafe: 25 },
  "ocean-escape": { ocean: 55, brown: 24 },
  "zen-garden": { forest: 42, brown: 18 },
  "winter-cabin": { fireplace: 55, brown: 20 },
  "grand-library": { brown: 44, fireplace: 16 },
  "tokyo-nights": { rain: 46, cafe: 30 },
  "alpine-retreat": { forest: 42, brown: 16 },
};

const soundPresets = [
  ["Rainy café", sceneMixes["rainy-cafe"]],
  ["Ocean hush", sceneMixes["ocean-escape"]],
  ["Woodland", { forest: 45, fireplace: 27 }],
] as const;

const panels = [
  ["environments", "Environments", Image],
  ["sounds", "Ambient sounds", AudioLines],
  ["session", "Session settings", SlidersHorizontal],
  ["history", "Session history", History],
] as const;

const timerFonts = [
  ["editorial", "Editorial"],
  ["clean", "Modern"],
  ["mono", "Monospace"],
] as const;

const timerSizes = [
  "Adaptive",
  "Compact",
  "Large",
  "Immersive",
  "Maximum",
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
  countdown?: number;
  longRest: number;
  workPerLongRest: number;
  workCompleted: number;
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
  favorites: Environment[0][];
  timerFont: (typeof timerFonts)[number][0];
  timerSize: (typeof timerSizes)[number];
  timerScale: number;
  motion: boolean;
  autoHide: boolean;
  chimeVolume: number;
  dim: number;
  metronome: MetronomeSettings;
};

function defaultPreferences(): Preferences {
  return {
    timer: newTimer("timer", "work", 25),
    work: 25,
    rest: 5,
    longRest: 15,
    workPerLongRest: 4,
    workCompleted: 0,
    categories: defaultCategories,
    category: "Deep work",
    intention: "",
    goalId: "",
    environment: "misty-forest",
    levels: { ...silent, rain: 35 },
    volume: 65,
    mute: false,
    pendingSessions: [],
    favorites: [],
    timerFont: "editorial",
    timerSize: "Adaptive",
    timerScale: 100,
    motion: false,
    autoHide: false,
    chimeVolume: 45,
    dim: 20,
    metronome: defaultMetronome,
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
    return {
      ...defaults,
      ...value,
      dim: Number.isFinite(value.dim)
        ? Math.min(65, Math.max(0, value.dim))
        : defaults.dim,
      timerScale: Number.isFinite(value.timerScale)
        ? Math.min(115, Math.max(80, value.timerScale))
        : defaults.timerScale,
      timerSize:
        timerSizes.find((size) => size === value.timerSize) ?? "Adaptive",
      metronome: normalizeMetronome(value.metronome),
      chimeVolume: Number.isFinite(value.chimeVolume)
        ? Math.min(100, Math.max(0, value.chimeVolume))
        : defaults.chimeVolume,
    };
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
      ...(routeMode === "pomodoro"
        ? { work: requestedMinutes }
        : { countdown: requestedMinutes }),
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
const fullDateFormat = new Intl.DateTimeFormat(undefined, {
  dateStyle: "full",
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
  onHiddenCompletion,
  onImmersiveChange,
  goalRequest,
  visible = true,
  wisdom,
}: {
  sessions: FocusRecord[];
  goals: Goal[];
  onSession: (session: FocusRecord) => Promise<boolean>;
  onHiddenCompletion?: (title: string) => void;
  onImmersiveChange?: (immersive: boolean) => void;
  goalRequest?: { id: string; key: number };
  visible?: boolean;
  wisdom?: WisdomSettings;
}) {
  const [preferences, setPreferences] = useState(initialPreferences);
  const [now, setNow] = useState(Date.now);
  const [minimal, setMinimal] = useState(false);
  const [full, setFull] = useState(false);
  const [fullscreenFallback, setFullscreenFallback] = useState(false);
  const [panel, setPanel] = useState<Panel | null>(() => {
    const path = window.location.pathname.replace(/\/$/, "");
    return (!path || path === "/focus") &&
      new URLSearchParams(window.location.search).get("panel") === "sounds"
      ? "sounds"
      : null;
  });
  const [durationDraft, setDurationDraft] = useState<string[] | null>(null);
  const [durationError, setDurationError] = useState("");
  const [quiet, setQuiet] = useState(false);
  const [mixing, setMixing] = useState(false);
  const [soundBusy, setSoundBusy] = useState(false);
  const [dismissedCompletion, setDismissedCompletion] = useState<string>();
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
  const dialog = useRef<HTMLDialogElement>(null);
  const panelHeading = useRef<HTMLHeadingElement>(null);
  const panelTrigger = useRef<HTMLButtonElement | null>(null);
  const quietTimeout = useRef<number | undefined>(undefined);
  const handledGoal = useRef<number | undefined>(undefined);
  const [previousEnvironment, setPreviousEnvironment] = useState<Environment>();
  const [loadedEnvironment, setLoadedEnvironment] = useState<Environment[0]>();
  const [favoriteScenesOnly, setFavoriteScenesOnly] = useState(false);
  const [format, setFormat] = useState<ShareFormat>("square");
  const [shareNotice, setShareNotice] = useState("");
  const mixer = useRef<AmbientMixer | null>(null);
  const finishingMixer = useRef<AmbientMixer | null>(null);
  const tonePreview = useRef<AmbientMixer | null>(null);
  const previewTimeout = useRef<number | undefined>(undefined);
  const stopTonePreview = useCallback(() => {
    window.clearTimeout(previewTimeout.current);
    tonePreview.current?.close();
    tonePreview.current = null;
  }, []);
  const stopSound = useCallback(
    (volume = 0) => {
      stopTonePreview();
      const current = mixer.current;
      mixer.current = null;
      finishingMixer.current?.close();
      finishingMixer.current = current;
      current?.finish(volume);
      setMixing(false);
      setSoundBusy(false);
    },
    [stopTonePreview],
  );
  const saving = useRef<string | null>(null);
  const finalized = useRef<string | null>(null);
  const { timer } = preferences;
  const selectedEnvironment =
    environments.find(([key]) => key === preferences.environment) ??
    environments[0];
  const active = timer.status === "running";
  const locked = active || timer.status === "paused";
  const isLongBreak =
    preferences.workCompleted > 0 &&
    preferences.workCompleted % preferences.workPerLongRest === 0;
  const durationField =
    timer.mode === "timer"
      ? "countdown"
      : timer.phase === "work"
        ? "work"
        : isLongBreak
          ? "longRest"
          : "rest";

  const immersive = minimal || fullscreenFallback;
  const autoHide = full || fullscreenFallback || preferences.autoHide;
  const controlsHidden = minimal || (quiet && active && autoHide);
  const hasSound =
    Object.values(preferences.levels).some(Boolean) ||
    (preferences.metronome.enabled && preferences.metronome.volume > 0);
  const audioPlaying =
    mixing && !preferences.mute && preferences.volume > 0 && hasSound;
  const linkedGoal = goals.find(
    ({ id }) => id === (timer.draft?.goalId ?? preferences.goalId),
  );

  useEffect(() => {
    onImmersiveChange?.(visible && (immersive || full));
  }, [visible, immersive, full, onImmersiveChange]);

  useEffect(() => {
    if (visible) return;
    stopSound();
    dialog.current?.close();
    panelTrigger.current = null;
    setPanel(null);
    setMinimal(false);
    setFullscreenFallback(false);
    setPreviousEnvironment(undefined);
    if (document.fullscreenElement === studio.current) {
      void document.exitFullscreen().catch(() => undefined);
    }
  }, [visible, stopSound]);

  useEffect(() => {
    if (!visible || !panel || !dialog.current) return;
    if (!dialog.current.open) dialog.current.showModal();
    panelHeading.current?.focus();
  }, [panel, visible]);

  useEffect(() => {
    if (!goalRequest || goalRequest.key === handledGoal.current) return;
    handledGoal.current = goalRequest.key;
    const goal = goals.find(({ id }) => id === goalRequest.id);
    if (!goal) return;
    if (locked) {
      setNotice(
        "Finish or reset the current session before starting another goal.",
      );
      return;
    }
    const instant = Date.now();
    setNow(instant);
    setNotice("");
    setPreferences((current) => ({
      ...current,
      goalId: goal.id,
      intention: "",
      timer: start(newTimer("timer", "work", current.work), instant, {
        category: current.category,
        goalId: goal.id,
      }),
    }));
  }, [goalRequest, goals, locked]);

  function showPanel(next: Panel, trigger: HTMLButtonElement) {
    panelTrigger.current = trigger;
    setShareNotice("");
    setPanel(next);
  }

  function closePanel() {
    dialog.current?.close();
    setPanel(null);
    panelTrigger.current?.focus({ preventScroll: true });
    panelTrigger.current = null;
  }

  const armAutoHide = useCallback(() => {
    window.clearTimeout(quietTimeout.current);
    setQuiet(false);
    if (active && autoHide && !panel && !minimal) {
      quietTimeout.current = window.setTimeout(() => {
        if (
          !studio.current?.querySelector(
            ".lc-focus-modebar:focus-within, .lc-focus-dock:focus-within",
          )
        ) {
          setQuiet(true);
        }
      }, 5000);
    }
  }, [active, autoHide, panel, minimal]);

  useEffect(() => {
    armAutoHide();
    return () => window.clearTimeout(quietTimeout.current);
  }, [armAutoHide]);

  function restoreSecondaryControls() {
    armAutoHide();
    requestAnimationFrame(() => {
      studio.current
        ?.querySelector<HTMLButtonElement>(".lc-focus-dock button")
        ?.focus();
    });
  }

  function selectEnvironment(environment: Environment) {
    if (environment[0] === selectedEnvironment[0]) return;
    setPreviousEnvironment(selectedEnvironment);
    setShareLink("");
    setShareNotice("");
    update({ environment: environment[0] });
  }

  function toggleFavorite(id: Environment[0]) {
    setPreferences((current) => ({
      ...current,
      favorites: current.favorites.includes(id)
        ? current.favorites.filter((favorite) => favorite !== id)
        : [...current.favorites, id],
    }));
  }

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
        stopSound();
        setNotice("");
      }
    };
    window.addEventListener("storage", resetFromTab);
    return () => window.removeEventListener("storage", resetFromTab);
  }, [stopSound]);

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

  useEffect(
    () => () => {
      mixer.current?.close();
      stopTonePreview();
    },
    [stopTonePreview],
  );

  useEffect(() => {
    if (mixing)
      mixer.current?.setLevels(
        preferences.levels,
        preferences.mute ? 0 : preferences.volume,
      );
  }, [mixing, preferences.levels, preferences.mute, preferences.volume]);

  useEffect(() => {
    if (mixing) mixer.current?.setMetronome(preferences.metronome);
  }, [mixing, preferences.metronome]);

  const [wisdomDate, setWisdomDate] = useState(() => new Date());
  useEffect(() => {
    if (!visible || !wisdom?.enabled || !wisdom.inFocus) return;
    const updateDate = () => setWisdomDate(new Date());
    updateDate();
    const timer = window.setInterval(updateDate, 60_000);
    document.addEventListener("visibilitychange", updateDate);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", updateDate);
    };
  }, [visible, wisdom?.enabled, wisdom?.inFocus]);
  const focusWisdom =
    wisdom?.enabled && wisdom.inFocus
      ? quoteForDay(wisdomDate, wisdom.categories)
      : undefined;

  useEffect(() => {
    if (!isDue(timer, now) || finalized.current === timer.id) return;
    finalized.current = timer.id;
    stopSound(visible && !preferences.mute ? preferences.chimeVolume : 0);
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
    if (!visible) onHiddenCompletion?.(title);
    setPreferences((current) =>
      current.timer.id === timer.id
        ? {
            ...current,
            timer: complete(timer, endTime),
            workCompleted:
              timer.mode === "pomodoro" && timer.phase === "work"
                ? current.workCompleted + 1
                : current.workCompleted,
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
  }, [
    now,
    timer,
    notifications,
    stopSound,
    visible,
    preferences.mute,
    preferences.chimeVolume,
    onHiddenCompletion,
  ]);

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
    stopSound();
    setDurationDraft(null);
    setNotice("");
    update({
      timer: newTimer(
        mode,
        "work",
        mode === "timer"
          ? (preferences.countdown ?? preferences.work)
          : preferences.work,
      ),
    });
  }

  function applyPreset(preset: (typeof presets)[number]) {
    setNotice("");
    const [, category, work] = preset;
    update({
      category,
      ...(timer.mode === "pomodoro" ? { work } : { countdown: work }),
      timer: newTimer(
        timer.mode === "clock" ? "timer" : timer.mode,
        "work",
        work,
      ),
    });
  }

  function openDuration() {
    const seconds = Math.round(timer.limitMs / 1000);
    setDurationError("");
    setDurationDraft(
      [
        Math.floor(seconds / 3600),
        Math.floor(seconds / 60) % 60,
        seconds % 60,
      ].map(String),
    );
  }

  function changeDuration(
    field: "work" | "rest" | "longRest" | "countdown",
    minutes: number,
  ) {
    const rebuild =
      timer.mode === "pomodoro"
        ? timer.phase === "work"
          ? field === "work"
          : field === (isLongBreak ? "longRest" : "rest")
        : timer.mode === "timer" && field === "countdown";
    update({
      [field]: minutes,
      ...(rebuild && { timer: newTimer(timer.mode, timer.phase, minutes) }),
    });
  }

  function handlePrimary() {
    setDurationDraft(null);
    const instant = Date.now();
    setNow(instant);
    if (isDue(timer, instant)) return;
    if (active) {
      stopSound();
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
        ? newTimer(timer.mode, timer.phase, timer.limitMs / 60_000)
        : timer;
    update({ timer: start(current, instant, draft) });
    if (!mixer.current && (hasSound || preferences.chimeVolume > 0))
      void startSound(hasSound);
    setNotice("");
  }

  function saveStopwatch() {
    const instant = Date.now();
    const durationMs = elapsed(timer, instant);
    if (!timer.draft || durationMs < 1000 || finalized.current === timer.id)
      return;
    finalized.current = timer.id;
    stopSound(preferences.mute ? 0 : preferences.chimeVolume);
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
    stopSound();
    const phase = timer.phase === "work" ? "break" : "work";
    update({
      timer: newTimer(
        timer.mode,
        phase,
        phase === "work"
          ? preferences.work
          : isLongBreak
            ? preferences.longRest
            : preferences.rest,
      ),
    });
    setNotice(phase === "work" ? "Work interval ready" : "Break ready");
  }

  async function toggleFullscreen() {
    try {
      if (full) {
        await document.exitFullscreen();
      } else if (fullscreenFallback) {
        setFullscreenFallback(false);
      } else if (
        studio.current?.requestFullscreen &&
        document.fullscreenEnabled
      ) {
        await studio.current.requestFullscreen();
      } else {
        setFullscreenFallback(true);
      }
    } catch {
      if (!full) setFullscreenFallback(true);
      else setNotice("Fullscreen could not be closed.");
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

  async function startSound(playLayers: boolean) {
    if (!visible || soundBusy) return;
    setSoundBusy(true);
    setAudioNotice("");
    stopTonePreview();
    finishingMixer.current?.close();
    const current = mixer.current ?? new AmbientMixer();
    mixer.current = current;
    try {
      await current.connect();
      if (mixer.current === current) setMixing(playLayers);
    } catch {
      if (mixer.current === current) {
        mixer.current = null;
        setAudioNotice("Audio could not start. Use Play audio to try again.");
        setSoundBusy(false);
      }
    } finally {
      if (mixer.current === current) setSoundBusy(false);
    }
  }

  function toggleSound() {
    if (mixing) stopSound();
    else void startSound(true);
  }

  async function previewCompletion() {
    if (preferences.mute || preferences.chimeVolume === 0) return;
    stopTonePreview();
    const preview = new AmbientMixer();
    tonePreview.current = preview;
    try {
      await preview.connect();
      if (tonePreview.current === preview)
        preview.finish(preferences.chimeVolume);
    } catch {
      if (tonePreview.current === preview)
        setNotice("Completion sound could not play.");
    }
  }

  async function playTonePreview() {
    if (mixing || preferences.mute) return;
    stopTonePreview();
    const preview = new AmbientMixer();
    tonePreview.current = preview;
    try {
      await preview.connect();
      if (tonePreview.current !== preview) return;
      preview.setLevels(silent, preferences.volume);
      preview.setMetronome(preferences.metronome);
      previewTimeout.current = window.setTimeout(
        stopTonePreview,
        Math.ceil(120_000 / preferences.metronome.bpm) + 80,
      );
    } catch {
      if (tonePreview.current === preview) {
        stopTonePreview();
        setAudioNotice("The tone preview could not start.");
      }
    }
  }

  async function exportEnvironment() {
    try {
      await downloadShareCard({
        eyebrow: "Focus environment",
        title: selectedEnvironment[1],
        detail: "Focus Studio",
        artwork: selectedEnvironment[0],
        format,
      });
    } catch {
      setShareNotice("The scene card could not be downloaded.");
    }
  }

  function handleSceneKey(event: KeyboardEvent<HTMLElement>) {
    if (panel) return;
    if (event.key === "Escape" && (minimal || fullscreenFallback)) {
      setMinimal(false);
      setFullscreenFallback(false);
      return;
    }
    if (
      event.target === event.currentTarget &&
      event.code === "Space" &&
      timer.mode !== "clock"
    ) {
      event.preventDefault();
      handlePrimary();
    }
  }

  async function shareEnvironment() {
    const url = configurationUrl("/", "environment", selectedEnvironment[0]);
    setShareLink(url);
    try {
      await copyShareLink(url);
      setShareNotice("Environment link copied");
    } catch {
      setShareNotice("Select the environment link to copy it.");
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
      <h1 className="lc-focus-visually-hidden">Focus Studio</h1>
      <section
        ref={studio}
        className={`lc-focus-scene${immersive ? " lc-focus-immersive" : ""}`}
        aria-label="Focus timer"
        aria-keyshortcuts={timer.mode !== "clock" ? "Space Escape" : "Escape"}
        tabIndex={0}
        data-scene={selectedEnvironment[0]}
        data-timer-font={preferences.timerFont}
        data-timer-size={preferences.timerSize}
        data-presentation={
          full || fullscreenFallback
            ? "fullscreen"
            : minimal
              ? "minimal"
              : "workspace"
        }
        onKeyDown={handleSceneKey}
        onPointerMove={(event) => {
          if (event.pointerType === "mouse" && active && autoHide)
            armAutoHide();
        }}
        onFocus={(event) => {
          if (!(
            event.target instanceof HTMLElement &&
            event.target.classList.contains("lc-focus-reveal")
          ))
            armAutoHide();
        }}
        style={
          {
            "--scene-color": selectedEnvironment[2],
            "--scene-dim": preferences.dim / 100,
            "--timer-scale": preferences.timerScale / 100,
          } as CSSProperties
        }
      >
        {visible &&
          previousEnvironment &&
          previousEnvironment[0] !== selectedEnvironment[0] && (
            <ScenePicture environment={previousEnvironment} previous />
          )}
        {visible && (
          <ScenePicture
            key={selectedEnvironment[0]}
            environment={selectedEnvironment}
            ready={
              !previousEnvironment ||
              loadedEnvironment === selectedEnvironment[0]
            }
            motion={preferences.motion}
            onLoad={() => setLoadedEnvironment(selectedEnvironment[0])}
          />
        )}
        <div className="lc-focus-scene-head">
          <button
            className="lc-focus-scene-name"
            type="button"
            aria-label={`${selectedEnvironment[1]} · Browse environments`}
            aria-haspopup="dialog"
            onClick={(event) => showPanel("environments", event.currentTarget)}
            hidden={controlsHidden}
          >
            <Image size={16} aria-hidden="true" />
            {selectedEnvironment[1]}
          </button>
          <div className="lc-focus-icons">
            <button
              type="button"
              onClick={() => {
                setMinimal(!minimal);
                setQuiet(false);
              }}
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
              aria-pressed={full || fullscreenFallback}
              aria-label={
                full || fullscreenFallback
                  ? "Exit fullscreen"
                  : "Enter fullscreen"
              }
              title={
                full || fullscreenFallback ? "Exit fullscreen" : "Fullscreen"
              }
            >
              {full || fullscreenFallback ? (
                <Minimize size={18} aria-hidden="true" />
              ) : (
                <Maximize size={18} aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
        <div className="lc-focus-center">
          <div className="lc-focus-modebar">
            <div
              className="lc-focus-modes"
              role="group"
              aria-label="Timer mode"
              hidden={controlsHidden}
            >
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
          </div>
          {timer.limitMs > 0 && timer.status === "idle" && (
            <button
              type="button"
              className="lc-duration-digits"
              aria-label="Edit duration"
              onClick={openDuration}
            >
              <span
                className="lc-focus-timer"
                data-long={display.length > 5}
                role="timer"
                aria-label="Session time"
              >
                {display}
              </span>
              <span className="lc-duration-affordance">Edit duration</span>
            </button>
          )}
          {!(timer.limitMs > 0 && timer.status === "idle") && (
            <div
              className="lc-focus-timer"
              data-long={timer.mode !== "clock" && display.length > 5}
              role="timer"
              aria-label={
                timer.mode === "clock" ? "Local time" : "Session time"
              }
            >
              {display}
            </div>
          )}
          {timer.limitMs > 0 &&
            timer.status === "idle" &&
            !controlsHidden &&
            !durationDraft && (
              <div
                className="lc-duration-presets"
                aria-label="Quick durations"
                role="group"
              >
                {[5, 15, 25, 45, 60, 90].map((minutes) => (
                  <button
                    className="lc-focus-secondary"
                    type="button"
                    key={minutes}
                    onClick={() => changeDuration(durationField, minutes)}
                  >
                    {minutes} min
                  </button>
                ))}
              </div>
            )}
          {durationDraft && !locked && timer.limitMs > 0 && (
            <form
              className="lc-duration-editor"
              onSubmit={(event) => {
                event.preventDefault();
                const [hours, minutes, seconds] = durationDraft.map(Number);
                const total = hours * 3600 + minutes * 60 + seconds;
                if (
                  !durationDraft.every((value) => /^\d+$/.test(value)) ||
                  minutes > 59 ||
                  seconds > 59 ||
                  total < 1 ||
                  total > 10800
                ) {
                  setDurationError(
                    "Enter a duration from 1 second to 3 hours.",
                  );
                  return;
                }
                changeDuration(durationField, total / 60);
                setDurationDraft(null);
              }}
            >
              <div className="lc-duration-fields">
                {["Hours", "Minutes", "Seconds"].map((label, index) => (
                  <label key={label}>
                    {label}
                    <input
                      autoFocus={index === 0}
                      inputMode="numeric"
                      pattern="[0-9]+"
                      maxLength={2}
                      value={durationDraft[index]}
                      onChange={(event) =>
                        setDurationDraft(
                          durationDraft.map((value, position) =>
                            position === index ? event.target.value : value,
                          ),
                        )
                      }
                    />
                  </label>
                ))}
              </div>
              {durationError && <p role="alert">{durationError}</p>}
              <div className="lc-duration-presets">
                <button type="submit">Set duration</button>
                <button type="button" onClick={() => setDurationDraft(null)}>
                  Cancel
                </button>
              </div>
            </form>
          )}
          <p className="lc-focus-timer-label">{displayLabel}</p>
          {timer.mode === "clock" && !controlsHidden && (
            <p className="lc-focus-clock-date">{fullDateFormat.format(now)}</p>
          )}
          {!controlsHidden && !active && focusWisdom && (
            <figure className="lc-focus-wisdom">
              <blockquote>{focusWisdom.text}</blockquote>
              <figcaption>{focusWisdom.source}</figcaption>
            </figure>
          )}
          {timer.status === "complete" && dismissedCompletion !== timer.id && (
            <div className="lc-focus-completion">
              <strong>
                {timer.phase === "break"
                  ? "Break complete"
                  : "Time well spent."}
              </strong>
              <p>
                {timer.phase === "break"
                  ? "Take that fresh start into your next session."
                  : `You focused for ${formatTimer(timer.elapsedMs, false)}.`}
              </p>
              <div className="lc-focus-actions">
                {timer.phase === "work" && (
                  <button
                    type="button"
                    className="lc-focus-secondary"
                    onClick={changePhase}
                  >
                    Prepare break
                  </button>
                )}
                <button
                  type="button"
                  className="lc-focus-secondary"
                  onClick={() => selectMode(timer.mode)}
                >
                  {timer.phase === "break"
                    ? "Prepare work"
                    : "Prepare another session"}
                </button>
                <button
                  type="button"
                  className="lc-focus-secondary"
                  onClick={() => setDismissedCompletion(timer.id)}
                >
                  Finish for now
                </button>
              </div>
            </div>
          )}
          {timer.mode !== "clock" &&
            (timer.status !== "complete" ||
              dismissedCompletion === timer.id) && (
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
        {!controlsHidden && (preferences.intention || linkedGoal) && (
          <p className="lc-focus-scene-intention">
            {timer.draft?.intention ??
              (preferences.intention || linkedGoal?.title)}
          </p>
        )}
        <div
          className="lc-focus-live"
          hidden={!notice && !storageIssue && !sessionSaveFailed}
        >
          <span role="status">
            {notice}
            {storageIssue &&
              " Timer settings could not be saved on this device."}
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
        <div className="lc-focus-tools">
          {!minimal && controlsHidden && (
            <button
              className="lc-focus-reveal"
              type="button"
              onClick={restoreSecondaryControls}
            >
              Show controls
            </button>
          )}
          <div
            className="lc-focus-dock"
            role="group"
            aria-label="Focus tools"
            hidden={controlsHidden}
          >
            {panels.map(([key, label, Icon]) => (
              <button
                key={key}
                type="button"
                aria-label={label}
                aria-haspopup="dialog"
                className={
                  key === "sounds" && audioPlaying
                    ? "lc-focus-audio-on"
                    : undefined
                }
                onClick={(event) => showPanel(key, event.currentTarget)}
              >
                <Icon size={20} strokeWidth={1.7} aria-hidden="true" />
                <span aria-hidden="true">
                  {key === "sounds"
                    ? "Sounds"
                    : key === "session"
                      ? "Session"
                      : key === "history"
                        ? "History"
                        : label}
                </span>
              </button>
            ))}
          </div>
        </div>
        <dialog
          ref={dialog}
          className={`lc-focus-dialog${panel === "environments" ? " lc-focus-dialog-wide" : ""}`}
          aria-labelledby="lc-focus-panel-title"
          onCancel={(event) => {
            event.preventDefault();
            closePanel();
          }}
          onClick={(event) => {
            if (event.target === event.currentTarget) closePanel();
          }}
        >
          <div className="lc-focus-dialog-content">
            <header className="lc-focus-dialog-head">
              <h2 id="lc-focus-panel-title" tabIndex={-1} ref={panelHeading}>
                {panels.find(([name]) => name === panel)?.[1]}
              </h2>
              <button
                className="lc-focus-close"
                type="button"
                aria-label="Close panel"
                onClick={closePanel}
              >
                <X size={20} aria-hidden="true" />
              </button>
            </header>
            <div className="lc-focus-dialog-body">
              {panel === "environments" && (
                <div>
                  <div className="lc-focus-environment-actions">
                    <button
                      className="lc-focus-secondary"
                      type="button"
                      aria-pressed={favoriteScenesOnly}
                      onClick={() => setFavoriteScenesOnly(!favoriteScenesOnly)}
                    >
                      <Heart size={16} aria-hidden="true" /> Favorites
                    </button>
                    <button
                      className="lc-focus-secondary"
                      type="button"
                      onClick={() =>
                        update({
                          levels: {
                            ...silent,
                            ...sceneMixes[selectedEnvironment[0]],
                          },
                          mute: false,
                        })
                      }
                    >
                      Use matching mix
                    </button>
                  </div>
                  <label className="lc-focus-dim">
                    Background dimming{" "}
                    <input
                      type="range"
                      min="0"
                      max="65"
                      value={preferences.dim}
                      onChange={(event) =>
                        update({ dim: Number(event.target.value) })
                      }
                    />
                  </label>
                  {favoriteScenesOnly && preferences.favorites.length === 0 && (
                    <p className="lc-focus-empty">
                      Favorite a scene to find it here.
                    </p>
                  )}
                  <div className="lc-focus-env-grid">
                    {environments
                      .filter(
                        ([key]) =>
                          !favoriteScenesOnly ||
                          preferences.favorites.includes(key),
                      )
                      .map((environment) => {
                        const [key, title, color, type] = environment;
                        const favorite = preferences.favorites.includes(key);
                        const selected = key === selectedEnvironment[0];
                        return (
                          <div key={key} className="lc-focus-env-item">
                            <button
                              type="button"
                              className="lc-focus-env"
                              aria-pressed={selected}
                              onClick={() => selectEnvironment(environment)}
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
                                  width="320"
                                  height="180"
                                />
                                {selected && (
                                  <span
                                    className="lc-focus-selection"
                                    aria-hidden="true"
                                  >
                                    <Check size={14} />
                                  </span>
                                )}
                              </span>
                              <span className="lc-focus-env-name">{title}</span>
                              <span className="lc-focus-env-type">{type}</span>
                            </button>
                            <button
                              className="lc-focus-favorite"
                              type="button"
                              aria-label={`Favorite ${title}`}
                              aria-pressed={favorite}
                              onClick={() => toggleFavorite(key)}
                            >
                              <Heart
                                size={18}
                                fill={favorite ? "currentColor" : "none"}
                                aria-hidden="true"
                              />
                            </button>
                          </div>
                        );
                      })}
                  </div>
                  <div className="lc-focus-share-actions">
                    <ShareFormatSelect value={format} onChange={setFormat} />
                    <button
                      className="lc-focus-secondary"
                      type="button"
                      onClick={() => void exportEnvironment()}
                    >
                      Download scene
                    </button>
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
                  {shareNotice && (
                    <p className="lc-focus-audio-notice" role="status">
                      {shareNotice}
                    </p>
                  )}
                </div>
              )}

              {panel === "sounds" && (
                <div>
                  <div className="lc-focus-sound-top">
                    <p>
                      {audioPlaying
                        ? "Audio playing"
                        : mixing
                          ? "Audio silent"
                          : "Audio off"}
                    </p>
                    <button
                      type="button"
                      className="lc-focus-secondary lc-focus-strong"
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
                  <p className="lc-focus-audio-notice">
                    {locked
                      ? "Audio follows this focus session."
                      : "Listen here without starting a timer."}
                  </p>
                  {!audioNotice &&
                    mixing &&
                    (preferences.mute ||
                      preferences.volume === 0 ||
                      !hasSound) && (
                      <p className="lc-focus-audio-notice" role="status">
                        Audio is silent. Check mute, master volume, and the
                        individual sound levels.
                      </p>
                    )}
                  <div
                    className="lc-focus-chips"
                    role="group"
                    aria-label="Sound presets"
                  >
                    {soundPresets.map(([label, levels]) => (
                      <button
                        type="button"
                        key={label}
                        onClick={() =>
                          update({
                            levels: { ...silent, ...levels },
                            mute: false,
                          })
                        }
                      >
                        {label}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() =>
                        update({
                          levels: {
                            ...silent,
                            ...sceneMixes[selectedEnvironment[0]],
                          },
                          mute: false,
                        })
                      }
                    >
                      Match scene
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
                        <label
                          key={key}
                          data-active={preferences.levels[key] > 0}
                        >
                          <Icon
                            aria-hidden="true"
                            size={18}
                            strokeWidth={1.7}
                          />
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
                  <MetronomeControls
                    value={preferences.metronome}
                    change={(metronome) => update({ metronome })}
                    preview={() => void playTonePreview()}
                    previewDisabled={mixing || preferences.mute || soundBusy}
                  />
                </div>
              )}

              {panel === "session" && (
                <div>
                  {locked && (
                    <p className="lc-focus-lock-note">
                      Timer details can be changed after the session ends or is
                      reset.
                    </p>
                  )}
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
                          key={preferences.work + (preferences.countdown ?? 0)}
                          defaultValue={
                            timer.mode === "timer"
                              ? (preferences.countdown ?? preferences.work)
                              : preferences.work
                          }
                          onBlur={(event) => {
                            const field =
                              timer.mode === "timer" ? "countdown" : "work";
                            const previous =
                              preferences[field] ?? preferences.work;
                            const value = duration(
                              event.target.value,
                              previous,
                            );
                            event.target.value = String(value);
                            if (value !== previous)
                              changeDuration(field, value);
                          }}
                          onKeyDown={(event) => {
                            if (event.key === "Enter")
                              event.currentTarget.blur();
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
                            if (event.key === "Enter")
                              event.currentTarget.blur();
                          }}
                        />
                      </label>
                    </div>
                    {timer.mode === "pomodoro" && (
                      <div className="lc-focus-form-row">
                        <label>
                          Long break minutes
                          <input
                            type="number"
                            min="1"
                            max="180"
                            defaultValue={preferences.longRest}
                            onBlur={(event) =>
                              changeDuration(
                                "longRest",
                                duration(
                                  event.target.value,
                                  preferences.longRest,
                                ),
                              )
                            }
                          />
                        </label>
                        <label>
                          Focus sessions before a long break
                          <input
                            type="number"
                            min="2"
                            max="12"
                            defaultValue={preferences.workPerLongRest}
                            onBlur={(event) => {
                              const next = event.target.valueAsNumber;
                              if (
                                Number.isInteger(next) &&
                                next >= 2 &&
                                next <= 12
                              )
                                update({ workPerLongRest: next });
                              else
                                event.target.value = String(
                                  preferences.workPerLongRest,
                                );
                            }}
                          />
                        </label>
                      </div>
                    )}
                    <label>
                      Intention{" "}
                      <input
                        type="text"
                        value={preferences.intention}
                        maxLength={100}
                        onChange={(event) =>
                          update({ intention: event.target.value })
                        }
                        placeholder="What will you focus on?"
                      />
                    </label>
                    <label>
                      Category{" "}
                      <select
                        value={preferences.category}
                        onChange={(event) =>
                          update({ category: event.target.value })
                        }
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
                          onChange={(event) =>
                            setCustomCategory(event.target.value)
                          }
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
                        onChange={(event) =>
                          update({ goalId: event.target.value })
                        }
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
                  <label>
                    Completion chime volume
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={preferences.chimeVolume}
                      onChange={(event) =>
                        update({ chimeVolume: event.target.valueAsNumber })
                      }
                    />
                  </label>
                  <button
                    type="button"
                    className="lc-focus-secondary"
                    onClick={() => void previewCompletion()}
                    disabled={preferences.mute || !preferences.chimeVolume}
                  >
                    Preview completion sound
                  </button>
                  <button
                    type="button"
                    className="lc-focus-secondary lc-focus-notify"
                    disabled={notifications}
                    onClick={() => void enableNotifications()}
                  >
                    {notifications
                      ? "Notifications enabled"
                      : "Enable notifications"}
                  </button>
                  <fieldset className="lc-focus-settings lc-focus-appearance">
                    <legend>Appearance</legend>
                    <label>
                      Timer typography
                      <select
                        value={preferences.timerFont}
                        onChange={(event) =>
                          update({
                            timerFont: event.target
                              .value as Preferences["timerFont"],
                          })
                        }
                      >
                        {timerFonts.map(([key, name]) => (
                          <option key={key} value={key}>
                            {name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Timer size
                      <select
                        value={preferences.timerSize}
                        onChange={(event) =>
                          update({
                            timerSize: event.target
                              .value as Preferences["timerSize"],
                          })
                        }
                      >
                        {timerSizes.map((size) => (
                          <option key={size}>{size}</option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Fine tune timer size
                      <input
                        type="range"
                        min="80"
                        max="115"
                        value={preferences.timerScale}
                        onChange={(event) =>
                          update({ timerScale: event.target.valueAsNumber })
                        }
                      />
                    </label>
                    <label className="lc-focus-checkbox">
                      <input
                        type="checkbox"
                        checked={preferences.autoHide}
                        onChange={(event) =>
                          update({ autoHide: event.target.checked })
                        }
                      />
                      Hide secondary controls during a session
                    </label>
                    <label className="lc-focus-checkbox">
                      <input
                        type="checkbox"
                        checked={preferences.motion}
                        onChange={(event) =>
                          update({ motion: event.target.checked })
                        }
                      />
                      Gentle scene motion in Misty Forest and Ocean Escape
                    </label>
                  </fieldset>
                </div>
              )}

              {panel === "history" && (
                <div className="lc-focus-history">
                  {sessions.length > 0 && (
                    <div className="lc-focus-history-toolbar">
                      <ShareFormatSelect value={format} onChange={setFormat} />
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
                  )}
                  {shareNotice && (
                    <p className="lc-focus-audio-notice" role="status">
                      {shareNotice}
                    </p>
                  )}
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
                              <time
                                dateTime={new Date(
                                  item.completedAt,
                                ).toISOString()}
                              >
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
                                        detail: item.category,
                                        metric: formatTimer(
                                          item.durationMs,
                                          false,
                                        ),
                                        artwork: selectedEnvironment[0],
                                        format,
                                      }),
                                    )
                                    .catch(() =>
                                      setShareNotice(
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
                </div>
              )}
            </div>
          </div>
        </dialog>
      </section>
    </div>
  );
}

function ScenePicture({
  environment,
  previous = false,
  ready = true,
  motion = false,
  onLoad,
}: {
  environment: Environment;
  previous?: boolean;
  ready?: boolean;
  motion?: boolean;
  onLoad?: () => void;
}) {
  const [id] = environment;
  const sizes = sceneSizes[id];
  return (
    <picture
      className="lc-focus-picture"
      data-previous={previous}
      data-ready={ready}
      data-motion={motion && (id === "misty-forest" || id === "ocean-escape")}
    >
      <source
        media="(max-aspect-ratio: 4/5)"
        srcSet={`/environments/${id}-compact.webp ${sizes.compact}w, /environments/${id}-portrait.webp ${sizes.portrait}w`}
        sizes="max(100vw, 56vh)"
      />
      <img
        src={`/environments/${id}-medium.webp`}
        srcSet={`/environments/${id}-medium.webp ${sizes.medium}w, /environments/${id}.webp ${sizes.wide}w`}
        sizes={`max(100vw, ${Math.ceil((sizes.wide / sizes.height) * 100)}vh)`}
        alt=""
        onLoad={onLoad}
        fetchPriority={previous ? "low" : "high"}
        decoding="async"
      />
    </picture>
  );
}
