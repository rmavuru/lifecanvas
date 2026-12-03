import { focusStorageKey, generationKey, readLocal } from "./local-preferences";
import {
  advanceCycle,
  defaultCycleOptions,
  type Cycle,
  type CycleOptions,
} from "./pomodoro";
import { SessionHistory } from "./SessionHistory";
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
import { flushSync } from "react-dom";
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
const FOCUS_STORAGE_KEY = focusStorageKey;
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
  cycleOptions: CycleOptions;
  cycle?: Cycle;
  endedEarly?: boolean;
  rest: number;
  categories: string[];
  category: string;
  intention: string;
  goalId: string;
  guidedGoalId?: string;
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
  ambientRequested?: boolean;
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
    cycleOptions: defaultCycleOptions,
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
    autoHide: true,
    chimeVolume: 45,
    dim: 20,
    metronome: defaultMetronome,
  };
}

export function portableFocus(input: unknown) {
  if (!input || typeof input !== "object")
    throw new Error("Invalid Focus preferences.");
  const value = input as Partial<Preferences> & { mode?: Mode };
  const defaults = defaultPreferences();
  const number = (
    candidate: unknown,
    min: number,
    max: number,
    fallback: number,
  ) => {
    if (candidate === undefined) return fallback;
    if (
      typeof candidate !== "number" ||
      !Number.isFinite(candidate) ||
      candidate < min ||
      candidate > max
    )
      throw new Error("Invalid Focus preference value.");
    return candidate;
  };
  const flag = (candidate: unknown, fallback: boolean) => {
    if (candidate === undefined) return fallback;
    if (typeof candidate !== "boolean")
      throw new Error("Invalid Focus preference flag.");
    return candidate;
  };
  const mode = value.mode ?? defaults.timer.mode;
  if (!modes.includes(mode)) throw new Error("Invalid Focus mode.");
  const levels = { ...defaults.levels };
  for (const [key] of sounds)
    levels[key] = number(value.levels?.[key], 0, 100, levels[key]);
  const environment = value.environment ?? defaults.environment;
  if (!environments.some(([key]) => key === environment))
    throw new Error("Invalid Focus environment.");
  const work = number(value.work, 1 / 60, 180, defaults.work);
  return {
    mode,
    work,
    environment,
    levels,
    countdown: number(value.countdown, 1 / 60, 180, 25),
    rest: number(value.rest, 1 / 60, 180, defaults.rest),
    longRest: number(value.longRest, 1 / 60, 180, defaults.longRest),
    workPerLongRest: Math.round(
      number(value.workPerLongRest, 1, 12, defaults.workPerLongRest),
    ),
    cycleOptions: {
      startBreaks: flag(value.cycleOptions?.startBreaks, true),
      startFocus: flag(value.cycleOptions?.startFocus, false),
      repeat: flag(value.cycleOptions?.repeat, false),
      sound: flag(value.cycleOptions?.sound, true),
    },
    volume: number(value.volume, 0, 100, defaults.volume),
    chimeVolume: number(value.chimeVolume, 0, 100, defaults.chimeVolume),
    mute: flag(value.mute, defaults.mute),
    motion: flag(value.motion, defaults.motion),
    autoHide: flag(value.autoHide, defaults.autoHide),
    dim: number(value.dim, 0, 65, defaults.dim),
    timerScale: number(value.timerScale, 80, 115, defaults.timerScale),
    timerFont:
      timerFonts.find(([key]) => key === value.timerFont)?.[0] ??
      defaults.timerFont,
    timerSize:
      timerSizes.find((key) => key === value.timerSize) ?? defaults.timerSize,
    metronome: normalizeMetronome(value.metronome),
    favorites: environments
      .filter(
        ([key]) =>
          Array.isArray(value.favorites) && value.favorites.includes(key),
      )
      .map(([key]) => key),
  };
}

export function exportFocus(generation: string) {
  const stored = storagePreferences(generation);
  return portableFocus({ ...stored, mode: stored.timer.mode });
}

