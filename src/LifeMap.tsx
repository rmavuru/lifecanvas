import { pasteLocalDate } from "./date-entry";
import { useRef, useState, type FormEvent } from "react";
import { civilDate } from "./calendar";
import type { GoalRoutineSettings, Profile } from "./data";

import { chapterColors, type LifeChapter } from "./chapters";

export function LifeChapters({
  chapters,
  change,
}: {
  chapters: LifeChapter[];
  change: (update: (profile: Profile) => Profile) => void;
}) {
  const [editing, setEditing] = useState<LifeChapter | null>(null);
  const [error, setError] = useState("");
  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing) return;
    const chapter = { ...editing, title: editing.title.trim() };
    if (
      !chapter.title ||
      !civilDate(chapter.start) ||
      !civilDate(chapter.end) ||
      chapter.end < chapter.start
    ) {
      setError(
        "Add a title and choose an end date on or after the start date.",
      );
      return;
    }
    change((profile) => ({
      ...profile,
      lifeChapters: [
        ...(profile.lifeChapters ?? []).filter(
          (item) => item.id !== chapter.id,
        ),
        chapter,
      ].sort((a, b) => a.start.localeCompare(b.start)),
    }));
    setEditing(null);
    setError("");
  }
  return (
    <section className="retention-panel">
      <div className="retention-panel-heading">
        <h2>Life chapters</h2>
        {!editing && chapters.length < 30 && (
          <button
            type="button"
            onClick={() =>
              setEditing({
                id: crypto.randomUUID(),
                title: "",
                start: "",
                end: "",
                color: "jade",
              })
            }
          >
            Add chapter
          </button>
        )}
      </div>
      <p className="retention-note">
        Color periods such as school, a move, or a new project. When chapters
        overlap, the later start takes precedence.
      </p>
      {chapters.length > 0 && (
        <ul className="retention-list">
          {chapters.map((chapter) => (
            <li key={chapter.id}>
              <strong>
                <span
                  className="life-map-swatch"
                  style={{ background: chapterColors[chapter.color] }}
                  aria-hidden="true"
                />
                {chapter.title}
              </strong>
              <span>
                {chapter.start} to {chapter.end}
              </span>
              <button
                type="button"
                onClick={() => {
                  setEditing(chapter);
                  setError("");
                }}
              >
                Edit {chapter.title}
              </button>
            </li>
          ))}
        </ul>
      )}
      {editing && (
        <form className="retention-form" onSubmit={save}>
          <label>
            Chapter title{" "}
            <input
              required
              maxLength={80}
              value={editing.title}
              onChange={(event) =>
                setEditing({ ...editing, title: event.target.value })
              }
            />
          </label>
          <label>
            Start date{" "}
            <input
              type="date"
              required
              value={editing.start}
              onPaste={(event) =>
                pasteLocalDate(event, (value) =>
                  setEditing({ ...editing, start: value }),
                )
              }
              onChange={(event) =>
                setEditing({ ...editing, start: event.target.value })
              }
            />
          </label>
          <label>
            End date{" "}
            <input
              type="date"
              required
              min={editing.start || undefined}
              value={editing.end}
              onPaste={(event) =>
                pasteLocalDate(event, (value) =>
                  setEditing({ ...editing, end: value }),
                )
              }
              onChange={(event) =>
                setEditing({ ...editing, end: event.target.value })
              }
            />
          </label>
          <label>
            Chapter color{" "}
            <select
              value={editing.color}
              onChange={(event) =>
                setEditing({
                  ...editing,
                  color: event.target.value as LifeChapter["color"],
                })
              }
            >
              <option value="jade">Jade</option>
              <option value="indigo">Indigo</option>
              <option value="amber">Amber</option>
              <option value="rose">Rose</option>
            </select>
          </label>
          {error && <p role="alert">{error}</p>}
          <div className="button-row">
            <button type="submit">Save chapter</button>
            <button
              type="button"
              onClick={() => {
                setEditing(null);
                setError("");
              }}
            >
              Cancel
            </button>
            {chapters.some((chapter) => chapter.id === editing.id) && (
              <button
                type="button"
                onClick={() => {
                  const id = editing.id;
                  change((profile) => ({
                    ...profile,
                    lifeChapters: profile.lifeChapters?.filter(
                      (chapter) => chapter.id !== id,
                    ),
                  }));
                  setEditing(null);
                  setError("");
                }}
              >
                Remove chapter
              </button>
            )}
          </div>
        </form>
      )}
    </section>
  );
}

