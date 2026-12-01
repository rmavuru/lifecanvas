import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";
import {
  addDays,
  anniversary,
  calendarDaysBetween,
  civilDate,
  elapsedFraction,
  localDate,
  startOfWeek,
} from "./calendar";
import type { FocusRecord, Goal, Profile } from "./data";
import { downloadShareCard } from "./share";
import "./retention.css";

type Change<T> = (update: (current: T) => T) => void;

type RetentionProps = {
  page: "today" | "investments" | "visualizer";
  sessions: FocusRecord[];
  goals: Goal[];
  profile: Profile;
  onGoalsChange: Change<Goal[]>;
  onProfileChange: Change<Profile>;
  navigateToFocus: () => void;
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
const decimal = new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 });
const hourTargetFormat = new Intl.NumberFormat(undefined, {
  maximumFractionDigits: 2,
});

function formatHours(ms: number) {
  const minutes = Math.floor(ms / 60_000);
  if (ms > 0 && minutes === 0) return "<1 min";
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
  eyebrow,
  title,
  detail,
  label,
  dateGrid,
}: {
  eyebrow: string;
  title: string;
  detail: string;
  label: string;
  dateGrid?: { filled: number; total: number; columns: number };
}) {
  const [status, setStatus] = useState("");
  async function download() {
    try {
      await downloadShareCard({ eyebrow, title, detail, dateGrid });
      setStatus("Image download started.");
    } catch {
      setStatus("The image could not be saved.");
    }
  }

  return (
    <div className="retention-share">
      <button
        type="button"
        className="retention-button retention-secondary"
        onClick={() => void download()}
      >
        {label}
      </button>
      {status && (
        <p className="retention-note" role="status">
          {status}
        </p>
      )}
    </div>
  );
}