export function idleFocusBackup(
  value: ReturnType<typeof portableFocus>,
  generation: string,
) {
  return {
    ...defaultPreferences(),
    ...value,
    generation,
    timer: newTimer(
      value.mode,
      "work",
      value.mode === "timer" ? value.countdown : value.work,
    ),
  };
}

function storagePreferences(generation: string): Preferences {
  const defaults = defaultPreferences();
  try {
    const value = JSON.parse(
      localStorage.getItem(FOCUS_STORAGE_KEY) || "null",
    ) as (Preferences & { generation?: string }) | null;
    if (
      !value ||
      (value.generation ?? "") !== generation ||
      !value.timer ||
      !modes.includes(value.timer.mode)
    )
      return defaults;
    return {
      ...defaults,
      ...value,
      cycleOptions: { ...defaultCycleOptions, ...value.cycleOptions },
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

function initialPreferences(generation: string): Preferences {
  const stored = storagePreferences(generation);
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
    stored.timer.status !== "paused" &&
    !(stored.cycle && !stored.cycle.outcome);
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
export function Focus({
  generation,
  sessions,
  goals,
  onSession,
  onChangeSession,
  onHiddenCompletion,
  onImmersiveChange,
  goalRequest,
  visible = true,
  wisdom,
}: {
  generation: string;
  sessions: FocusRecord[];
  goals: Goal[];
  onChangeSession: (
    id: string,
    replacement: FocusRecord | null,
  ) => Promise<boolean>;
  onSession: (session: FocusRecord) => Promise<boolean>;
  onHiddenCompletion?: (title: string) => void;
  onImmersiveChange?: (immersive: boolean) => void;
  goalRequest?: { id?: string; key: number; minutes?: number };
  visible?: boolean;
  wisdom?: WisdomSettings;
}) {
  const [preferences, setPreferences] = useState(() =>
    initialPreferences(generation),
  );
  const initialFocus = useRef(preferences);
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
  const studio = useRef<HTMLElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const panelHeading = useRef<HTMLHeadingElement>(null);
  const panelTrigger = useRef<HTMLButtonElement | null>(null);
  const quietTimeout = useRef<number | undefined>(undefined);
  const keyboardNavigation = useRef(false);
  const handledGoal = useRef<number | undefined>(undefined);
  const [previousEnvironment, setPreviousEnvironment] = useState<Environment>();
  const [loadedEnvironment, setLoadedEnvironment] = useState<Environment[0]>();
  const [favoriteScenesOnly, setFavoriteScenesOnly] = useState(false);
  const [format, setFormat] = useState<ShareFormat>("square");
  const [shareNotice, setShareNotice] = useState("");
  const mixer = useRef<AmbientMixer | null>(null);
  const [audioRecovery, setAudioRecovery] = useState(false);
  const recoveringTimer = useRef(preferences.timer.id);
  const recoveryAttempted = useRef(false);
  const connecting = useRef(false);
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
      connecting.current = false;
      setAudioRecovery(false);
      finishingMixer.current?.close();
      finishingMixer.current = volume > 0 ? current : null;
      if (volume > 0) current?.finish(volume);
      else current?.close();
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
  const cycle = preferences.cycle;
  const cycleActive = !!cycle && !cycle.outcome;
  const locked = active || timer.status === "paused" || cycleActive;
  const isLongBreak = !!cycle && cycle.round === cycle.rounds;
  const durationField =
    timer.mode === "timer"
      ? "countdown"
      : timer.phase === "work"
        ? "work"
        : isLongBreak
          ? "longRest"
          : "rest";

  const immersive = minimal || fullscreenFallback;
  const immersivePresentation = immersive || full;
  const autoHide = immersivePresentation || preferences.autoHide;
  const canAutoHide = visible && active && autoHide && !panel;
  const controlsHidden =
    (minimal && timer.status === "idle") || (quiet && canAutoHide);
  const hasSound =
    Object.values(preferences.levels).some(Boolean) ||
    (preferences.metronome.enabled && preferences.metronome.volume > 0);
  const currentAmbientRequested = preferences.ambientRequested;
  const audioPlaying =
    mixing &&
    !audioRecovery &&
    !preferences.mute &&
    preferences.volume > 0 &&
    hasSound;
  const selectedGoalId = cycleActive
    ? cycle?.draft.goalId
    : (preferences.guidedGoalId ?? preferences.goalId);
  const linkedGoal = goals.find(
    ({ id }) => id === (timer.draft ? timer.draft.goalId : selectedGoalId),
  );

  useEffect(() => {
    onImmersiveChange?.(visible && (immersive || full));
  }, [visible, immersive, full, onImmersiveChange]);

  useEffect(() => {
    if (visible) return;
    stopTonePreview();
    dialog.current?.close();
    panelTrigger.current = null;
    setPanel(null);
    setMinimal(false);
    setFullscreenFallback(false);
    setPreviousEnvironment(undefined);
    if (document.fullscreenElement === studio.current) {
      void document.exitFullscreen().catch(() => undefined);
    }
  }, [visible, stopTonePreview]);

  useEffect(() => {
    if (!visible && !active && !cycleActive && mixer.current) stopSound();
  }, [visible, active, cycleActive, stopSound]);

  useEffect(() => {
    if (!visible || !panel || !dialog.current) return;
    if (!dialog.current.open) dialog.current.showModal();
    panelHeading.current?.focus();
  }, [panel, visible]);

  useEffect(() => {
    if (!goalRequest || goalRequest.key === handledGoal.current) return;
    handledGoal.current = goalRequest.key;
    const goal = goals.find(({ id }) => id === goalRequest.id);
    if (locked) {
      if (goalRequest.id)
        setNotice(
          "Finish or reset the current session before starting another goal.",
        );
      return;
    }
    setNow(Date.now());
    setNotice("");

    setPreferences((current) => ({
      ...current,
      ambientRequested: undefined,
      guidedGoalId: goal?.id,
      goalId: "",
      cycle: undefined,
      endedEarly: false,
      timer: newTimer(
        "timer",
        "work",
        goalRequest.minutes ??
          goal?.routine?.minutes ??
          current.countdown ??
          current.work,
      ),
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
    if (canAutoHide) {
      quietTimeout.current = window.setTimeout(() => {
        if (
          !keyboardNavigation.current ||
          !studio.current?.querySelector("button:focus-visible")
        ) {
          setQuiet(true);
        }
      }, 3000);
    }
  }, [canAutoHide]);

  useEffect(() => {
    armAutoHide();
    return () => window.clearTimeout(quietTimeout.current);
  }, [armAutoHide, full, minimal, fullscreenFallback]);

  const hideRunningControls = useCallback(() => {
    if (!canAutoHide) return;
    window.clearTimeout(quietTimeout.current);
    setQuiet(true);
  }, [canAutoHide]);

  useEffect(() => {
    if (!visible) return;
    const onVisibility = () => {
      if (document.hidden) hideRunningControls();
    };
    const onViewportExit = (event: PointerEvent) => {
      if (event.pointerType === "mouse" && event.relatedTarget === null) {
        hideRunningControls();
      }
    };
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key !== "Tab") return;
      keyboardNavigation.current = true;
      if (
        !canAutoHide ||
        !(event.target instanceof Node) ||
        !studio.current?.contains(event.target)
      ) {
        return;
      }
      if (studio.current.dataset.controlsQuiet) {
        // Expose the controls before the browser chooses the next Tab target.
        flushSync(armAutoHide);
      } else {
        armAutoHide();
      }
    };
    window.addEventListener("blur", hideRunningControls);
    document.addEventListener("pointerout", onViewportExit);
    document.addEventListener("visibilitychange", onVisibility);
    document.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("blur", hideRunningControls);
      document.removeEventListener("pointerout", onViewportExit);
      document.removeEventListener("visibilitychange", onVisibility);
      document.removeEventListener("keydown", onKey);
    };
  }, [visible, canAutoHide, armAutoHide, hideRunningControls]);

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
      if ((readLocal(generationKey) ?? "") !== generation) return;
      if (initialFocus.current === preferences && !readLocal(focusStorageKey))
        return;
      localStorage.setItem(
        FOCUS_STORAGE_KEY,
        JSON.stringify({ ...preferences, generation }),
      );
      setStorageIssue(false);
    } catch {
      setStorageIssue(true);
    }
  }, [preferences, generation]);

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
      finishingMixer.current?.close();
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
  }, [
    mixing,
    preferences.levels,
    preferences.mute,
    preferences.volume,
    timer.id,
  ]);

  useEffect(() => {
    if (mixing) mixer.current?.setMetronome(preferences.metronome);
  }, [mixing, preferences.metronome, timer.id]);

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
    const endTime = completedAt(timer, now);
    const session =
      timer.phase === "work" && timer.draft
        ? {
            ...timer.draft,
            id: timer.id,
            completedAt: endTime,
            durationMs: elapsed(timer, endTime),
          }
        : null;
    const transition =
      timer.mode === "pomodoro" && cycle
        ? advanceCycle(
            cycle,
            timer.phase,
            elapsed(timer, endTime),
            Date.now(),
            true,
          )
        : undefined;
    const chime =
      !preferences.mute &&
      now - endTime < 5000 &&
      (timer.mode !== "pomodoro" ||
        (cycle?.options ?? preferences.cycleOptions).sound)
        ? preferences.chimeVolume
        : 0;
    if (transition?.timer && mixer.current) {
      mixer.current.finish(chime, true);
      setMixing(false);
      if (
        transition.timer.phase === "work" &&
        transition.timer.status === "running" &&
        hasSound &&
        currentAmbientRequested !== false
      )
        setMixing(true);
    } else stopSound(chime);
    const title =
      transition?.cycle.outcome === "complete"
        ? "Pomodoro cycle complete"
        : timer.phase === "break"
          ? "Break complete"
          : "Focus session complete";
    setNotice(title);
    if (!visible) onHiddenCompletion?.(title);
    setPreferences((current) =>
      current.timer.id === timer.id
        ? {
            ...current,
            timer: transition?.timer ?? complete(timer, endTime),
            cycle: transition?.cycle ?? current.cycle,
            endedEarly: false,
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
    preferences.cycleOptions,
    cycle,
    hasSound,
    currentAmbientRequested,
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
      ambientRequested: undefined,
      guidedGoalId: undefined,
      goalId: "",
      cycle: undefined,
      endedEarly: false,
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
      ...(timer.mode === "pomodoro"
        ? { work }
        : preferences.guidedGoalId !== undefined
          ? {}
          : { countdown: work }),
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
      ...(!(
        field === "countdown" && preferences.guidedGoalId !== undefined
      ) && {
        [field]: minutes,
      }),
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
    const previousSessionFinished = timer.status === "complete";
    const draft = {
      category: preferences.category,
      ...(!previousSessionFinished &&
        selectedGoalId &&
        goals.some((goal) => goal.id === selectedGoalId) && {
          goalId: selectedGoalId,
        }),
      ...(preferences.guidedGoalId === undefined &&
        preferences.intention.trim() && {
          intention: preferences.intention.trim(),
        }),
    };
    const current =
      timer.status === "complete"
        ? newTimer(
            timer.mode,
            "work",
            timer.mode === "pomodoro"
              ? preferences.work
              : timer.limitMs / 60_000,
          )
        : timer;
    const nextCycle =
      current.mode === "pomodoro"
        ? cycleActive
          ? cycle
          : {
              options: preferences.cycleOptions,
              focus: current.limitMs / 60_000,
              shortBreak: preferences.rest,
              longBreak: preferences.longRest,
              rounds: preferences.workPerLongRest,
              round: 1,
              completed: 0,
              focusedMs: 0,
              breakMs: 0,
              draft,
            }
        : undefined;
    const playLayers =
      (currentAmbientRequested ?? hasSound) &&
      hasSound &&
      current.phase === "work";
    if (mixer.current && current.phase === "work") setMixing(playLayers);
    update({
      timer: start(current, instant, nextCycle?.draft ?? draft),
      cycle: nextCycle,
      endedEarly: false,
      ...(previousSessionFinished && { goalId: "", guidedGoalId: undefined }),
    });
    if (!mixer.current && (playLayers || preferences.chimeVolume > 0))
      void startSound(playLayers);
    setNotice("");
  }

  function finishEarly(endCycle = false) {
    const instant = Date.now();
    if (isDue(timer, instant)) {
      setNow(instant);
      return;
    }
    if (finalized.current === timer.id) return;
    const durationMs = elapsed(timer, instant);
    const session =
      timer.phase === "work" && timer.draft && durationMs >= 1000
        ? { ...timer.draft, id: timer.id, durationMs, completedAt: instant }
        : undefined;
    finalized.current = timer.id;
    stopSound();
    const transition =
      cycleActive && cycle && !endCycle
        ? advanceCycle(cycle, timer.phase, durationMs, instant, false)
        : undefined;
    const endedCycle: Cycle | undefined =
      cycleActive && cycle && endCycle
        ? {
            ...cycle,
            outcome: "ended",
            focusedMs: cycle.focusedMs + (session?.durationMs ?? 0),
            breakMs: cycle.breakMs + (timer.phase === "break" ? durationMs : 0),
          }
        : undefined;
    setPreferences((current) => ({
      ...current,
      timer: transition?.timer ?? complete(timer, instant),
      cycle: transition?.cycle ?? endedCycle ?? current.cycle,
      endedEarly: !transition?.timer,
      pendingSessions: session
        ? [...current.pendingSessions, session]
        : current.pendingSessions,
    }));
    setNotice(
      timer.phase === "break" && !endCycle ? "Break skipped" : "Session ended",
    );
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

  const startSound = useCallback(
    async (playLayers: boolean, recovering = false, fromGesture = false) => {
      if (connecting.current) {
        if (!fromGesture) return;
        // Start inside the gesture even if the old resume promise is still pending.
        mixer.current?.close();
        mixer.current = null;
      }
      connecting.current = true;
      setSoundBusy(true);
      setAudioNotice("");
      stopTonePreview();
      finishingMixer.current?.close();
      const current = mixer.current ?? new AmbientMixer();
      mixer.current = current;
      const recoveryHint = recovering
        ? window.setTimeout(() => {
            if (mixer.current === current && connecting.current)
              setAudioRecovery(true);
          }, 300)
        : undefined;
      try {
        await current.connect((running) => {
          if (mixer.current !== current) return;
          setAudioRecovery(!running);
        });
        if (mixer.current === current) {
          setMixing(playLayers);
          setAudioRecovery(false);
        }
      } catch {
        if (mixer.current === current) {
          setAudioRecovery(true);
          if (!recovering)
            setAudioNotice(
              "Audio could not start. Use Play audio to try again.",
            );
        }
      } finally {
        window.clearTimeout(recoveryHint);
        if (mixer.current === current) {
          connecting.current = false;
          setSoundBusy(false);
        }
      }
    },
    [stopTonePreview],
  );

  const recoverLayers =
    timer.phase === "work" &&
    hasSound &&
    currentAmbientRequested !== false &&
    preferences.volume > 0;
  const recoverChime =
    preferences.chimeVolume > 0 &&
    (timer.mode !== "pomodoro" ||
      (cycle?.options ?? preferences.cycleOptions).sound);
  const shouldRecover = !preferences.mute && (recoverLayers || recoverChime);

  useEffect(() => {
    if (recoveryAttempted.current || recoveringTimer.current !== timer.id)
      return;
    recoveryAttempted.current = true;
    if (active && !isDue(timer, Date.now()) && shouldRecover)
      void startSound(recoverLayers, true);
  }, [active, timer, shouldRecover, startSound, recoverLayers]);

  function toggleSound() {
    update({ ambientRequested: !mixing });
    if (mixing && active && mixer.current) {
      mixer.current.finish(0, true);
      setMixing(false);
    } else if (mixing) stopSound();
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
    const url = configurationUrl(
      "/focus/",
      "environment",
      selectedEnvironment[0],
    );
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
          timer.limitMs && timer.status !== "complete"
            ? timer.limitMs - elapsedMs
            : elapsedMs,
          timer.limitMs > 0 && timer.status !== "complete",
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
        ? preferences.endedEarly
          ? "SESSION ENDED"
          : "SESSION COMPLETE"
        : active
          ? timer.phase === "break"
            ? "TAKE A BREATH"
            : "FOCUS IN PROGRESS"
          : timer.status === "paused"
            ? "PAUSED"
            : timer.phase === "break"
              ? "READY FOR A BREAK"
              : "READY TO FOCUS";

  const displayControls = (
    <div className="lc-focus-icons" aria-label="Display controls" role="group">
      <button
        type="button"
        onClick={() => {
          setMinimal(!minimal);
        }}
        aria-pressed={minimal}
        aria-label={minimal ? "Show all timer controls" : "Minimal timer mode"}
        title={minimal ? "Show controls" : "Minimal mode"}
      >
        <SquareDashed size={18} aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={() => void toggleFullscreen()}
        aria-pressed={full || fullscreenFallback}
        aria-label={
          full || fullscreenFallback ? "Exit fullscreen" : "Enter fullscreen"
        }
        title={full || fullscreenFallback ? "Exit fullscreen" : "Fullscreen"}
      >
        {full || fullscreenFallback ? (
          <Minimize size={18} aria-hidden="true" />
        ) : (
          <Maximize size={18} aria-hidden="true" />
        )}
      </button>
    </div>
  );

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
        data-controls-quiet={(controlsHidden && active) || undefined}
        onPointerLeave={(event) => {
          if (event.pointerType === "mouse") hideRunningControls();
        }}
        onKeyDown={(event) => {
          keyboardNavigation.current = true;
          handleSceneKey(event);
        }}
        onPointerUp={(event) => {
          if (event.pointerType !== "mouse" && canAutoHide) armAutoHide();
        }}
        onPointerDown={() => {
          keyboardNavigation.current = false;
          if (canAutoHide) armAutoHide();
        }}
        onPointerMove={(event) => {
          if (event.pointerType !== "mouse") return;
          keyboardNavigation.current = false;
          if (canAutoHide) armAutoHide();
        }}
        onFocus={armAutoHide}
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
            hidden={controlsHidden && !active}
          >
            <Image size={16} aria-hidden="true" />
            {selectedEnvironment[1]}
          </button>
        </div>
        <div className="lc-focus-center">
          <div className="lc-focus-modebar">
            <div
              className="lc-focus-modes"
              role="group"
              aria-label="Timer mode"
              hidden={controlsHidden && !active}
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
            <div className="lc-duration-face">
              <div
                className="lc-focus-timer"
                data-long={display.length > 5}
                role="timer"
                aria-label="Session time"
              >
                {display}
              </div>
              <button
                type="button"
                className="lc-duration-digits"
                onClick={openDuration}
              >
                Edit duration
              </button>
            </div>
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
            !cycleActive &&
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
          {active && shouldRecover && audioRecovery && (
            <div className="lc-focus-audio-recovery">
              <p role="status">Audio needs your permission to play</p>
              <button
                className="lc-focus-secondary"
                type="button"
                onClick={() => void startSound(recoverLayers, true, true)}
              >
                Restore audio
              </button>
            </div>
          )}
          {cycleActive && cycle && (
            <p className="lc-focus-clock-date lc-pomodoro-progress">
              <span aria-hidden="true">
                {Array.from({ length: cycle.rounds }, (_, n) =>
                  n < cycle.completed ? "●" : n === cycle.round - 1 ? "◉" : "○",
                ).join(" ")}
              </span>
              {timer.phase === "work"
                ? `Focus ${cycle.round} of ${cycle.rounds} · Next: ${isLongBreak ? cycle.longBreak : cycle.shortBreak}-minute break`
                : `${isLongBreak ? "Long break" : "Short break"} · ${cycle.completed} of ${cycle.rounds} focus rounds complete · ${isLongBreak ? "Final break" : `Next: Focus ${cycle.round + 1} of ${cycle.rounds}`}`}
            </p>
          )}
          {timer.mode === "clock" && !controlsHidden && (
            <p className="lc-focus-clock-date">{fullDateFormat.format(now)}</p>
          )}
          {!controlsHidden &&
            !active &&
            timer.status !== "complete" &&
            focusWisdom && (
              <figure className="lc-focus-wisdom">
                <blockquote>{focusWisdom.text}</blockquote>
                <figcaption>{focusWisdom.source}</figcaption>
              </figure>
            )}
          {timer.status === "complete" && dismissedCompletion !== timer.id && (
            <div className="lc-focus-completion" aria-live="polite">
              <strong>
                {cycle?.outcome === "complete"
                  ? "Pomodoro cycle complete"
                  : cycle?.outcome === "ended"
                    ? "Pomodoro cycle ended"
                    : preferences.endedEarly
                      ? "Session ended"
                      : "Session complete"}
              </strong>
              {cycle?.outcome ? (
                <p>
                  {cycle.completed} of {cycle.rounds} focus rounds ·{" "}
                  {formatTimer(cycle.focusedMs, false)} focused ·{" "}
                  {formatTimer(cycle.breakMs, false)} on breaks ·{" "}
                  {formatTimer(cycle.focusedMs + cycle.breakMs, false)} total
                  active{linkedGoal ? ` · ${linkedGoal.title}` : ""}
                </p>
              ) : (
                <p>
                  You focused for{" "}
                  {timer.elapsedMs < 60_000
                    ? `${Math.floor(timer.elapsedMs / 1000)} seconds`
                    : formatTimer(timer.elapsedMs, false)}
                  .
                </p>
              )}
              <div className="lc-focus-actions">
                <button
                  type="button"
                  className="lc-focus-start"
                  onClick={() => {
                    if (!cycle?.outcome) {
                      selectMode(timer.mode);
                      return;
                    }
                    stopSound();
                    update({
                      cycle: undefined,
                      timer: newTimer("pomodoro", "work", preferences.work),
                      goalId: linkedGoal?.id ?? "",
                      endedEarly: false,
                    });
                  }}
                >
                  {cycle?.outcome
                    ? "Prepare another cycle"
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
                    onClick={() => {
                      if (cycleActive) {
                        stopSound();
                        setNotice("");
                        update({
                          timer: newTimer(
                            timer.mode,
                            timer.phase,
                            timer.limitMs / 60_000,
                          ),
                        });
                      } else if (!preferences.guidedGoalId)
                        selectMode(timer.mode);
                      else {
                        stopSound();
                        setNotice("");
                        update({
                          timer: newTimer(
                            "timer",
                            "work",
                            timer.limitMs / 60_000,
                          ),
                        });
                      }
                    }}
                    aria-label="Reset timer"
                    title="Reset timer"
                  >
                    <RotateCcw size={17} aria-hidden="true" />
                  </button>
                )}
                {cycleActive && timer.phase === "break" && (
                  <button
                    type="button"
                    className="lc-focus-reset lc-focus-save"
                    onClick={() => finishEarly()}
                  >
                    Skip break
                  </button>
                )}
                {cycleActive && (
                  <button
                    type="button"
                    className="lc-focus-reset lc-focus-save"
                    onClick={() => finishEarly(true)}
                  >
                    End cycle
                  </button>
                )}
                {timer.mode !== "stopwatch" &&
                  timer.phase === "work" &&
                  (active || timer.status === "paused") && (
                    <button
                      type="button"
                      className="lc-focus-reset lc-focus-save"
                      disabled={elapsedMs < 1000}
                      onClick={() => finishEarly()}
                    >
                      End session
                    </button>
                  )}
                {timer.mode === "stopwatch" && locked && (
                  <button
                    type="button"
                    className="lc-focus-reset lc-focus-save"
                    disabled={elapsedMs < 1000}
                    onClick={() => finishEarly()}
                  >
                    Save
                  </button>
                )}
              </div>
            )}
          {displayControls}
        </div>
        <div className="lc-focus-footer">
          {!controlsHidden && (preferences.intention || linkedGoal) && (
            <p className="lc-focus-scene-intention">
              {linkedGoal?.title ||
                timer.draft?.intention ||
                preferences.intention}
            </p>
          )}
          <div
            className="lc-focus-live"
            hidden={
              (!notice || timer.status === "complete") &&
              !storageIssue &&
              !sessionSaveFailed
            }
          >
            <span role="status">
              {timer.status !== "complete" && notice}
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
                  <fieldset
                    key={timer.id}
                    disabled={locked}
                    className="lc-focus-settings"
                  >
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
                    {timer.mode === "pomodoro" && (
                      <div className="lc-pomodoro-settings">
                        <label>
                          Pomodoro preset
                          <select
                            value=""
                            onChange={(event) => {
                              const preset = {
                                classic: [25, 5, 15],
                                deep: [50, 10, 20],
                                quick: [15, 3, 10],
                              }[event.target.value];
                              if (!preset) return;
                              const [work, rest, longRest] = preset;
                              update({
                                work,
                                rest,
                                longRest,
                                workPerLongRest: 4,
                                timer: newTimer("pomodoro", "work", work),
                              });
                            }}
                          >
                            <option value="">Choose a preset</option>
                            <option value="classic">Classic</option>
                            <option value="deep">Deep work</option>
                            <option value="quick">Quick focus</option>
                          </select>
                        </label>
                        {(
                          Object.entries({
                            startBreaks: "Automatically start breaks",
                            startFocus:
                              "Automatically start the next focus round",
                            repeat: "Automatically repeat cycles",
                            sound: "Play phase transition sounds",
                          }) as [keyof CycleOptions, string][]
                        ).map(([key, label]) => (
                          <label className="lc-focus-checkbox" key={key}>
                            <input
                              type="checkbox"
                              checked={preferences.cycleOptions[key]}
                              onChange={(event) =>
                                update({
                                  cycleOptions: {
                                    ...preferences.cycleOptions,
                                    [key]: event.target.checked,
                                  },
                                })
                              }
                            />
                            {label}
                          </label>
                        ))}
                        <p>
                          {preferences.work * preferences.workPerLongRest +
                            preferences.rest *
                              (preferences.workPerLongRest - 1) +
                            preferences.longRest}{" "}
                          min scheduled per cycle
                        </p>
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
                          goals.some((goal) => goal.id === selectedGoalId)
                            ? selectedGoalId
                            : ""
                        }
                        onChange={(event) =>
                          update(
                            preferences.guidedGoalId !== undefined
                              ? { guidedGoalId: event.target.value }
                              : { goalId: event.target.value },
                          )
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
                      Hide controls during a session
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
                <SessionHistory
                  sessions={sessions}
                  goals={goals}
                  change={onChangeSession}
                  exportCard={(item) => (
                    <details>
                      <summary>Share card</summary>
                      <ShareFormatSelect value={format} onChange={setFormat} />
                      <button
                        type="button"
                        onClick={() =>
                          void downloadShareCard({
                            eyebrow: "Focus session",
                            title: "Time well spent",
                            detail: item.category,
                            metric: formatTimer(item.durationMs, false),
                            artwork: selectedEnvironment[0],
                            format,
                          }).catch(() =>
                            setShareNotice(
                              "The achievement card could not be downloaded.",
                            ),
                          )
                        }
                      >
                        Download card
                      </button>
                      {shareNotice && <p role="status">{shareNotice}</p>}
                    </details>
                  )}
                />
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