export function GoalRoutine({
  title,
  remaining,
  routine,
  save,
  startFocus,
  logTime,
}: {
  title: string;
  remaining: number;
  routine?: GoalRoutineSettings;
  save: (routine: GoalRoutineSettings) => Promise<boolean>;
  startFocus: (minutes?: number) => void;
  logTime: () => void;
}) {
  const [minutes, setMinutes] = useState(String(routine?.minutes ?? 30));
  const [days, setDays] = useState(String(routine?.sessionsPerWeek ?? 5));
  const [edited, setEdited] = useState(false);
  const [failed, setFailed] = useState(false);
  const pending = useRef<{ key: string; promise: Promise<boolean> } | null>(
    null,
  );
  const valid =
    /^\d+$/.test(minutes) &&
    Number(minutes) >= 1 &&
    Number(minutes) <= 180 &&
    /^\d+$/.test(days) &&
    Number(days) >= 1 &&
    Number(days) <= 168;
  const draft = valid
    ? { minutes: Number(minutes), sessionsPerWeek: Number(days) }
    : undefined;
  const current = (edited && draft) || routine;
  const weeklyMinutes = draft ? draft.minutes * draft.sessionsPerWeek : 0;
  const weekly = weeklyMinutes / 60;
  const number = new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 });
  const label = current
    ? `Start ${current.minutes}-minute focus`
    : "Start focus";

  async function commit() {
    if (!edited || !draft) return true;
    if (
      routine?.minutes === draft.minutes &&
      routine.sessionsPerWeek === draft.sessionsPerWeek
    )
      return true;
    const key = `${draft.minutes}/${draft.sessionsPerWeek}`;
    if (pending.current?.key === key) return pending.current.promise;
    const promise = save(draft).then((saved) => {
      if (pending.current?.key === key) {
        pending.current = null;
        setFailed(!saved);
      }
      return saved;
    });
    pending.current = { key, promise };
    return promise;
  }

  return (
    <>
      <div className="retention-actions">
        <button
          type="button"
          className="retention-button"
          aria-label={`${label} for ${title}`}
          onClick={async () => {
            if (await commit()) startFocus(current?.minutes);
          }}
        >
          {label}
        </button>
        <button
          type="button"
          className="retention-text-button"
          aria-label={`Log time for ${title}`}
          onClick={logTime}
        >
          Log time
        </button>
      </div>
      <details>
        <summary>Plan my routine</summary>
        <form
          className="retention-form"
          onSubmit={(event) => {
            event.preventDefault();
            void commit();
          }}
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget))
              void commit();
          }}
        >
          <label>
            Minutes per session
            <input
              type="number"
              min="1"
              max="180"
              required
              aria-invalid={!valid && edited}
              value={minutes}
              onChange={(event) => {
                setMinutes(event.target.value);
                setEdited(true);
              }}
            />
          </label>
          <label>
            Sessions per week
            <input
              type="number"
              min="1"
              max="168"
              required
              aria-invalid={!valid && edited}
              value={days}
              onChange={(event) => {
                setDays(event.target.value);
                setEdited(true);
              }}
            />
          </label>
        </form>
        <p className="retention-note" role="status">
          {failed
            ? "The routine could not be saved. Try again."
            : !valid && edited
              ? "Enter 1–180 whole minutes and 1–168 sessions per week."
              : valid
                ? `${weeklyMinutes < 60 ? `${weeklyMinutes} min` : `${number.format(weekly)} hours`} per week · ${number.format(weekly * 52)} hours per year${remaining > 0 ? ` · about ${Math.ceil(remaining / weekly)} weeks to reach your goal` : " · Goal reached"}`
                : ""}
        </p>
      </details>
    </>
  );
}