function Milestones({
  items,
  onChange,
  today,
  upcomingOnly = false,
}: {
  items: Profile["milestones"];
  onChange: Change<Profile["milestones"]>;
  today: Date;
  upcomingOnly?: boolean;
}) {
  const [draft, setDraft] = useState({ id: "", title: "", date: "" });
  const [editing, setEditing] = useState(false);
  const headingId = useId();
  const [error, setError] = useState("");
  const sorted = [...items]
    .filter((item) => !upcomingOnly || item.date >= localDate(today))
    .sort((a, b) => a.date.localeCompare(b.date));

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
        <h2 id={headingId}>
          {upcomingOnly ? "Upcoming milestones" : "Milestone timeline"}
        </h2>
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
          <label>
            Milestone date
            <input
              required
              type="date"
              min="1900-01-01"
              max="9999-12-31"
              value={draft.date}
              onChange={(event) =>
                setDraft({ ...draft, date: event.target.value })
              }
            />
          </label>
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

function Dashboard({
  sessions,
  profile,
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
  const today = addDays(now, 0);
  const week = startOfWeek(now);
  const year = new Date(now.getFullYear(), 0, 1);
  const greeting =
    now.getHours() < 12
      ? "Good morning"
      : now.getHours() < 18
        ? "Good afternoon"
        : "Good evening";
  const priorities = prioritiesFor(profile, date);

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
            onClick={navigateToFocus}
          >
            Open Focus Studio
          </button>
        </div>
        <time className="retention-clock" dateTime={now.toISOString()}>
          {clockFormat.format(now)}
        </time>
      </header>
      <div className="retention-grid">
        <section className="retention-panel">
          <h2>Today’s focus</h2>
          <strong className="retention-value">
            {formatHours(todayDuration)}
          </strong>
          <p>
            {todaySessions.length === 1
              ? "1 completed session"
              : `${todaySessions.length} completed sessions`}
          </p>
          {todaySessions.length > 0 && (
            <ShareButton
              eyebrow="Daily focus"
              title={`${formatHours(todayDuration)} of intentional time`}
              detail={`${todaySessions.length} completed ${todaySessions.length === 1 ? "session" : "sessions"}`}
              label="Save achievement card"
            />
          )}
        </section>
        <section className="retention-panel">
          <h2>Time in perspective</h2>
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
        </section>
        <section className="retention-panel">
          <h2>Today’s priorities</h2>
          <div className="retention-priorities">
            {[0, 1, 2].map((index) => (
              <label key={index}>
                <span>Priority {index + 1}</span>
                <input
                  maxLength={120}
                  value={priorities[index] ?? ""}
                  onChange={(event) => {
                    const value = event.target.value;
                    onProfileChange((current) => {
                      const currentPriorities = prioritiesFor(current, date);
                      const priorities = Array.from(
                        { length: 3 },
                        (_, position) =>
                          position === index
                            ? value
                            : (currentPriorities[position] ?? ""),
                      );
                      return { ...current, priorities, priorityDate: date };
                    });
                  }}
                />
              </label>
            ))}
          </div>
        </section>
        <Milestones
          items={profile.milestones}
          onChange={(update) =>
            onProfileChange((current) => ({
              ...current,
              milestones: update(current.milestones),
            }))
          }
          today={today}
          upcomingOnly
        />
        <section className="retention-panel">
          <h2>Personalize your greeting</h2>
          <label className="retention-inline-label">
            Your name
            <input
              maxLength={45}
              value={profile.name}
              autoComplete="given-name"
              onChange={(event) => {
                const name = event.target.value;
                onProfileChange((current) => ({ ...current, name }));
              }}
            />
          </label>
        </section>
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

function SessionHistory({
  sessions,
  goals,
}: Pick<RetentionProps, "sessions" | "goals">) {
  const [showAll, setShowAll] = useState(false);
  const ordered = useMemo(
    () => [...sessions].sort((a, b) => b.completedAt - a.completedAt),
    [sessions],
  );
  const goalTitles = useMemo(
    () => new Map(goals.map((goal) => [goal.id, goal.title])),
    [goals],
  );
  return (
    <section className="retention-panel retention-wide">
      <h2>Session history</h2>
      {ordered.length === 0 ? (
        <p className="retention-note">
          Completed focus sessions will appear here.
        </p>
      ) : (
        <ul className="retention-list">
          {(showAll ? ordered : ordered.slice(0, 10)).map((record) => {
            const date = new Date(record.completedAt);
            const goal = record.goalId
              ? goalTitles.get(record.goalId)
              : undefined;
            return (
              <li key={record.id}>
                <div>
                  <strong>{record.intention || record.category}</strong>
                  {(goal || record.intention) && (
                    <span>
                      {[record.intention && record.category, goal]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  )}
                </div>
                <time dateTime={date.toISOString()}>
                  {dateFormat.format(date)}
                </time>
                <strong>{formatHours(record.durationMs)}</strong>
              </li>
            );
          })}
        </ul>
      )}
      {ordered.length > 10 && (
        <button
          type="button"
          className="retention-button retention-secondary"
          onClick={() => setShowAll(!showAll)}
        >
          {showAll
            ? "Show recent sessions"
            : `Show all ${ordered.length} sessions`}
        </button>
      )}
    </section>
  );
}

function Investments({
  sessions,
  goals,
  onGoalsChange,
  navigateToFocus,
}: RetentionProps) {
  const now = useNow(30_000);
  const [draft, setDraft] = useState<{
    id: string;
    title: string;
    hours: string;
  } | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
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

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft) return;
    const hours = Number(draft.hours);
    const title = draft.title.trim();
    if (!title || !Number.isFinite(hours) || hours < 0.01 || hours > 100_000) {
      setError(
        "Enter a goal name and a target between 0.01 and 100,000 hours.",
      );
      return;
    }
    if (draft.id) {
      onGoalsChange((current) =>
        current.map((item) =>
          item.id === draft.id ? { ...item, title, targetHours: hours } : item,
        ),
      );
    } else {
      const goal = {
        id: crypto.randomUUID(),
        title,
        targetHours: hours,
        createdAt: Date.now(),
      };
      onGoalsChange((current) => [...current, goal]);
    }
    setNotice(
      draft.id
        ? "Goal updated."
        : "Goal created. You can attach a focus session to it in Focus Studio.",
    );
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
        <button
          type="button"
          className="retention-button"
          onClick={() => {
            setError("");
            setDraft({ id: "", title: "", hours: "" });
          }}
        >
          New goal
        </button>
      </header>
      <div className="retention-grid">
        {draft && (
          <section className="retention-panel retention-wide">
            <h2>{draft.id ? "Edit goal" : "New goal"}</h2>
            <form className="retention-form" onSubmit={save}>
              <label>
                Goal name
                <input
                  autoFocus
                  placeholder="Read more books"
                  required
                  maxLength={90}
                  value={draft.title}
                  onChange={(event) =>
                    setDraft({ ...draft, title: event.target.value })
                  }
                />
              </label>
              <label>
                Target hours
                <input
                  required
                  type="number"
                  min="0.01"
                  max="100000"
                  step="any"
                  value={draft.hours}
                  onChange={(event) =>
                    setDraft({ ...draft, hours: event.target.value })
                  }
                />
              </label>
              {error && (
                <p className="retention-error" role="alert">
                  {error}
                </p>
              )}
              <div className="retention-actions">
                <button className="retention-button" type="submit">
                  Save goal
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
                onClick={navigateToFocus}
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
            <ul className="retention-goals">
              {goals.map((goal) => {
                const total = goalTotals.get(goal.id) ?? 0;
                const fraction = total / (goal.targetHours * 3_600_000);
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
                      <button
                        type="button"
                        className="retention-text-button"
                        aria-label={`Edit ${goal.title}`}
                        onClick={() => {
                          setError("");
                          setDraft({
                            id: goal.id,
                            title: goal.title,
                            hours: String(goal.targetHours),
                          });
                        }}
                      >
                        Edit
                      </button>
                    </div>
                    <Progress
                      label={`${hourTargetFormat.format(goal.targetHours)} hr target`}
                      fraction={fraction}
                      detail={formatHours(total)}
                    />
                    {marker && <p className="retention-marker">{marker}</p>}
                    {total > 0 && (
                      <p className="retention-note">
                        The progress image includes this goal’s name.
                      </p>
                    )}
                    {total > 0 && (
                      <ShareButton
                        eyebrow="Life Investments"
                        title={goal.title}
                        detail={`${formatHours(total)} invested toward ${hourTargetFormat.format(goal.targetHours)} hours`}
                        label="Save progress card"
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
        <SessionHistory sessions={sessions} goals={goals} />
      </div>
    </>
  );
}

function TimeGrid({
  total,
  filled,
  columns,
  label,
}: {
  total: number;
  filled: number;
  columns: number;
  label: string;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const rows = Math.ceil(total / columns);
  const pitch = 12;

  useEffect(() => {
    const node = canvas.current;
    const context = node?.getContext("2d");
    if (!node || !context) return;

    function draw() {
      if (!node || !context) return;
      const styles = getComputedStyle(node);
      const past =
        styles.getPropertyValue("--retention-grid-past").trim() || "#387b69";
      const future =
        styles.getPropertyValue("--retention-grid-future").trim() || "#dbe8e1";
      context.clearRect(0, 0, node.width, node.height);
      for (let index = 0; index < total; index += 1) {
        const x = (index % columns) * pitch + 1;
        const y = Math.floor(index / columns) * pitch + 1;
        context.fillStyle = index < filled ? past : future;
        context.beginPath();
        context.roundRect(x, y, pitch - 3, pitch - 3, 2);
        context.fill();
      }
    }

    draw();
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    media.addEventListener("change", draw);
    const observer = new MutationObserver(draw);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    return () => {
      observer.disconnect();
      media.removeEventListener("change", draw);
    };
  }, [columns, filled, total]);

  return (
    <>
      <canvas
        ref={canvas}
        className="retention-time-grid"
        role="img"
        aria-label={label}
        width={columns * pitch}
        height={rows * pitch}
      >
        {label}
      </canvas>
      <div className="retention-legend">
        <span className="retention-swatch" data-level="3" aria-hidden="true" />
        <span>Elapsed</span>
        <span className="retention-swatch" data-level="0" aria-hidden="true" />
        <span>Ahead</span>
      </div>
    </>
  );
}

function Visualizer({ profile, onProfileChange }: RetentionProps) {
  const now = useNow(30_000);
  const [view, setView] = useState<"year" | "weeks">(() =>
    new URLSearchParams(window.location.search).get("view") === "weeks"
      ? "weeks"
      : "year",
  );
  const birthDate = civilDate(profile.birthDate);
  const currentYear = now.getFullYear();
  const first = new Date(currentYear, 0, 1);
  const next = new Date(currentYear + 1, 0, 1);
  const daysInYear = calendarDaysBetween(first, next);
  const elapsedDays = calendarDaysBetween(first, now);
  const today = addDays(now, 0);
  const yearsSinceBirth = birthDate ? currentYear - birthDate.getFullYear() : 0;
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

  return (
    <>
      <header className="retention-hero">
        <div>
          <h1>Life Visualizer</h1>
          <p>See the time that has passed and make room for what’s ahead.</p>
        </div>
      </header>
      <div className="retention-grid">
        <section className="retention-panel retention-wide">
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
              Year in days
            </button>
            <button
              type="button"
              aria-pressed={view === "weeks"}
              onClick={() => setView("weeks")}
            >
              Life in weeks
            </button>
          </div>
          {view === "year" ? (
            <>
              <h2>{currentYear} in days</h2>
              <p>
                {elapsedDays} of {daysInYear} days complete.{" "}
                {daysInYear - elapsedDays} days remain, including today.
              </p>
              <TimeGrid
                total={daysInYear}
                filled={elapsedDays}
                columns={28}
                label={`${elapsedDays} completed days out of ${daysInYear} days in ${currentYear}`}
              />
              <ShareButton
                eyebrow="Year in days"
                title={`${currentYear} in days`}
                detail={`${elapsedDays} of ${daysInYear} days complete`}
                label="Save year poster"
                dateGrid={{
                  filled: elapsedDays,
                  total: daysInYear,
                  columns: 28,
                }}
              />
            </>
          ) : (
            <>
              <h2>Life in weeks</h2>
              <p>
                The planning horizon is an age you choose. Use it to give your
                milestones and plans a frame of reference.
              </p>
              <div className="retention-form">
                <label>
                  Birth date
                  <input
                    type="date"
                    min={birthMin}
                    max={localDate(today)}
                    value={profile.birthDate}
                    onChange={(event) => {
                      const birthDate = event.target.value;
                      if (event.target.validity.valid)
                        onProfileChange((current) => ({
                          ...current,
                          birthDate,
                        }));
                    }}
                  />
                </label>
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
                      if (event.target.value && event.target.validity.valid) {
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
              </div>
              {age === null || age < 0 ? (
                <p className="retention-note">
                  Add your birth date to see your age and week grid.
                </p>
              ) : (
                <>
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
                    total={totalWeeks}
                    filled={elapsedWeeks}
                    columns={52}
                    label={`${Math.min(elapsedWeeks, totalWeeks).toLocaleString()} completed weeks in a ${totalWeeks.toLocaleString()} week planning horizon`}
                  />
                  <p className="retention-note">
                    The poster shows weeks elapsed and your chosen horizon.
                  </p>
                  <ShareButton
                    eyebrow="Life in weeks"
                    title="Life in weeks"
                    detail={`${elapsedWeeks.toLocaleString()} weeks elapsed · ${horizonYears}-year planning horizon`}
                    label="Save planning poster"
                    dateGrid={{
                      filled: Math.min(elapsedWeeks, totalWeeks),
                      total: totalWeeks,
                      columns: 52,
                    }}
                  />
                </>
              )}
            </>
          )}
        </section>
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
