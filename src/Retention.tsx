import { goalDuration, goalPercent, goalTargetHours } from "./goal-time";
import { DateField } from "./DateCalendar";
import { BirthDateField } from "./BirthDateField";
import { SessionHistory } from "./SessionHistory";
import { chapterColors } from "./chapters";
import { LifeChapters, GoalRoutine } from "./LifeMap";
import { DailyWisdom } from "./Wisdom";
import { defaultWisdom } from "./wisdom";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { CSSProperties, FormEvent } from "react";
import { Pencil, Sparkles, Trash2 } from "lucide-react";
import {
  addDays,
  anniversary,
  calendarDaysBetween,
  civilDate,
  elapsedFraction,
  localDate,
  startOfWeek,
} from "./calendar";
import type { CountdownEvent, FocusRecord, Goal, Profile } from "./data";
import { ShareFormatSelect } from "./ShareFormatSelect";
import { downloadShareCard, type ShareCard, type ShareFormat } from "./share";
import "./retention.css";

type Change<T> = (update: (current: T) => T) => void;

type RetentionProps = {
  page: "today" | "investments" | "visualizer";
  sessions: FocusRecord[];
  goals: Goal[];
  profile: Profile;
  events: CountdownEvent[];
  onGoalsChange: (update: (current: Goal[]) => Goal[]) => Promise<boolean>;
  onProfileChange: (
    update: (current: Profile) => Profile,
    optimistic?: boolean,
  ) => Promise<boolean>;
  navigateToFocus: (goalId?: string, minutes?: number) => void;
  onChangeSession: (
    id: string,
    replacement: FocusRecord | null,
  ) => Promise<boolean>;
  onLogSession: (session: FocusRecord) => Promise<boolean>;
};

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });
const fullDateFormat = new Intl.DateTimeFormat(undefined, {
  weekday: "long",
  month: "long",
  day: "numeric",
});
const clockFormat = new Intl.DateTimeFormat(undefined, {
  hour: "numeric",
  minute: "2-digit",
  second: "2-digit",
});
const dayInitial = new Intl.DateTimeFormat(undefined, { weekday: "short" });
const dayAndMonth = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
});
const monthName = new Intl.DateTimeFormat(undefined, { month: "long" });
const MINUTE_MS = 60_000;
const decimal = new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 });

function formatHours(ms: number) {
  const minutes = Math.floor(ms / MINUTE_MS);
  if (ms > 0 && minutes === 0)
    return `${Math.max(1, Math.floor(ms / 1000))} sec`;
  if (minutes < 60) return `${minutes} min`;
  const remainder = minutes % 60;
  return remainder
    ? `${Math.floor(minutes / 60)} hr ${remainder} min`
    : `${Math.floor(minutes / 60)} hr`;
}

function totalDuration(records: FocusRecord[]) {
  return records.reduce((sum, record) => sum + record.durationMs, 0);
}

function useNow(interval: number) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const update = () => setNow(new Date());
    const timer = window.setInterval(update, interval);
    document.addEventListener("visibilitychange", update);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", update);
    };
  }, [interval]);
  return now;
}

function Progress({
  label,
  fraction,
  detail,
}: {
  label: string;
  fraction: number;
  detail?: string;
}) {
  const percent = Math.min(100, Math.max(0, fraction * 100));
  return (
    <div className="retention-progress">
      <div>
        <span>{label}</span>
        <span>{detail ?? `${decimal.format(percent)}%`}</span>
      </div>
      <progress value={percent} max={100} aria-label={label}>
        {decimal.format(percent)}%
      </progress>
    </div>
  );
}

