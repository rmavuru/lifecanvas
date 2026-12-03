import { chapterColors, type LifeChapter } from "./chapters";
import { validWisdom, type WisdomSettings } from "./wisdom";
export interface FocusRecord {
  id: string;
  durationMs: number;
  completedAt: number;
  category: string;
  goalId?: string;
  intention?: string;
  source?: "manual";
}
export interface GoalRoutineSettings {
  minutes: number;
  sessionsPerWeek: number;
}

export interface Goal {
  id: string;
  title: string;
  targetHours: number;
  routine?: GoalRoutineSettings;
  completedAt?: number;
  createdAt: number;
}
export const countdownOccasions = [
  "Custom event",
  "Birthday",
  "Anniversary",
  "Wedding",
  "Vacation",
  "Exam",
  "Holiday",
  "Personal goal",
] as const;

export type CountdownOccasion = (typeof countdownOccasions)[number];

export function isCountdownOccasion(
  value: unknown,
): value is CountdownOccasion {
  return countdownOccasions.some((occasion) => occasion === value);
}

export interface CountdownEvent {
  id: string;
  title: string;
  date: string;
  theme: string;
  occasion?: CountdownOccasion;
}
export interface Profile {
  name: string;
  priorities: string[];
  priorityDate?: string;
  milestones: { id: string; title: string; date: string }[];
  birthDate: string;
  horizonYears: number;
  completedPriorities?: boolean[];
  dailyFocusMinutes?: number;
  wisdom?: WisdomSettings;
  lifeChapters?: LifeChapter[];
  visualizerPalette?: "fern" | "indigo" | "clay";
  showVisualizerMilestones?: boolean;
}
export const workspaceThemes = [
  ["system", "Match device"],
  ["light", "Evergreen"],
  ["dark", "Midnight"],
  ["ocean", "Ocean"],
  ["lavender", "Lavender"],
  ["earth", "Warm Earth"],
  ["mono", "Monochrome"],
] as const;

export interface Workspace {
  sessions: FocusRecord[];
  goals: Goal[];
  profile: Profile;
  events: CountdownEvent[];
  theme: (typeof workspaceThemes)[number][0];
}

export const emptyWorkspace: Workspace = {
  sessions: [],
  goals: [],
  profile: {
    name: "",
    priorities: ["", "", ""],
    milestones: [],
    birthDate: "",
    horizonYears: 85,
  },
  events: [],
  theme: "system",
};

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

const string = (value: unknown) =>
  typeof value === "string" && value.length <= 1000;
const number = (value: unknown, min: number, max: number) =>
  typeof value === "number" &&
  Number.isFinite(value) &&
  value >= min &&
  value <= max;
const timestamp = (value: unknown) => number(value, 0, 8.64e15);
function date(value: unknown) {
  if (
    typeof value !== "string" ||
    !/^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})?)?$/.test(
      value,
    )
  )
    return false;
  const day = new Date(value.slice(0, 10));
  return (
    Number.isFinite(Date.parse(value)) &&
    day.toISOString().startsWith(value.slice(0, 10))
  );
}

const civilDate = (value: unknown, empty = false) =>
  (empty && value === "") ||
  (typeof value === "string" && value.length === 10 && date(value));

function list(
  value: unknown,
  limit: number,
  valid: (item: Record<string, unknown>) => boolean,
) {
  return (
    Array.isArray(value) &&
    value.length <= limit &&
    value.every(
      (item) =>
        record(item) && string(item.id) && item.id !== "" && valid(item),
    ) &&
    new Set(value.map((item) => item.id)).size === value.length
  );
}

