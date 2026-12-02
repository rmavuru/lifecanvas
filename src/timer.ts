export const modes = ["timer", "pomodoro", "stopwatch", "clock"] as const;
export type Mode = (typeof modes)[number];
export type SessionDraft = {
  category: string;
  goalId?: string;
  intention?: string;
};
export type Timer = {
  id: string;
  mode: Mode;
  phase: "work" | "break";
  limitMs: number;
  elapsedMs: number;
  startedAt: number | null;
  status: "idle" | "running" | "paused" | "complete";
  draft?: SessionDraft;
};

export function newTimer(
  mode: Mode,
  phase: Timer["phase"],
  minutes: number,
): Timer {
  return {
    id: crypto.randomUUID(),
    mode,
    phase,
    limitMs:
      mode === "stopwatch" || mode === "clock"
        ? 0
        : Math.round(minutes * 60_000),
    elapsedMs: 0,
    startedAt: null,
    status: "idle",
  };
}

export function elapsed(timer: Timer, now: number) {
  const running =
    timer.startedAt === null ? 0 : Math.max(0, now - timer.startedAt);
  const total = timer.elapsedMs + running;
  return timer.limitMs ? Math.min(timer.limitMs, total) : total;
}

export function start(timer: Timer, now: number, draft: SessionDraft): Timer {
  if (timer.status !== "idle" && timer.status !== "paused") return timer;
  return {
    ...timer,
    startedAt: now,
    status: "running",
    draft: timer.draft ?? draft,
  };
}

export function pause(timer: Timer, now: number): Timer {
  if (timer.status !== "running") return timer;
  return {
    ...timer,
    elapsedMs: elapsed(timer, now),
    startedAt: null,
    status: "paused",
  };
}

export function isDue(timer: Timer, now: number) {
  return (
    timer.status === "running" &&
    timer.limitMs > 0 &&
    elapsed(timer, now) >= timer.limitMs
  );
}

export function completedAt(timer: Timer, now: number) {
  if (timer.startedAt === null || !isDue(timer, now)) return now;
  return timer.startedAt + Math.max(0, timer.limitMs - timer.elapsedMs);
}

export function complete(timer: Timer, now: number): Timer {
  return {
    ...timer,
    elapsedMs: elapsed(timer, now),
    startedAt: null,
    status: "complete",
  };
}

export function formatTimer(milliseconds: number, countdown: boolean) {
  const seconds = countdown
    ? Math.ceil(milliseconds / 1000)
    : Math.floor(milliseconds / 1000);
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor(seconds / 60) % 60;
  const pad = (value: number) => String(value).padStart(2, "0");
  return hours
    ? `${pad(hours)}:${pad(minutes)}:${pad(seconds % 60)}`
    : `${pad(minutes)}:${pad(seconds % 60)}`;
}
