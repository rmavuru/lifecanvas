import { pasteLocalDate } from "./date-entry";
import { useMemo, useState } from "react";
import { civilDate, localDate } from "./calendar";
import type { FocusRecord, Goal } from "./data";
import { formatTimer } from "./timer";
import "./session-history.css";

export function SessionHistory({
  sessions,
  goals,
  change,
  exportCard,
}: {
  sessions: FocusRecord[];
  goals: Goal[];
  change: (id: string, replacement: FocusRecord | null) => Promise<boolean>;
  exportCard?: (record: FocusRecord) => React.ReactNode;
}) {
  const [all, setAll] = useState(false);
  const [page, setPage] = useState(0);
  const [from, setFrom] = useState("");
  const [through, setThrough] = useState("");
  const [goal, setGoal] = useState("");
  const [activity, setActivity] = useState("");
  const [editing, setEditing] = useState<FocusRecord>();
  const [deleting, setDeleting] = useState<FocusRecord>();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const ordered = useMemo(
    () => [...sessions].sort((a, b) => b.completedAt - a.completedAt),
    [sessions],
  );
  const filtered = useMemo(
    () =>
      all
        ? ordered.filter((item) => {
            const day = localDate(new Date(item.completedAt));
            return (
              (!from || day >= from) &&
              (!through || day <= through) &&
              (!goal || item.goalId === goal) &&
              (!activity ||
                item.category
                  .toLocaleLowerCase()
                  .includes(activity.toLocaleLowerCase()))
            );
          })
        : ordered,
    [all, ordered, from, through, goal, activity],
  );
  const pages = Math.max(1, Math.ceil(filtered.length / 25));
  const pageIndex = Math.min(page, pages - 1);
  const visible = all
    ? filtered.slice(pageIndex * 25, (pageIndex + 1) * 25)
    : ordered.slice(0, 5);
  const goalTitles = useMemo(
    () => new Map(goals.map((item) => [item.id, item.title])),
    [goals],
  );

  async function persist(id: string, replacement: FocusRecord | null) {
    setPending(true);
    setError("");
    if (await change(id, replacement)) {
      setEditing(undefined);
      setDeleting(undefined);
    } else setError("The session could not be saved. Try again.");
    setPending(false);
  }

  return (
    <section
      className="retention-panel retention-wide session-history"
      aria-label={all ? "Full session history" : "Recent sessions"}
    >
      <h2>{all ? "Session history" : "Recent sessions"}</h2>
      {all && (
        <div className="retention-actions history-filters">
          <label>
            From
            <input
              type="date"
              onPaste={(event) =>
                pasteLocalDate(event, (value) => {
                  setFrom(value);
                  setPage(0);
                })
              }
              value={from}
              onChange={(event) => {
                setFrom(event.target.value);
                setPage(0);
              }}
            />
          </label>
          <label>
            Through
            <input
              type="date"
              onPaste={(event) =>
                pasteLocalDate(event, (value) => {
                  setThrough(value);
                  setPage(0);
                })
              }
              value={through}
              onChange={(event) => {
                setThrough(event.target.value);
                setPage(0);
              }}
            />
          </label>
          <label>
            Activity
            <input
              value={activity}
              onChange={(event) => {
                setActivity(event.target.value);
                setPage(0);
              }}
            />
          </label>
          <label>
            Goal
            <select
              value={goal}
              onChange={(event) => {
                setGoal(event.target.value);
                setPage(0);
              }}
            >
              <option value="">All goals</option>
              {goals.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.title}
                </option>
              ))}
            </select>
          </label>
        </div>
      )}
      {!visible.length && (
        <p>
          {sessions.length
            ? "No sessions match these filters."
            : "Completed focus sessions will appear here."}
        </p>
      )}
      {error && <p role="alert">{error}</p>}
      {visible.length > 0 && (
        <ul className="retention-list">
          {visible.map((item) => (
            <li key={item.id}>
              <div>
                <strong>{item.intention || item.category}</strong>
                <p>
                  {[
                    item.intention && item.category,
                    goalTitles.get(item.goalId ?? ""),
                    item.source === "manual" ? "Manual entry" : "Focus timer",
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>
              <time dateTime={new Date(item.completedAt).toISOString()}>
                {new Date(item.completedAt).toLocaleDateString(undefined, {
                  dateStyle: "medium",
                })}
              </time>
              <strong>{formatTimer(item.durationMs, false)}</strong>
              {exportCard?.(item)}
              {all && (
                <div className="button-row">
                  <button
                    type="button"
                    aria-label={`Edit ${item.category} session`}
                    onClick={() => {
                      setEditing(item);
                      setDeleting(undefined);
                      setError("");
                    }}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${item.category} session`}
                    onClick={() => {
                      setDeleting(item);
                      setEditing(undefined);
                      setError("");
                    }}
                  >
                    Delete
                  </button>
                </div>
              )}
              {deleting?.id === item.id && (
                <div className="button-row">
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => void persist(item.id, null)}
                  >
                    Confirm deletion
                  </button>
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => setDeleting(undefined)}
                  >
                    Cancel
                  </button>
                </div>
              )}
              {editing?.id === item.id && (
                <form
                  className="retention-form"
                  onSubmit={(event) => {
                    event.preventDefault();
                    const fields = new FormData(event.currentTarget);
                    const date = civilDate(String(fields.get("date")));
                    const category = String(fields.get("activity")).trim();
                    const seconds = Number(fields.get("seconds"));
                    if (
                      !date ||
                      !category ||
                      !Number.isInteger(seconds) ||
                      seconds < 1 ||
                      seconds > 86_400 ||
                      localDate(date) > localDate(new Date())
                    ) {
                      setError(
                        "Enter an activity, a valid date, and 1–86,400 seconds.",
                      );
                      return;
                    }
                    date.setHours(12);
                    void persist(item.id, {
                      ...item,
                      category,
                      completedAt:
                        localDate(date) ===
                        localDate(new Date(item.completedAt))
                          ? item.completedAt
                          : date.getTime(),
                      durationMs: seconds * 1000,
                      goalId: String(fields.get("goal")) || undefined,
                    });
                  }}
                >
                  <label>
                    Activity
                    <input
                      required
                      name="activity"
                      defaultValue={item.category}
                      maxLength={100}
                    />
                  </label>
                  <label>
                    Session date
                    <input
                      required
                      name="date"
                      type="date"
                      onPaste={(event) => pasteLocalDate(event)}
                      defaultValue={localDate(new Date(item.completedAt))}
                    />
                  </label>
                  <label>
                    Duration in seconds
                    <input
                      required
                      name="seconds"
                      type="number"
                      min="1"
                      max="86400"
                      defaultValue={Math.max(
                        1,
                        Math.round(item.durationMs / 1000),
                      )}
                    />
                  </label>
                  <label>
                    Linked goal
                    <select name="goal" defaultValue={item.goalId ?? ""}>
                      <option value="">No goal</option>
                      {goals.map((entry) => (
                        <option key={entry.id} value={entry.id}>
                          {entry.title}
                        </option>
                      ))}
                    </select>
                  </label>
                  <div className="button-row">
                    <button disabled={pending}>Save session</button>
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() => setEditing(undefined)}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}
            </li>
          ))}
        </ul>
      )}
      {all && pages > 1 && (
        <div
          className="button-row"
          aria-label="History pagination"
          role="group"
        >
          <button
            type="button"
            disabled={pageIndex === 0}
            onClick={() => setPage(pageIndex - 1)}
          >
            Previous page
          </button>
          <span>
            Page {pageIndex + 1} of {pages}
          </span>
          <button
            type="button"
            disabled={pageIndex >= pages - 1}
            onClick={() => setPage(pageIndex + 1)}
          >
            Next page
          </button>
        </div>
      )}
      {sessions.length > 0 && (
        <button
          type="button"
          onClick={() => {
            setAll(!all);
            setPage(0);
            setEditing(undefined);
            setDeleting(undefined);
          }}
        >
          {all ? "Show recent sessions" : "View all history"}
        </button>
      )}
    </section>
  );
}
