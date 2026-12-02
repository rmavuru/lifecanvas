import { useState, type FormEvent } from "react";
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
  remaining,
  routine,
  save,
}: {
  remaining: number;
  routine?: GoalRoutineSettings;
  save: (routine: GoalRoutineSettings) => Promise<boolean>;
}) {
  const [minutes, setMinutes] = useState(String(routine?.minutes ?? 30));
  const [days, setDays] = useState(String(routine?.sessionsPerWeek ?? 5));
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const valid =
    Number.isInteger(Number(minutes)) &&
    Number(minutes) >= 1 &&
    Number(minutes) <= 180 &&
    Number.isInteger(Number(days)) &&
    Number(days) >= 1 &&
    Number(days) <= 168;
  const weekly = valid ? (Number(minutes) * Number(days)) / 60 : 0;
  const hours = new Intl.NumberFormat(undefined, {
    maximumFractionDigits: 1,
  }).format(weekly * 52);
  return (
    <details>
      <summary>Plan my routine</summary>
      <p className="retention-note">
        Save this plan to use its duration in Focus Studio.
      </p>
      <form
        className="retention-form"
        onSubmit={async (event) => {
          event.preventDefault();
          if (saving || !valid) return;
          setSaving(true);
          const saved = await save({
            minutes: Number(minutes),
            sessionsPerWeek: Number(days),
          });
          setMessage(
            saved ? "Routine saved." : "The routine could not be saved.",
          );
          setSaving(false);
        }}
      >
        <label>
          Minutes per session
          <input
            type="number"
            min="1"
            max="180"
            required
            value={minutes}
            onChange={(event) => {
              setMinutes(event.target.value);
              setMessage("");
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
            value={days}
            onChange={(event) => {
              setDays(event.target.value);
              setMessage("");
            }}
          />
        </label>
        <button type="submit" disabled={saving || !valid}>
          Save routine
        </button>
      </form>
      {message && <p role="status">{message}</p>}
      {valid && (
        <p>
          <output aria-live="polite">
            <strong>{hours} hours per year</strong>
            {` · ${weekly.toLocaleString(undefined, { maximumFractionDigits: 2 })} hours per week`}
            {remaining > 0
              ? ` · about ${Math.ceil(remaining / weekly)} weeks to reach your goal`
              : " · Goal reached"}
          </output>
        </p>
      )}
    </details>
  );
}
