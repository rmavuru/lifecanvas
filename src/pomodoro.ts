import { newTimer, start, type SessionDraft, type Timer } from "./timer";

export type CycleOptions = {
  startBreaks: boolean;
  startFocus: boolean;
  repeat: boolean;
  sound: boolean;
};

export const defaultCycleOptions: CycleOptions = {
  startBreaks: true,
  startFocus: false,
  repeat: false,
  sound: true,
};

export type Cycle = {
  options: CycleOptions;
  focus: number;
  shortBreak: number;
  longBreak: number;
  rounds: number;
  round: number;
  completed: number;
  focusedMs: number;
  breakMs: number;
  draft: SessionDraft;
  outcome?: "complete" | "ended";
};

export function advanceCycle(
  cycle: Cycle,
  phase: Timer["phase"],
  actual: number,
  now: number,
  natural: boolean,
): { cycle: Cycle; timer?: Timer } {
  if (phase === "work") {
    const next = {
      ...cycle,
      completed: cycle.completed + Number(natural),
      focusedMs: cycle.focusedMs + actual,
    };
    const timer = newTimer(
      "pomodoro",
      "break",
      cycle.round === cycle.rounds ? cycle.longBreak : cycle.shortBreak,
    );
    return {
      cycle: next,
      timer: cycle.options.startBreaks ? start(timer, now, cycle.draft) : timer,
    };
  }
  const next = { ...cycle, breakMs: cycle.breakMs + actual };
  if (cycle.round === cycle.rounds && !cycle.options.repeat)
    return {
      cycle: {
        ...next,
        outcome:
          natural && cycle.completed === cycle.rounds ? "complete" : "ended",
      },
    };
  const following =
    cycle.round === cycle.rounds
      ? { ...next, round: 1, completed: 0, focusedMs: 0, breakMs: 0 }
      : { ...next, round: cycle.round + 1 };
  const timer = newTimer("pomodoro", "work", cycle.focus);
  return {
    cycle: following,
    timer: cycle.options.startFocus ? start(timer, now, cycle.draft) : timer,
  };
}