export function parseBackup(input: unknown): Workspace {
  if (!record(input) || input.version !== 1 || !record(input.workspace))
    throw new Error("Choose a supported version 1 workspace backup.");
  const w = input.workspace;
  const p = w.profile;
  if (
    !list(
      w.sessions,
      100000,
      (s) =>
        timestamp(s.completedAt) &&
        number(s.durationMs, 1, 8.64e15) &&
        string(s.category) &&
        (s.goalId === undefined || string(s.goalId)) &&
        (s.intention === undefined || string(s.intention)) &&
        (s.source === undefined || s.source === "manual"),
    ) ||
    !list(
      w.goals,
      20000,
      (g) =>
        string(g.title) &&
        number(g.targetHours, 0.01, 100000) &&
        timestamp(g.createdAt) &&
        (g.completedAt === undefined || timestamp(g.completedAt)) &&
        (g.routine === undefined ||
          (record(g.routine) &&
            number(g.routine.minutes, 1, 180) &&
            Number.isInteger(g.routine.minutes) &&
            number(g.routine.sessionsPerWeek, 1, 168) &&
            Number.isInteger(g.routine.sessionsPerWeek))),
    ) ||
    !list(
      w.events,
      20000,
      (e) =>
        string(e.title) &&
        date(e.date) &&
        string(e.theme) &&
        (e.occasion === undefined || isCountdownOccasion(e.occasion)),
    ) ||
    !record(p) ||
    !string(p.name) ||
    !civilDate(p.birthDate, true) ||
    !Number.isInteger(p.horizonYears) ||
    !number(p.horizonYears, 1, 150) ||
    !Array.isArray(p.priorities) ||
    p.priorities.length !== 3 ||
    !p.priorities.every(string) ||
    (p.wisdom !== undefined && !validWisdom(p.wisdom)) ||
    (p.lifeChapters !== undefined &&
      !list(
        p.lifeChapters,
        30,
        (entry) =>
          typeof entry.title === "string" &&
          Boolean(entry.title.trim()) &&
          entry.title.length <= 80 &&
          typeof entry.start === "string" &&
          typeof entry.end === "string" &&
          civilDate(entry.start) &&
          civilDate(entry.end) &&
          entry.start <= entry.end &&
          typeof entry.color === "string" &&
          Object.hasOwn(chapterColors, entry.color),
      )) ||
    (p.completedPriorities !== undefined &&
      (!Array.isArray(p.completedPriorities) ||
        p.completedPriorities.length !== 3 ||
        !p.completedPriorities.every((done) => typeof done === "boolean"))) ||
    (p.dailyFocusMinutes !== undefined &&
      (!number(p.dailyFocusMinutes, 5, 720) ||
        !Number.isInteger(p.dailyFocusMinutes))) ||
    (p.visualizerPalette !== undefined &&
      (typeof p.visualizerPalette !== "string" ||
        !["fern", "indigo", "clay"].includes(p.visualizerPalette))) ||
    (p.showVisualizerMilestones !== undefined &&
      typeof p.showVisualizerMilestones !== "boolean") ||
    (p.priorityDate !== undefined && !civilDate(p.priorityDate)) ||
    !list(p.milestones, 20000, (m) => string(m.title) && civilDate(m.date)) ||
    typeof w.theme !== "string" ||
    !workspaceThemes.some(([key]) => key === w.theme)
  )
    throw new Error("This backup contains invalid workspace data.");
  return w as unknown as Workspace;
}

let connection: Promise<IDBDatabase> | undefined;
function openDatabase() {
  connection ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open("lifecanvas", 1);
    request.onupgradeneeded = () =>
      request.result.createObjectStore("workspace");
    request.onsuccess = () => {
      const database = request.result;
      database.onversionchange = () => {
        database.close();
        connection = undefined;
      };
      resolve(database);
    };
    request.onerror = () => reject(request.error);
  }).catch((error: unknown) => {
    connection = undefined;
    throw error;
  });
  return connection;
}

export async function loadWorkspaceState() {
  const db = await openDatabase();
  return new Promise<{ workspace: Workspace; generation: string }>(
    (resolve, reject) => {
      const transaction = db.transaction("workspace");
      const store = transaction.objectStore("workspace");
      const data = store.get("current");
      const epoch = store.get("generation");
      transaction.oncomplete = () =>
        resolve({
          workspace: data.result ?? emptyWorkspace,
          generation: epoch.result ?? "",
        });
      transaction.onabort = () => reject(transaction.error);
    },
  );
}

export async function loadWorkspace(): Promise<Workspace> {
  return (await loadWorkspaceState()).workspace;
}

export async function updateWorkspace(
  update: (workspace: Workspace) => Workspace,
  expectedGeneration?: string,
  replacementGeneration?: string,
): Promise<Workspace> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction("workspace", "readwrite");
    const store = transaction.objectStore("workspace");
    const epoch = store.get("generation");
    const request = store.get("current");
    let next: Workspace;
    let updateError: unknown;
    request.onsuccess = () => {
      try {
        if (
          expectedGeneration !== undefined &&
          expectedGeneration !== (epoch.result ?? "")
        )
          throw new Error("The workspace changed in another tab.");
        next = update(request.result ?? emptyWorkspace);
        store.put(next, "current");
        if (replacementGeneration !== undefined)
          store.put(replacementGeneration, "generation");
      } catch (error) {
        updateError = error;
        transaction.abort();
      }
    };
    transaction.oncomplete = () => resolve(next);
    transaction.onabort = () =>
      reject(
        updateError ??
          transaction.error ??
          new Error("Workspace update was interrupted."),
      );
  });
}

export function addSession(
  workspace: Workspace,
  session: FocusRecord,
): Workspace {
  if (workspace.sessions.some(({ id }) => id === session.id)) return workspace;
  return { ...workspace, sessions: [...workspace.sessions, session] };
}