function ShareButton({
  label,
  privateTitle,
  ...card
}: Omit<ShareCard, "format"> & {
  label: string;
  privateTitle?: string;
}) {
  const [status, setStatus] = useState("");
  const [format, setFormat] = useState<ShareFormat>(
    card.dateGrid ? "portrait" : "square",
  );
  const [includeTitle, setIncludeTitle] = useState(false);
  const [includeMarkers, setIncludeMarkers] = useState(false);
  const [includeChapters, setIncludeChapters] = useState(false);
  const [includeStory, setIncludeStory] = useState(false);
  const [busy, setBusy] = useState(false);

  async function download() {
    setBusy(true);
    setStatus("");
    try {
      await downloadShareCard({
        ...card,
        title: (includeTitle && privateTitle) || card.title,
        dateGrid: card.dateGrid
          ? {
              ...card.dateGrid,
              markers: includeMarkers ? card.dateGrid.markers : undefined,
              chapters: includeChapters ? card.dateGrid.chapters : undefined,
              story: includeStory ? card.dateGrid.story : undefined,
            }
          : undefined,
        format,
      });
      setStatus("Image download started.");
    } catch (error) {
      setStatus(
        error instanceof Error
          ? error.message
          : "The image could not be saved.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="retention-share">
      <div className="retention-share-options">
        <ShareFormatSelect value={format} onChange={setFormat} />
        {privateTitle && (
          <label className="retention-checkbox">
            <input
              type="checkbox"
              checked={includeTitle}
              onChange={(event) => setIncludeTitle(event.target.checked)}
            />{" "}
            Include goal name
          </label>
        )}
        {Boolean(card.dateGrid?.markers?.length) && (
          <label className="retention-checkbox">
            <input
              type="checkbox"
              checked={includeMarkers}
              onChange={(event) => setIncludeMarkers(event.target.checked)}
            />{" "}
            Include milestone markers
          </label>
        )}
        {Boolean(card.dateGrid?.chapters?.length) && (
          <label className="retention-checkbox">
            <input
              type="checkbox"
              checked={includeChapters}
              onChange={(event) => setIncludeChapters(event.target.checked)}
            />
            Include chapter bars
          </label>
        )}
        {card.dateGrid?.story && (
          <label className="retention-checkbox">
            <input
              type="checkbox"
              checked={includeStory}
              onChange={(event) => setIncludeStory(event.target.checked)}
            />
            Include story details
          </label>
        )}
      </div>
      <button
        type="button"
        className="retention-button retention-secondary"
        disabled={busy}
        onClick={() => void download()}
      >
        {busy ? "Preparing image…" : label}
      </button>
      {status && (
        <p className="retention-note" role="status">
          {status}
        </p>
      )}
    </div>
  );
}

function AchievementExport(props: React.ComponentProps<typeof ShareButton>) {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button
        className="retention-button retention-secondary"
        type="button"
        onClick={() => dialog.current?.showModal()}
      >
        Export achievement
      </button>
      <dialog
        className="retention-export-dialog"
        ref={dialog}
        aria-label="Export achievement"
      >
        <div className="retention-panel-heading">
          <h2>Export achievement</h2>
          <button type="button" onClick={() => dialog.current?.close()}>
            Close
          </button>
        </div>
        <ShareButton {...props} />
      </dialog>
    </>
  );
}

function Milestones({
  items,
  onChange,
  today,
}: {
  items: Profile["milestones"];
  onChange: Change<Profile["milestones"]>;
  today: Date;
}) {
  const [draft, setDraft] = useState({ id: "", title: "", date: "" });
  const [editing, setEditing] = useState(false);
  const headingId = useId();
  const [error, setError] = useState("");
  const sorted = [...items].sort((a, b) => a.date.localeCompare(b.date));

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft.title.trim() || !civilDate(draft.date)) {
      setError("Enter a milestone name and a valid date.");
      return;
    }
    const entry = {
      ...draft,
      id: draft.id || crypto.randomUUID(),
      title: draft.title.trim(),
    };
    onChange((current) =>
      draft.id
        ? current.map((item) => (item.id === draft.id ? entry : item))
        : [...current, entry],
    );
    setDraft({ id: "", title: "", date: "" });
    setError("");
    setEditing(false);
  }

  return (
    <section className="retention-panel" aria-labelledby={headingId}>
      <div className="retention-panel-heading">
        <h2 id={headingId}>Milestone timeline</h2>
        {!editing && (
          <button
            type="button"
            className="retention-button retention-secondary"
            onClick={() => {
              setDraft({ id: "", title: "", date: "" });
              setError("");
              setEditing(true);
            }}
          >
            Add milestone
          </button>
        )}
      </div>
      {sorted.length === 0 && (
        <p className="retention-note">
          Add a date for something you’re looking forward to.
        </p>
      )}
      {sorted.length > 0 && (
        <ul className="retention-list retention-milestones">
          {sorted.map((item) => {
            const date = civilDate(item.date);
            if (!date) return null;
            const days = calendarDaysBetween(today, date);
            return (
              <li key={item.id}>
                <div>
                  <strong>{item.title}</strong>
                  <time dateTime={item.date}>{dateFormat.format(date)}</time>
                </div>
                <span className="retention-note">
                  {days > 0
                    ? `In ${days} ${days === 1 ? "day" : "days"}`
                    : days === 0
                      ? "Today"
                      : "Past"}
                </span>
                <button
                  type="button"
                  className="retention-text-button"
                  aria-label={`Edit ${item.title}`}
                  onClick={() => {
                    setDraft(item);
                    setError("");
                    setEditing(true);
                  }}
                >
                  Edit
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {editing && (
        <form className="retention-form" onSubmit={save}>
          <label>
            Milestone name
            <input
              autoFocus
              required
              maxLength={90}
              value={draft.title}
              onChange={(event) =>
                setDraft({ ...draft, title: event.target.value })
              }
            />
          </label>
          <DateField
            label="Milestone date"
            value={draft.date}
            onChange={(value) => setDraft({ ...draft, date: value })}
            required
            min="1900-01-01"
            max="9999-12-31"
          />
          {error && (
            <p className="retention-error" role="alert">
              {error}
            </p>
          )}
          <div className="retention-actions">
            <button className="retention-button" type="submit">
              Save milestone
            </button>
            <button
              className="retention-button retention-secondary"
              type="button"
              onClick={() => setEditing(false)}
            >
              Cancel
            </button>
            {draft.id && (
              <button
                className="retention-text-button retention-danger"
                type="button"
                onClick={() => {
                  onChange((current) =>
                    current.filter((item) => item.id !== draft.id),
                  );
                  setEditing(false);
                }}
              >
                Remove milestone
              </button>
            )}
          </div>
        </form>
      )}
    </section>
  );
}

function prioritiesFor(profile: Profile, date: string) {
  return !profile.priorityDate || profile.priorityDate === date
    ? profile.priorities
    : [];
}

function completedPrioritiesFor(profile: Profile, date: string) {
  return profile.priorityDate === date
    ? (profile.completedPriorities ?? [])
    : [];
}

function focusByDate(sessions: FocusRecord[]) {
  const totals = new Map<string, number>();
  for (const record of sessions) {
    const date = localDate(new Date(record.completedAt));
    totals.set(date, (totals.get(date) ?? 0) + record.durationMs);
  }
  return totals;
}

function FocusBars({
  start,
  count,
  totals,
  today,
  showWeekdays = false,
}: {
  start: Date;
  count: number;
  totals: Map<string, number>;
  today: string;
  showWeekdays?: boolean;
}) {
  const values = Array.from({ length: count }, (_, index) => {
    const date = addDays(start, index);
    const day = localDate(date);
    return { date, day, time: day <= today ? (totals.get(day) ?? 0) : 0 };
  });
  const scale = Math.max(1, ...values.map(({ time }) => time));
  return (
    <ol
      className="retention-focus-bars"
      data-compact={!showWeekdays || undefined}
      style={{ "--retention-bars": count } as CSSProperties}
    >
      {values.map(({ date, day, time }) => {
        const label = `${fullDateFormat.format(date)} · ${day > today ? "Ahead" : formatHours(time)}`;
        return (
          <li
            key={day}
            data-today={day === today || undefined}
            data-future={day > today || undefined}
            title={label}
          >
            <span className="retention-visually-hidden">{label}</span>
            <span className="retention-focus-bar" aria-hidden="true">
              <span style={{ height: `${(time / scale) * 100}%` }} />
            </span>
            {showWeekdays && (
              <span aria-hidden="true">{dayInitial.format(date)}</span>
            )}
          </li>
        );
      })}
    </ol>
  );
}

function Dashboard({
  sessions,
  profile,
  events,
  onProfileChange,
  navigateToFocus,
}: RetentionProps) {
  const now = useNow(1000);
  const date = localDate(now);
  const todaySessions = useMemo(
    () =>
      sessions.filter(
        (record) => localDate(new Date(record.completedAt)) === date,
      ),
    [date, sessions],
  );
  const todayDuration = totalDuration(todaySessions);
  const totals = useMemo(() => focusByDate(sessions), [sessions]);
  const today = addDays(now, 0);
  const upcoming = events
    .filter((item) => Date.parse(item.date) >= now.getTime())
    .sort((a, b) => Date.parse(a.date) - Date.parse(b.date))
    .slice(0, 3);
  const week = startOfWeek(now);
  const weekTotal = Array.from(
    { length: ((now.getDay() + 6) % 7) + 1 },
    (_, index) => totals.get(localDate(addDays(week, index))) ?? 0,
  ).reduce((sum, duration) => sum + duration, 0);
  const year = new Date(now.getFullYear(), 0, 1);
  const greeting =
    now.getHours() < 12
      ? "Good morning"
      : now.getHours() < 18
        ? "Good afternoon"
        : "Good evening";
  const priorities = prioritiesFor(profile, date);
  const checked = completedPrioritiesFor(profile, date);
  const [targetOpen, setTargetOpen] = useState(false);
  const [targetDraft, setTargetDraft] = useState("");
  const [savingTarget, setSavingTarget] = useState(false);
  const [targetError, setTargetError] = useState("");
  const target = profile.dailyFocusMinutes;
  const [prioritySavePending, setPrioritySavePending] = useState(false);
  const prioritySaveVersion = useRef(0);

  async function updateTarget(dailyFocusMinutes: number | undefined) {
    setSavingTarget(true);
    setTargetError("");
    const saved = await onProfileChange(
      (current) => ({ ...current, dailyFocusMinutes }),
      false,
    );
    setSavingTarget(false);
    if (saved) setTargetOpen(false);
    else setTargetError("The daily target could not be saved. Try again.");
  }

  function saveTarget(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const minutes = Number(targetDraft);
    if (!Number.isInteger(minutes) || minutes < 5 || minutes > 720) return;
    if (!savingTarget) void updateTarget(minutes);
  }

  function updatePriority(index: number, text?: string) {
    const version = ++prioritySaveVersion.current;
    setPrioritySavePending(true);
    void onProfileChange((current) => {
      const currentPriorities = prioritiesFor(current, date);
      const currentChecks = completedPrioritiesFor(current, date);
      const priorities = [0, 1, 2].map((position) =>
        position === index && text !== undefined
          ? text
          : (currentPriorities[position] ?? ""),
      );
      const completedPriorities = [0, 1, 2].map((position) => {
        if (position !== index) return currentChecks[position] ?? false;
        return text === undefined
          ? Boolean(priorities[position].trim()) && !currentChecks[position]
          : false;
      });
      return {
        ...current,
        priorities,
        completedPriorities,
        priorityDate: date,
      };
    }).finally(() => {
      if (version === prioritySaveVersion.current)
        setPrioritySavePending(false);
    });
  }

  return (
    <>
      <header className="retention-hero retention-dashboard-hero">
        <div>
          <p className="retention-kicker">{fullDateFormat.format(now)}</p>
          <h1>
            {greeting}
            {profile.name.trim() ? `, ${profile.name.trim()}` : ""}.
          </h1>
          <button
            type="button"
            className="retention-button"
            onClick={() => navigateToFocus()}
          >
            Start focusing
          </button>
        </div>
        <time className="retention-clock" dateTime={now.toISOString()}>
          {clockFormat.format(now)}
        </time>
      </header>
      <div className="retention-grid">
        <DailyWisdom
          date={now}
          settings={profile.wisdom}
          change={(update) =>
            onProfileChange((current) => ({
              ...current,
              wisdom: update(current.wisdom ?? defaultWisdom),
            }))
          }
        />
        <section
          className="retention-panel"
          aria-labelledby="today-priorities"
          aria-busy={prioritySavePending}
        >
          <div className="retention-panel-heading">
            <h2 id="today-priorities">Today’s priorities</h2>
            {prioritySavePending && (
              <span className="retention-note">Saving…</span>
            )}
            {checked.some(Boolean) && (
              <span className="retention-note">
                {checked.filter(Boolean).length} done
              </span>
            )}
          </div>
          <div className="retention-priorities">
            {[0, 1, 2].map((index) => (
              <div
                className="retention-priority"
                key={index}
                data-done={checked[index] || undefined}
              >
                <input
                  type="checkbox"
                  aria-label={`Complete priority ${index + 1}`}
                  disabled={!priorities[index]?.trim()}
                  checked={checked[index] ?? false}
                  onChange={() => updatePriority(index)}
                />
                <input
                  aria-label={`Priority ${index + 1}`}
                  maxLength={120}
                  placeholder={`Priority ${index + 1}`}
                  value={priorities[index] ?? ""}
                  onChange={(event) =>
                    updatePriority(index, event.target.value)
                  }
                />
              </div>
            ))}
          </div>
        </section>
        <section className="retention-panel">
          <div className="retention-panel-heading">
            <h2>Today’s focus</h2>
            <button
              type="button"
              className="retention-text-button"
              aria-expanded={targetOpen}
              onClick={() => {
                setTargetDraft(target?.toString() ?? "");
                setTargetOpen(!targetOpen);
              }}
            >
              {target ? "Edit daily target" : "Set daily target"}
            </button>
          </div>
          <strong className="retention-value">
            {formatHours(todayDuration)}
          </strong>
          <p className="retention-note">
            {todaySessions.length === 0
              ? "Start a session or log time you’ve already spent."
              : todaySessions.length === 1
                ? "1 recorded session"
                : `${todaySessions.length} recorded sessions`}
          </p>
          {target && (
            <Progress
              label={
                todayDuration >= target * MINUTE_MS
                  ? "Daily target reached"
                  : "Daily focus target"
              }
              fraction={todayDuration / (target * MINUTE_MS)}
              detail={formatHours(target * MINUTE_MS)}
            />
          )}
          {targetOpen && (
            <form className="retention-form" onSubmit={saveTarget}>
              <label>
                Daily target in minutes
                <input
                  type="number"
                  required
                  min={5}
                  max={720}
                  step={1}
                  value={targetDraft}
                  onChange={(event) => setTargetDraft(event.target.value)}
                />
              </label>
              {targetError && <p role="alert">{targetError}</p>}
              <div className="retention-actions">
                <button
                  type="submit"
                  className="retention-button"
                  disabled={savingTarget}
                >
                  {savingTarget ? "Saving…" : "Save target"}
                </button>
                {target && (
                  <button
                    type="button"
                    className="retention-text-button"
                    onClick={() => void updateTarget(undefined)}
                    disabled={savingTarget}
                  >
                    Remove target
                  </button>
                )}
              </div>
            </form>
          )}
          {todaySessions.length > 0 && (
            <AchievementExport
              eyebrow="Daily focus"
              title="A day of intentional time"
              detail={`${todaySessions.length} recorded ${todaySessions.length === 1 ? "session" : "sessions"}`}
              metric={formatHours(todayDuration)}
              progress={
                target ? todayDuration / (target * MINUTE_MS) : undefined
              }
              label="Save achievement card"
            />
          )}
        </section>
        <section className="retention-panel">
          <div className="retention-panel-heading">
            <h2>This week in focus</h2>
            <span className="retention-note">
              {dayAndMonth.format(week)}–{dayAndMonth.format(addDays(week, 6))}
            </span>
          </div>
          <FocusBars
            start={week}
            count={7}
            totals={totals}
            today={date}
            showWeekdays
          />
          <p className="retention-note">
            {weekTotal > 0
              ? `${formatHours(weekTotal)} recorded this week`
              : "No focus time recorded this week."}
          </p>
        </section>
        <details className="retention-panel today-perspective">
          <summary>Time in perspective</summary>
          <Progress
            label="Day elapsed"
            fraction={elapsedFraction(now, today, addDays(today, 1))}
          />
          <Progress
            label="Week elapsed"
            fraction={elapsedFraction(now, week, addDays(week, 7))}
          />
          <Progress
            label="Year elapsed"
            fraction={elapsedFraction(now, year, anniversary(year, 1))}
          />
        </details>
        {upcoming.length > 0 && (
          <section className="retention-panel">
            <h2>Coming up</h2>
            <ul className="retention-list">
              {upcoming.map((item) => (
                <li key={item.id}>
                  <strong>{item.title}</strong>
                  <time dateTime={item.date}>
                    {dateFormat.format(new Date(item.date))}
                  </time>
                </li>
              ))}
            </ul>
            <a href="/countdown/">Open Countdown Studio</a>
          </section>
        )}
      </div>
    </>
  );
}

function Consistency({
  sessions,
  now,
}: {
  sessions: FocusRecord[];
  now: Date;
}) {
  const endingDate = localDate(now);
  const days = useMemo(() => {
    const end = civilDate(endingDate) ?? new Date();
    const first = addDays(startOfWeek(end), -77);
    const totals = new Map<string, number>();
    for (const session of sessions) {
      const day = localDate(new Date(session.completedAt));
      totals.set(day, (totals.get(day) ?? 0) + session.durationMs);
    }
    return Array.from({ length: 84 }, (_, index) => {
      const date = addDays(first, index);
      const elapsed = calendarDaysBetween(date, end) >= 0;
      const ms = totals.get(localDate(date)) ?? 0;
      const level = !elapsed
        ? "future"
        : ms === 0
          ? "0"
          : ms < 30 * 60_000
            ? "1"
            : ms < 60 * 60_000
              ? "2"
              : "3";
      return { date, ms, level, elapsed };
    });
  }, [endingDate, sessions]);

  const activeDays = days.filter((day) => day.elapsed && day.ms > 0).length;
  return (
    <section className="retention-panel">
      <h2>Consistency</h2>
      <p className="retention-note">
        {activeDays} active {activeDays === 1 ? "day" : "days"} over the last 12
        weeks, including this week.
      </p>
      <div
        className="retention-heatmap"
        role="img"
        aria-label={`Focus activity on ${activeDays} days over 12 weeks, from ${dateFormat.format(days[0].date)} to ${dateFormat.format(now)}`}
      >
        {days.map((day) => (
          <span
            key={localDate(day.date)}
            data-level={day.level}
            title={
              day.elapsed
                ? `${dateFormat.format(day.date)} · ${formatHours(day.ms)}`
                : undefined
            }
          />
        ))}
      </div>
      <div className="retention-legend">
        <span>Less</span>
        {["0", "1", "2", "3"].map((level) => (
          <span
            className="retention-swatch"
            data-level={level}
            key={level}
            aria-hidden="true"
          />
        ))}
        <span>More</span>
      </div>
      {activeDays > 0 && (
        <details className="retention-heatmap-details">
          <summary>View active dates</summary>
          <ul className="retention-list">
            {days
              .filter((day) => day.elapsed && day.ms > 0)
              .reverse()
              .map((day) => (
                <li key={localDate(day.date)}>
                  <time dateTime={localDate(day.date)}>
                    {dateFormat.format(day.date)}
                  </time>
                  <span>{formatHours(day.ms)}</span>
                </li>
              ))}
          </ul>
        </details>
      )}
    </section>
  );
}

function ManualLog({
  goals,
  initialGoal,
  today,
  onCancel,
  onSaved,
  onLogSession,
}: {
  goals: Goal[];
  initialGoal: string;
  today: string;
  onCancel: () => void;
  onSaved: (persisted: boolean) => void;
  onLogSession: RetentionProps["onLogSession"];
}) {
  const [draft, setDraft] = useState({
    date: today,
    minutes: "",
    category: "",
    goalId: initialGoal,
    intention: "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const pending = useRef(false);
  const activitiesId = useId();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current) return;
    const date = civilDate(draft.date);
    const minutes = Number(draft.minutes);
    const category = draft.category.trim();
    const now = new Date();
    if (
      !date ||
      date.getFullYear() < 1970 ||
      draft.date > localDate(now) ||
      !Number.isInteger(minutes) ||
      minutes < 1 ||
      minutes > 1440 ||
      !category
    ) {
      setError(
        "Enter an activity, 1–1,440 minutes, and a date that has passed or is today.",
      );
      return;
    }
    if (draft.goalId && !goals.some((goal) => goal.id === draft.goalId)) {
      setError("Choose a goal that is still in your workspace.");
      return;
    }
    pending.current = true;
    setSaving(true);
    setError("");
    date.setHours(12);
    try {
      const saved = await onLogSession({
        id: crypto.randomUUID(),
        completedAt:
          draft.date === localDate(now) ? now.getTime() : date.getTime(),
        durationMs: minutes * MINUTE_MS,
        category,
        goalId: draft.goalId || undefined,
        intention: draft.intention.trim() || undefined,
        source: "manual",
      });
      onSaved(saved);
    } catch {
      pending.current = false;
      setSaving(false);
      setError("The time entry could not be added.");
    }
  }

  return (
    <section className="retention-panel retention-wide">
      <h2>Log time</h2>
      <form className="retention-form" onSubmit={(event) => void submit(event)}>
        <label>
          Activity
          <input
            required
            autoFocus
            value={draft.category}
            list={activitiesId}
            maxLength={60}
            onChange={(event) =>
              setDraft({ ...draft, category: event.target.value })
            }
          />
        </label>
        <datalist id={activitiesId}>
          {[
            "Deep Work",
            "Study",
            "Reading",
            "Relaxation",
            "Creative Work",
            "Exercise",
          ].map((activity) => (
            <option key={activity} value={activity} />
          ))}
        </datalist>
        <label>
          Minutes
          <input
            required
            type="number"
            min={1}
            max={1440}
            step={1}
            value={draft.minutes}
            onChange={(event) =>
              setDraft({ ...draft, minutes: event.target.value })
            }
          />
        </label>
        <DateField
          label="Session date"
          value={draft.date}
          onChange={(value) => setDraft({ ...draft, date: value })}
          required
          min="1970-01-01"
          max={today}
        />
        <label>
          Goal
          <select
            value={draft.goalId}
            onChange={(event) =>
              setDraft({ ...draft, goalId: event.target.value })
            }
          >
            <option value="">No goal</option>
            {goals.map((goal) => (
              <option key={goal.id} value={goal.id}>
                {goal.title}
              </option>
            ))}
          </select>
        </label>
        <label>
          Session note (optional)
          <input
            maxLength={150}
            value={draft.intention}
            onChange={(event) =>
              setDraft({ ...draft, intention: event.target.value })
            }
          />
        </label>
        {error && (
          <p className="retention-error" role="alert">
            {error}
          </p>
        )}
        <div className="retention-actions">
          <button type="submit" className="retention-button" disabled={saving}>
            {saving ? "Saving…" : "Save time entry"}
          </button>
          <button
            type="button"
            className="retention-button retention-secondary"
            onClick={onCancel}
            disabled={saving}
          >
            Cancel
          </button>
        </div>
      </form>
    </section>
  );
}

function Investments({
  sessions,
  goals,
  onGoalsChange,
  navigateToFocus,
  onLogSession,
  onChangeSession,
}: RetentionProps) {
  const now = useNow(30_000);
  const [draft, setDraft] = useState<{
    id: string;
    title: string;
    hours: string;
    unit?: "minutes" | "hours";
    extend?: boolean;
  } | null>(null);
  const [filter, setFilter] = useState<"Active" | "Completed" | "All">(
    "Active",
  );
  const [listView, setListView] = useState(
    () => localStorage.getItem("lifecanvas.goal-view") === "list",
  );
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [logGoal, setLogGoal] = useState<string | null>(null);
  const [period, setPeriod] = useState<"week" | "month">("week");
  const date = localDate(now);
  const { breakdown, monthTotal, periodTotals, goalTotals } = useMemo(() => {
    const today = civilDate(date) ?? new Date();
    const week = startOfWeek(today);
    const month = new Date(today.getFullYear(), today.getMonth(), 1);
    const end = addDays(today, 1).getTime();
    const breakdown = new Map<string, number>();
    const goalTotals = new Map<string, number>();
    const periodTotals = [0, 0, 0];
    const periodStarts = [today, week, month].map((day) => day.getTime());

    for (const record of sessions) {
      if (record.goalId) {
        goalTotals.set(
          record.goalId,
          (goalTotals.get(record.goalId) ?? 0) + record.durationMs,
        );
      }
      if (record.completedAt >= end) continue;
      periodStarts.forEach((start, index) => {
        if (record.completedAt >= start)
          periodTotals[index] += record.durationMs;
      });
      if (record.completedAt >= periodStarts[2]) {
        breakdown.set(
          record.category,
          (breakdown.get(record.category) ?? 0) + record.durationMs,
        );
      }
    }

    return { breakdown, monthTotal: periodTotals[2], periodTotals, goalTotals };
  }, [date, sessions]);

  const activityDays = useMemo(() => focusByDate(sessions), [sessions]);
  const calendarMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const activityStart = period === "week" ? startOfWeek(now) : calendarMonth;
  const activityCount =
    period === "week"
      ? 7
      : calendarDaysBetween(
          calendarMonth,
          new Date(now.getFullYear(), now.getMonth() + 1, 1),
        );
  const activeDays = Array.from({ length: activityCount }, (_, index) =>
    localDate(addDays(activityStart, index)),
  ).filter((day) => day <= date && (activityDays.get(day) ?? 0) > 0).length;

  const completed = goals.filter(
    ({ completedAt }) => completedAt !== undefined,
  ).length;
  const visibleGoals = goals.filter(
    ({ completedAt }) =>
      filter === "All" ||
      (completedAt !== undefined) === (filter === "Completed"),
  );

  function openLog(goalId = "") {
    setDraft(null);
    setNotice("");
    setLogGoal(goalId);
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft || saving) return;
    const original = goals.find(({ id }) => id === draft.id);
    const hours =
      original &&
      !draft.extend &&
      draft.unit !== "minutes" &&
      draft.hours === String(original.targetHours)
        ? original.targetHours
        : goalTargetHours(draft.hours, draft.unit ?? "hours");
    const title = draft.title.trim();
    if (
      !title ||
      hours === null ||
      (draft.extend && original && hours <= original.targetHours)
    ) {
      setError(
        draft.extend
          ? "Enter a duration greater than the current target."
          : "Enter a name and a target from 1 minute to 100,000 hours, accurate to whole seconds.",
      );
      return;
    }
    setSaving(true);
    setError("");
    const goal = {
      id: draft.id || crypto.randomUUID(),
      title,
      targetHours: hours,
      createdAt: Date.now(),
    };
    const saved = await onGoalsChange((current) =>
      draft.id
        ? current.map((item) =>
            item.id === draft.id
              ? {
                  ...item,
                  title,
                  targetHours: hours,
                  ...(draft.extend && { completedAt: undefined }),
                }
              : item,
          )
        : [...current, goal],
    );
    setSaving(false);
    if (!saved) {
      setError(
        "The goal could not be saved. Try again when browser storage is available.",
      );
      return;
    }
    setNotice(
      draft.id
        ? "Goal updated."
        : "Goal created. You can attach a focus session to it in Focus Studio.",
    );
    if (draft.extend) setFilter("Active");
    setDraft(null);
    setError("");
  }

  return (
    <>
      <header className="retention-hero">
        <div>
          <h1>Life Investments</h1>
          <p>
            Give the things that matter a place in your day. Link focus sessions
            to a goal and see the time add up.
          </p>
        </div>
        <div className="retention-actions">
          <button
            type="button"
            className="retention-button retention-secondary"
            onClick={() => openLog()}
          >
            Log time
          </button>
          <button
            type="button"
            className="retention-button"
            onClick={() => {
              setLogGoal(null);
              setError("");
              setDraft({ id: "", title: "", hours: "" });
            }}
          >
            New goal
          </button>
        </div>
      </header>
      <div className="retention-grid">
        {logGoal !== null && (
          <ManualLog
            key={logGoal}
            goals={goals}
            initialGoal={logGoal}
            today={date}
            onLogSession={onLogSession}
            onCancel={() => setLogGoal(null)}
            onSaved={(persisted) => {
              setLogGoal(null);
              setNotice(
                persisted
                  ? "Time entry saved."
                  : "Time added in this tab. Export a backup to keep it.",
              );
            }}
          />
        )}
        {draft && (
          <section className="retention-panel retention-wide">
            <h2>
              {draft.extend
                ? "Extend target"
                : draft.id
                  ? "Edit goal"
                  : "New goal"}
            </h2>
            <form className="retention-form" onSubmit={save}>
              <label>
                Goal name
                <input
                  autoFocus
                  placeholder="Learn Spanish"
                  required
                  maxLength={90}
                  value={draft.title}
                  onChange={(event) =>
                    setDraft({ ...draft, title: event.target.value })
                  }
                />
              </label>
              <label>
                {draft.unit === "minutes" ? "Target minutes" : "Target hours"}
                <input
                  required
                  type="number"
                  placeholder="300"
                  min="0"
                  max={draft.unit === "minutes" ? 6_000_000 : 100_000}
                  step="any"
                  value={draft.hours}
                  onChange={(event) =>
                    setDraft({ ...draft, hours: event.target.value })
                  }
                />
              </label>
              <label>
                Target unit
                <select
                  value={draft.unit ?? "hours"}
                  onChange={(event) =>
                    setDraft({
                      ...draft,
                      unit: event.target.value as "minutes" | "hours",
                    })
                  }
                >
                  <option value="hours">Hours</option>
                  <option value="minutes">Minutes</option>
                </select>
              </label>
              {error && (
                <p className="retention-error" role="alert">
                  {error}
                </p>
              )}
              <div className="retention-actions">
                <button
                  className="retention-button"
                  type="submit"
                  disabled={saving}
                >
                  {saving ? "Saving…" : draft.id ? "Save goal" : "Create goal"}
                </button>
                <button
                  className="retention-button retention-secondary"
                  type="button"
                  onClick={() => setDraft(null)}
                >
                  Cancel
                </button>
              </div>
            </form>
          </section>
        )}
        {notice && (
          <p className="retention-status retention-wide" role="status">
            {notice}
          </p>
        )}
        <section className="retention-panel retention-wide">
          <div className="retention-panel-heading">
            <h2>Your goals</h2>
            {goals.length > 0 && (
              <button
                type="button"
                className="retention-button retention-secondary"
                onClick={() => navigateToFocus()}
              >
                Open Focus Studio
              </button>
            )}
          </div>
          {goals.length === 0 && (
            <p className="retention-note">
              Start with a goal you can measure in hours, such as reading for
              100 hours.
            </p>
          )}
          {goals.length > 0 && (
            <div className="retention-goal-controls">
              <div
                className="retention-tabs"
                role="group"
                aria-label="Filter goals"
              >
                {(["Active", "Completed", "All"] as const).map((value) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={filter === value}
                    onClick={() => setFilter(value)}
                  >
                    {value} (
                    {value === "Active"
                      ? goals.length - completed
                      : value === "Completed"
                        ? completed
                        : goals.length}
                    )
                  </button>
                ))}
              </div>
              <div
                className="retention-tabs"
                role="group"
                aria-label="Goal layout"
              >
                {(["Grid", "List"] as const).map((value) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={listView === (value === "List")}
                    onClick={() => {
                      setListView(value === "List");
                      try {
                        localStorage.setItem(
                          "lifecanvas.goal-view",
                          value.toLowerCase(),
                        );
                      } catch {
                        /* Use the selected view for this visit. */
                      }
                    }}
                  >
                    {value}
                  </button>
                ))}
              </div>
            </div>
          )}
          {goals.length > 0 && !visibleGoals.length && (
            <p className="retention-note">
              No {filter.toLowerCase()} goals yet.
            </p>
          )}
          {visibleGoals.length > 0 && (
            <ul className="retention-goals" data-list={listView || undefined}>
              {visibleGoals.map((goal) => {
                const total = goalTotals.get(goal.id) ?? 0;
                const target = goal.targetHours * 3_600_000;
                const fraction = total / target;
                const goalComplete = goal.completedAt !== undefined;
                const edit = (extend = false) => {
                  setLogGoal(null);
                  setError("");
                  setDraft({
                    id: goal.id,
                    title: goal.title,
                    hours: String(goal.targetHours),
                    extend,
                  });
                };
                const setComplete = (done: boolean) => {
                  const completedAt = done ? Date.now() : undefined;
                  void onGoalsChange((current) =>
                    current.map((item) =>
                      item.id === goal.id ? { ...item, completedAt } : item,
                    ),
                  );
                };
                const marker =
                  fraction >= 1
                    ? "Goal reached"
                    : fraction >= 0.75
                      ? "Three quarters of the way"
                      : fraction >= 0.5
                        ? "Halfway there"
                        : fraction >= 0.25
                          ? "A quarter of the way"
                          : "";
                return (
                  <li key={goal.id}>
                    <div className="retention-panel-heading">
                      <h3>{goal.title}</h3>
                      <div className="goal-options">
                        <button
                          type="button"
                          className="retention-text-button"
                          aria-label={`Edit ${goal.title}`}
                          title="Edit goal"
                          onClick={() => edit()}
                        >
                          <Pencil size={17} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          className="retention-text-button"
                          aria-label={`Delete ${goal.title}`}
                          title="Delete goal"
                          onClick={async () => {
                            if (
                              !window.confirm(
                                `Delete “${goal.title}”? Previously recorded sessions will remain in your history.`,
                              )
                            )
                              return;
                            if (
                              await onGoalsChange((current) =>
                                current.filter(({ id }) => id !== goal.id),
                              )
                            ) {
                              setDraft((current) =>
                                current?.id === goal.id ? null : current,
                              );
                              setNotice("Goal deleted. Session history kept.");
                            }
                          }}
                        >
                          <Trash2 size={17} aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                    <p className="retention-goal-metric">
                      {goalDuration(total)} <span>invested</span>
                    </p>
                    <Progress
                      label={`${goalDuration(target, true)} target`}
                      fraction={fraction}
                      detail={`${goalPercent(fraction)}% complete`}
                    />
                    <p className="retention-note">
                      {goalComplete && goal.completedAt !== undefined
                        ? `Completed ${dateFormat.format(goal.completedAt)}`
                        : total > target
                          ? `${goalDuration(total - target)} beyond target`
                          : `${goalDuration(target - total, true)} remaining`}
                    </p>
                    {marker && (
                      <p className="retention-marker">
                        <Sparkles size={16} aria-hidden="true" /> {marker}
                      </p>
                    )}
                    {(goalComplete || fraction >= 1) && (
                      <div className="retention-actions">
                        <button
                          type="button"
                          className="retention-text-button"
                          onClick={() => setComplete(!goalComplete)}
                        >
                          {goalComplete ? "Reopen goal" : "Mark as complete"}
                        </button>
                        <button
                          type="button"
                          className="retention-text-button"
                          onClick={() => edit(true)}
                        >
                          Extend target
                        </button>
                      </div>
                    )}
                    {goalComplete && total > 0 && (
                      <AchievementExport
                        eyebrow="Life Investments"
                        title="Time well invested"
                        privateTitle={goal.title}
                        metric={goalDuration(total)}
                        progress={fraction}
                        detail={`Toward a ${goalDuration(target, true)} target`}
                        label="Save progress card"
                      />
                    )}
                    {!goalComplete && (
                      <GoalRoutine
                        title={goal.title}
                        startFocus={(minutes) =>
                          navigateToFocus(goal.id, minutes)
                        }
                        logTime={() => openLog(goal.id)}
                        routine={goal.routine}
                        save={(routine) =>
                          onGoalsChange((current) =>
                            current.map((entry) =>
                              entry.id === goal.id
                                ? { ...entry, routine }
                                : entry,
                            ),
                          )
                        }
                        remaining={Math.max(
                          0,
                          goal.targetHours - total / 3_600_000,
                        )}
                      />
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
        <section className="retention-panel">
          <h2>Time invested</h2>
          <dl className="retention-periods">
            {["Today", "This week", "This month"].map((label, index) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{formatHours(periodTotals[index])}</dd>
              </div>
            ))}
          </dl>
          <div className="retention-panel-heading">
            <span className="retention-note">
              {activeDays} active {activeDays === 1 ? "day" : "days"}
            </span>
            <div
              className="retention-tabs retention-period-toggle"
              role="group"
              aria-label="Activity period"
            >
              <button
                type="button"
                aria-pressed={period === "week"}
                onClick={() => setPeriod("week")}
              >
                Week
              </button>
              <button
                type="button"
                aria-pressed={period === "month"}
                onClick={() => setPeriod("month")}
              >
                Month
              </button>
            </div>
          </div>
          <FocusBars
            start={activityStart}
            count={activityCount}
            totals={activityDays}
            today={date}
            showWeekdays={period === "week"}
          />
          <h3>Activity this month</h3>
          {breakdown.size === 0 && (
            <p className="retention-note">
              Your activity breakdown will appear after a session.
            </p>
          )}
          {[...breakdown.entries()]
            .sort((a, b) => b[1] - a[1])
            .map(([category, duration]) => (
              <Progress
                key={category}
                label={category}
                fraction={monthTotal > 0 ? duration / monthTotal : 0}
                detail={formatHours(duration)}
              />
            ))}
        </section>
        <Consistency sessions={sessions} now={now} />
        <SessionHistory
          sessions={sessions}
          goals={goals}
          change={onChangeSession}
        />
      </div>
    </>
  );
}

const gridPalettes = {
  fern: { name: "Fern", exportColor: "#d8f1b1", theme: "forest" },
  indigo: { name: "Indigo", exportColor: "#cbc8ff", theme: "ocean" },
  clay: { name: "Clay", exportColor: "#ffbc9a", theme: "ember" },
} as const;

type GridPaletteName = keyof typeof gridPalettes;
type GridMarker = Profile["milestones"][number] & { index: number };

function GridLegend({ markers }: { markers: GridMarker[] }) {
  return (
    <div className="retention-legend retention-time-legend">
      <span className="retention-swatch" data-level="3" aria-hidden="true" />
      <span>Elapsed</span>
      <span className="retention-swatch" data-level="0" aria-hidden="true" />
      <span>Ahead</span>
      {markers.length > 0 && (
        <>
          <span className="retention-milestone-key" aria-hidden="true" />
          <span>Milestone</span>
        </>
      )}
    </div>
  );
}

function MarkerList({ markers }: { markers: GridMarker[] }) {
  if (!markers.length) return null;
  return (
    <details className="retention-marker-list">
      <summary>Marked milestones ({markers.length})</summary>
      <ul className="retention-list">
        {[...markers]
          .sort((a, b) => a.date.localeCompare(b.date))
          .map((marker) => (
            <li key={marker.id}>
              <strong>{marker.title}</strong>
              <time dateTime={marker.date}>
                {dateFormat.format(civilDate(marker.date)!)}
              </time>
            </li>
          ))}
      </ul>
    </details>
  );
}

function YearGrid({
  year,
  elapsed,
  markers,
  chapters,
  isCurrentYear,
  label,
}: {
  year: number;
  elapsed: number;
  markers: GridMarker[];
  chapters: NonNullable<Profile["lifeChapters"]>;
  isCurrentYear: boolean;
  label: string;
}) {
  const start = new Date(year, 0, 1);
  const marked = new Map<number, string[]>();
  for (const marker of markers) {
    marked.set(marker.index, [
      ...(marked.get(marker.index) ?? []),
      marker.title,
    ]);
  }
  return (
    <div className="retention-year-grid" role="group" aria-label={label}>
      {Array.from({ length: 12 }, (_, month) => {
        const first = new Date(year, month, 1);
        const offset = calendarDaysBetween(start, first);
        const length = new Date(year, month + 1, 0).getDate();
        const monthElapsed = Math.max(0, Math.min(length, elapsed - offset));
        return (
          <div className="retention-month" key={month}>
            <div className="life-map-month-heading">
              <h3>{monthName.format(first)}</h3>
              <span aria-hidden="true">
                {monthElapsed}/{length}
              </span>
            </div>
            <div
              className="retention-month-days"
              role="group"
              aria-label={`${monthElapsed} of ${length} days elapsed`}
            >
              {Array.from({ length: length }, (_, day) => {
                const names = marked.get(offset + day);
                const date = addDays(first, day);
                const dayKey = localDate(date);
                const matchingChapters = chapters.filter(
                  (entry) => entry.start <= dayKey && entry.end >= dayKey,
                );
                const chapter = matchingChapters.reduce<
                  (typeof matchingChapters)[number] | undefined
                >(
                  (latest, item) =>
                    !latest || item.start > latest.start ? item : latest,
                  undefined,
                );
                const annotation = [
                  ...matchingChapters.map((entry) => entry.title),
                  ...(names ?? []),
                ];
                const text = annotation.length
                  ? `${dayAndMonth.format(date)} · ${annotation.join(", ")}`
                  : undefined;
                return (
                  <span
                    key={day}
                    data-elapsed={day < monthElapsed || undefined}
                    data-today={
                      (isCurrentYear && offset + day === elapsed) || undefined
                    }
                    data-marked={Boolean(names) || undefined}
                    data-chapter={chapter?.color}
                    style={
                      chapter
                        ? {
                            boxShadow: `inset 0 -3px ${chapterColors[chapter.color]}`,
                          }
                        : undefined
                    }
                    title={text}
                    role={text ? "img" : undefined}
                    aria-label={text}
                  />
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function TimeGrid({
  total,
  filled,
  label,
  markers,
  palette,
  start,
  chapters,
}: {
  total: number;
  filled: number;
  label: string;
  markers: GridMarker[];
  palette: GridPaletteName | undefined;
  start: Date;
  chapters: NonNullable<Profile["lifeChapters"]>;
}) {
  const [selected, setSelected] = useState<number | null>(null);
  const startMs = start.getTime();
  const ranges = useMemo(
    () =>
      chapters
        .flatMap((chapter) => {
          const from = civilDate(chapter.start);
          const to = civilDate(chapter.end);
          if (!from || !to) return [];
          const birth = new Date(startMs);
          return [
            {
              chapter,
              first: Math.floor(calendarDaysBetween(birth, from) / 7),
              last: Math.floor(calendarDaysBetween(birth, to) / 7),
            },
          ];
        })
        .sort((a, b) => b.first - a.first),
    [chapters, startMs],
  );
  const selectedWeek =
    selected === null
      ? Math.min(total - 1, filled)
      : Math.min(total - 1, selected);
  const chosenDate = addDays(start, selectedWeek * 7);
  const chapterName = ranges.find(
    (range) => selectedWeek >= range.first && selectedWeek <= range.last,
  )?.chapter.title;
  const canvas = useRef<HTMLCanvasElement>(null);
  const columns = 52;
  const rows = Math.ceil(total / columns);
  const pitch = 16;
  const decadeGap = 8;
  const offset = 56;
  const marked = useMemo(
    () => new Set(markers.map(({ index }) => index)),
    [markers],
  );

  useEffect(() => {
    const node = canvas.current;
    const context = node?.getContext("2d");
    if (!node || !context) return;
    const narrow = window.matchMedia("(max-width: 43rem)");

    function draw() {
      if (!node || !context) return;
      const styles = getComputedStyle(node);
      const past = styles.getPropertyValue("--retention-grid-past").trim();
      const future = styles.getPropertyValue("--retention-grid-future").trim();
      const marker = styles.getPropertyValue("--retention-grid-marker").trim();
      const color = styles.getPropertyValue("--muted").trim();
      context.clearRect(0, 0, node.width, node.height);
      context.font = narrow.matches
        ? "550 28px system-ui"
        : "500 18px system-ui";
      context.textBaseline = "middle";
      for (let index = 0; index < total; index += 1) {
        const row = Math.floor(index / columns);
        const x = (index % columns) * pitch + offset;
        const y = row * pitch + Math.floor(row / 10) * decadeGap + 2;
        if (index % columns === 0 && row % 10 === 0) {
          context.fillStyle = color;
          context.fillText(String(row), 1, y + 6);
        }
        const chapter = ranges.find(
          (range) => index >= range.first && index <= range.last,
        )?.chapter;
        context.fillStyle = index < filled ? past : future;
        context.beginPath();
        context.roundRect(x, y, pitch - 3, pitch - 3, 3);
        context.fill();
        if (chapter) {
          context.fillStyle = chapterColors[chapter.color];
          context.fillRect(x + 1, y + pitch - 7, pitch - 5, 4);
        }
        if (index === filled && index !== selectedWeek) {
          context.strokeStyle = color;
          context.setLineDash([2, 2]);
          context.strokeRect(x - 1, y - 1, pitch - 1, pitch - 1);
          context.setLineDash([]);
        }
        if (index === selectedWeek) {
          context.lineWidth = 2;
          context.strokeStyle = color;
          context.strokeRect(x - 1, y - 1, pitch - 1, pitch - 1);
        }
        if (marked.has(index)) {
          context.fillStyle = marker;
          context.beginPath();
          context.moveTo(x + 6, y + 1);
          context.lineTo(x + 11, y + 6);
          context.lineTo(x + 6, y + 11);
          context.lineTo(x + 1, y + 6);
          context.fill();
        }
      }
    }

    draw();
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    media.addEventListener("change", draw);
    narrow.addEventListener("change", draw);
    const observer = new MutationObserver(draw);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    return () => {
      observer.disconnect();
      media.removeEventListener("change", draw);
      narrow.removeEventListener("change", draw);
    };
  }, [filled, marked, palette, ranges, selectedWeek, total]);

  return (
    <>
      <canvas
        ref={canvas}
        className="retention-time-grid"
        role="img"
        aria-label={label}
        onClick={(event) => {
          const node = event.currentTarget;
          const bounds = node.getBoundingClientRect();
          const x =
            ((event.clientX - bounds.left) * node.width) / bounds.width -
            offset;
          const y =
            ((event.clientY - bounds.top) * node.height) / bounds.height - 2;
          const row =
            Math.floor(y / (pitch * 10 + decadeGap)) * 10 +
            Math.floor((y % (pitch * 10 + decadeGap)) / pitch);
          const column = Math.floor(x / pitch);
          const index = row * columns + column;
          if (
            y >= 0 &&
            column >= 0 &&
            column < columns &&
            row < rows &&
            index < total
          )
            setSelected(index);
        }}
        width={columns * pitch + offset}
        height={rows * pitch + Math.floor((rows - 1) / 10) * decadeGap + 2}
      >
        {label}
      </canvas>
      <label className="life-map-week">
        Explore weeks{" "}
        <input
          aria-label="Select week"
          type="range"
          min={1}
          max={total}
          value={selectedWeek + 1}
          onChange={(event) => setSelected(Number(event.target.value) - 1)}
        />
      </label>
      <p className="retention-note">
        <output>
          Week {selectedWeek + 1} · {dateFormat.format(chosenDate)}
          {chapterName && ` · ${chapterName}`}
        </output>
      </p>
    </>
  );
}

const noChapters: NonNullable<Profile["lifeChapters"]> = [];

function Visualizer({ profile, onProfileChange }: RetentionProps) {
  const [sample, setSample] = useState(false);
  const now = useNow(30_000);
  const requestedView = new URLSearchParams(window.location.search).get("view");
  const [advanced, setAdvanced] = useState<"customize" | "export" | null>(null);
  const [editingStory, setEditingStory] = useState(false);
  const [momentKind, setMomentKind] = useState<"chapter" | "milestone">();
  const [view, setView] = useState<"year" | "weeks">(
    requestedView === "weeks" ? "weeks" : "year",
  );
  const birthDate =
    civilDate(profile.birthDate) ?? (sample ? new Date(1994, 4, 18) : null);
  const [selectedYear, setSelectedYear] = useState(() => now.getFullYear());
  const currentYear = selectedYear;
  const first = new Date(currentYear, 0, 1);
  const next = new Date(currentYear + 1, 0, 1);
  const daysInYear = calendarDaysBetween(first, next);
  const elapsedDays = Math.max(
    0,
    Math.min(daysInYear, calendarDaysBetween(first, now)),
  );
  const today = addDays(now, 0);
  const yearsSinceBirth = birthDate
    ? now.getFullYear() - birthDate.getFullYear()
    : 0;
  const age = birthDate
    ? yearsSinceBirth - Number(anniversary(birthDate, yearsSinceBirth) > today)
    : null;
  const horizonYears = profile.horizonYears;
  const horizonEnd = birthDate ? anniversary(birthDate, horizonYears) : null;
  const totalWeeks =
    birthDate && horizonEnd
      ? Math.ceil(calendarDaysBetween(birthDate, horizonEnd) / 7)
      : 0;
  const elapsedWeeks = birthDate
    ? Math.floor(calendarDaysBetween(birthDate, today) / 7)
    : 0;
  const birthMin = localDate(anniversary(today, -125));
  const palette = profile.visualizerPalette;
  const { exportColor, theme } = gridPalettes[palette ?? "fern"];
  const markers = useMemo(() => {
    if (profile.showVisualizerMilestones === false) return [];
    const start =
      view === "year"
        ? new Date(currentYear, 0, 1)
        : civilDate(profile.birthDate);
    const end =
      view === "year"
        ? new Date(currentYear + 1, 0, 1)
        : start && anniversary(start, horizonYears);
    if (!start || !end) return [];
    return profile.milestones.flatMap((milestone) => {
      const date = civilDate(milestone.date);
      if (!date || date < start || date >= end) return [];
      return [
        {
          ...milestone,
          index: Math.floor(
            calendarDaysBetween(start, date) / (view === "year" ? 1 : 7),
          ),
        },
      ];
    });
  }, [
    currentYear,
    horizonYears,
    profile.birthDate,
    profile.milestones,
    profile.showVisualizerMilestones,
    view,
  ]);
  const gridMarkers = [...new Set(markers.map(({ index }) => index))];
  const exportStart = view === "year" ? first : birthDate;
  const exportTotal = view === "year" ? daysInYear : totalWeeks;
  const step = view === "year" ? 1 : 7;
  const exportChapters = exportStart
    ? (profile.lifeChapters ?? [])
        .slice()
        .sort((a, b) => b.start.localeCompare(a.start))
        .flatMap((chapter) => {
          const from = civilDate(chapter.start);
          const to = civilDate(chapter.end);
          if (!from || !to) return [];
          const first = Math.floor(
            calendarDaysBetween(exportStart, from) / step,
          );
          const last = Math.floor(calendarDaysBetween(exportStart, to) / step);
          return first < exportTotal && last >= 0
            ? [{ ...chapter, first, last }]
            : [];
        })
    : [];
  const exportStory = [
    ...exportChapters.map((chapter) => ({
      date: chapter.start,
      line: `${chapter.title} · ${chapter.start} – ${chapter.end}`,
    })),
    ...markers.map((milestone) => ({
      date: milestone.date,
      line: `${milestone.title} · ${milestone.date}`,
    })),
  ]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map(({ line }) => line)
    .join("\n");
  const exportAnnotations = {
    markers: gridMarkers,
    chapters: exportChapters.map(({ first, last, color }) => ({
      first,
      last,
      color: chapterColors[color],
    })),
    story: exportStory,
  };

  return (
    <>
      <header className="retention-hero">
        <div>
          <h1>Life Journey</h1>
          <p>See how far you’ve come and imagine what comes next.</p>
        </div>
      </header>
      <div className="retention-grid">
        <section
          className="retention-panel retention-wide retention-visualizer"
          data-palette={palette}
        >
          <div
            className="retention-tabs"
            role="group"
            aria-label="Visualization"
          >
            <button
              type="button"
              aria-pressed={view === "year"}
              onClick={() => setView("year")}
            >
              This year
            </button>
            <button
              type="button"
              aria-pressed={view === "weeks"}
              onClick={() => setView("weeks")}
            >
              My lifetime
            </button>
          </div>
          <div className="retention-visual-layout">
            <div className="retention-visual-main">
              {view === "year" ? (
                <>
                  <div className="retention-visual-title">
                    <h2>{currentYear} in days</h2>
                    <GridLegend markers={markers} />
                    <div className="button-row">
                      <button
                        type="button"
                        aria-label="Previous year"
                        onClick={() => setSelectedYear(currentYear - 1)}
                      >
                        ‹
                      </button>
                      <button
                        type="button"
                        aria-label="Next year"
                        onClick={() => setSelectedYear(currentYear + 1)}
                      >
                        ›
                      </button>
                    </div>
                  </div>
                  <p>
                    {elapsedDays} of {daysInYear} days complete.{" "}
                    {currentYear === now.getFullYear()
                      ? "The outlined square marks today."
                      : ""}
                  </p>
                  {(profile.lifeChapters?.length ?? 0) > 0 && (
                    <p className="retention-note">
                      Colored bars mark chapters. When chapters overlap, the
                      latest start takes precedence.
                    </p>
                  )}
                  <YearGrid
                    year={currentYear}
                    elapsed={elapsedDays}
                    isCurrentYear={currentYear === now.getFullYear()}
                    chapters={profile.lifeChapters ?? noChapters}
                    markers={markers}
                    label={`${elapsedDays} completed days out of ${daysInYear} days in ${currentYear}`}
                  />
                </>
              ) : (
                <>
                  <div className="retention-visual-title">
                    <h2>Life in weeks</h2>
                    {age !== null && age >= 0 && (
                      <GridLegend markers={markers} />
                    )}
                  </div>
                  {age === null || age < 0 ? (
                    <div>
                      <p className="retention-note">
                        Add a birth date for a private view, or try a sample.
                        Your horizon is a planning choice.
                      </p>
                      <button type="button" onClick={() => setSample(true)}>
                        Try a sample map
                      </button>
                    </div>
                  ) : (
                    <>
                      {sample && !profile.birthDate && (
                        <p className="retention-note">
                          Sample map{" "}
                          <button
                            type="button"
                            onClick={() => setSample(false)}
                          >
                            Clear sample
                          </button>
                        </p>
                      )}
                      <dl className="retention-periods">
                        <div>
                          <dt>Age</dt>
                          <dd>
                            {age} {age === 1 ? "year" : "years"}
                          </dd>
                        </div>
                        <div>
                          <dt>Weeks elapsed</dt>
                          <dd>{elapsedWeeks.toLocaleString()}</dd>
                        </div>
                        <div>
                          <dt>Planning horizon</dt>
                          <dd>{horizonYears} years</dd>
                        </div>
                      </dl>
                      {horizonEnd && today >= horizonEnd && (
                        <p className="retention-note">
                          You’ve reached this planning horizon. You can choose a
                          longer one at any time.
                        </p>
                      )}
                      <TimeGrid
                        start={birthDate!}
                        chapters={profile.lifeChapters ?? noChapters}
                        total={totalWeeks}
                        filled={elapsedWeeks}
                        palette={palette}
                        markers={markers}
                        label={`${Math.min(elapsedWeeks, totalWeeks).toLocaleString()} completed weeks in a ${totalWeeks.toLocaleString()} week planning horizon`}
                      />
                      <p className="retention-note">
                        52 weeks per row. Labels show approximate years.
                      </p>
                    </>
                  )}
                </>
              )}
              <MarkerList markers={markers} />
            </div>
            <aside
              className="retention-visual-options"
              aria-label="Visualizer options"
            >
              <div className="button-row">
                <button
                  type="button"
                  aria-expanded={advanced === "customize"}
                  onClick={() =>
                    setAdvanced(advanced === "customize" ? null : "customize")
                  }
                >
                  Customize
                </button>
                <button
                  type="button"
                  aria-expanded={advanced === "export"}
                  onClick={() =>
                    setAdvanced(advanced === "export" ? null : "export")
                  }
                >
                  Export poster
                </button>
              </div>
              {view === "weeks" &&
                (!profile.birthDate || advanced === "customize") && (
                  <>
                    <p className="retention-note">
                      Set a planning horizon that gives your milestones and
                      plans a frame of reference.
                    </p>
                    <BirthDateField
                      key={profile.birthDate}
                      value={profile.birthDate}
                      min={birthMin}
                      max={localDate(today)}
                      onSave={(birthDate) =>
                        onProfileChange(
                          (current) => ({ ...current, birthDate }),
                          false,
                        )
                      }
                    />
                    <label>
                      Planning horizon in years
                      <input
                        type="number"
                        min={1}
                        max={150}
                        step={1}
                        key={horizonYears}
                        defaultValue={horizonYears}
                        onBlur={(event) => {
                          if (
                            event.target.value &&
                            event.target.validity.valid
                          ) {
                            const horizonYears = Number(event.target.value);
                            onProfileChange((current) => ({
                              ...current,
                              horizonYears,
                            }));
                          } else {
                            event.target.value = String(horizonYears);
                          }
                        }}
                        onKeyDown={(event) => {
                          if (event.key === "Enter") event.currentTarget.blur();
                        }}
                      />
                    </label>
                  </>
                )}
              {advanced === "customize" && (
                <>
                  <label>
                    Grid color
                    <select
                      value={palette ?? ""}
                      onChange={(event) => {
                        const visualizerPalette = event.target.value as
                          GridPaletteName | "";
                        onProfileChange((current) => ({
                          ...current,
                          visualizerPalette: visualizerPalette || undefined,
                        }));
                      }}
                    >
                      <option value="">Workspace theme</option>
                      {Object.entries(gridPalettes).map(([value, { name }]) => (
                        <option key={value} value={value}>
                          {name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="retention-checkbox">
                    <input
                      type="checkbox"
                      checked={profile.showVisualizerMilestones ?? true}
                      onChange={(event) => {
                        const showVisualizerMilestones = event.target.checked;
                        onProfileChange((current) => ({
                          ...current,
                          showVisualizerMilestones,
                        }));
                      }}
                    />{" "}
                    Show personal milestones
                  </label>
                </>
              )}
              {advanced === "export" &&
                (view === "year" ? (
                  <ShareButton
                    key="year"
                    eyebrow="Year in days"
                    title={`${currentYear} in days`}
                    detail={`${elapsedDays} of ${daysInYear} days complete`}
                    label="Save year poster"
                    theme={theme}
                    dateGrid={{
                      filled: elapsedDays,
                      total: daysInYear,
                      columns: 28,
                      color: exportColor,
                      ...exportAnnotations,
                      current:
                        currentYear === now.getFullYear()
                          ? elapsedDays
                          : undefined,
                      months: Array.from({ length: 12 }, (_, month) => ({
                        label: new Intl.DateTimeFormat(undefined, {
                          month: "short",
                        }).format(new Date(currentYear, month, 1)),
                        length: new Date(currentYear, month + 1, 0).getDate(),
                      })),
                    }}
                  />
                ) : (
                  age !== null &&
                  age >= 0 && (
                    <ShareButton
                      key="weeks"
                      eyebrow="Life in weeks"
                      title="Life in weeks"
                      detail={`${elapsedWeeks.toLocaleString()} weeks elapsed · ${horizonYears}-year planning horizon`}
                      label="Save planning poster"
                      theme={theme}
                      dateGrid={{
                        filled: Math.min(elapsedWeeks, totalWeeks),
                        total: totalWeeks,
                        columns: 52,
                        color: exportColor,
                        ...exportAnnotations,
                        current:
                          elapsedWeeks < totalWeeks ? elapsedWeeks : undefined,
                      }}
                    />
                  )
                ))}
            </aside>
          </div>
        </section>
        <section
          className="retention-panel retention-wide journey-overview"
          aria-labelledby="journey-story"
        >
          <h2 id="journey-story">Your story</h2>
          {profile.lifeChapters?.length || profile.milestones.length ? (
            <ul
              className="journey-moments"
              aria-label="Chapters and milestones"
            >
              {[
                ...(profile.lifeChapters ?? []).map((chapter) => ({
                  id: chapter.id,
                  title: chapter.title,
                  date: chapter.start,
                  color: chapterColors[chapter.color],
                  end: chapter.end,
                })),
                ...profile.milestones.map((milestone) => ({
                  id: milestone.id,
                  title: milestone.title,
                  date: milestone.date,
                  color: "#c5a46d",
                  end: undefined,
                })),
              ]
                .sort((a, b) => a.date.localeCompare(b.date))
                .map((moment) => (
                  <li
                    key={moment.id}
                    style={{ borderInlineStartColor: moment.color }}
                  >
                    <time dateTime={moment.date}>
                      {dateFormat.format(civilDate(moment.date)!)}
                      {moment.end &&
                        ` – ${dateFormat.format(civilDate(moment.end)!)}`}
                    </time>
                    <strong>{moment.title}</strong>
                  </li>
                ))}
            </ul>
          ) : (
            <p className="retention-note">
              Give a chapter a name or mark a moment you want to remember.
            </p>
          )}
          <div className="button-row">
            <button
              type="button"
              aria-expanded={editingStory}
              onClick={() => setEditingStory(!editingStory)}
            >
              Add moment
            </button>
          </div>
        </section>
        {editingStory && (
          <>
            <div
              className="retention-wide button-row"
              role="group"
              aria-label="Moment type"
            >
              <button
                type="button"
                aria-pressed={momentKind === "chapter"}
                onClick={() => setMomentKind("chapter")}
              >
                Chapters
              </button>
              <button
                type="button"
                aria-pressed={momentKind === "milestone"}
                onClick={() => setMomentKind("milestone")}
              >
                Milestones
              </button>
            </div>
            {momentKind === "chapter" && (
              <LifeChapters
                chapters={profile.lifeChapters ?? noChapters}
                change={onProfileChange}
              />
            )}
            {momentKind === "milestone" && (
              <Milestones
                items={profile.milestones}
                onChange={(update) =>
                  onProfileChange((current) => ({
                    ...current,
                    milestones: update(current.milestones),
                  }))
                }
                today={today}
              />
            )}
          </>
        )}
      </div>
    </>
  );
}

export function Retention(props: RetentionProps) {
  return (
    <div className="retention">
      {props.page === "today" && <Dashboard {...props} />}
      {props.page === "investments" && <Investments {...props} />}
      {props.page === "visualizer" && <Visualizer {...props} />}
    </div>
  );
}
