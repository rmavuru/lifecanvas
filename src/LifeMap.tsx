import { useState, type FormEvent } from "react";
import { civilDate } from "./calendar";
import type { CountdownEvent, Goal, Profile } from "./data";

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

export function LookingAhead({
  goals,
  events,
  now,
}: {
  goals: Goal[];
  events: CountdownEvent[];
  now: Date;
}) {
  const upcoming = events
    .filter((event) => Date.parse(event.date) >= now.getTime())
    .sort((a, b) => Date.parse(a.date) - Date.parse(b.date))
    .slice(0, 8);
  return (
    <section className="retention-panel">
      <h2>Looking ahead</h2>
      <p className="retention-note">
        See upcoming countdowns alongside the goals you’re making time for.
      </p>
      <ul className="retention-list">
        {upcoming.map((event) => (
          <li key={event.id}>
            <strong>{event.title}</strong>
            <time dateTime={event.date}>
              {new Date(event.date).toLocaleDateString()}
            </time>
          </li>
        ))}
        {goals.slice(0, 8).map((goal) => (
          <li key={goal.id}>
            <strong>{goal.title}</strong>
            <span>{goal.targetHours} hours · undated goal</span>
          </li>
        ))}
      </ul>
      <div className="button-row">
        <a href="/countdown/">Manage countdowns</a>
        <a href="/investments/">Manage goals</a>
      </div>
      {!upcoming.length && !goals.length && (
        <p>Add an upcoming event or a goal to begin planning.</p>
      )}
    </section>
  );
}

export function TimeThatMatters() {
  const [minutes, setMinutes] = useState(30);
  const [days, setDays] = useState(5);
  const [weeks, setWeeks] = useState(12);
  const hours = new Intl.NumberFormat(undefined, {
    maximumFractionDigits: 1,
  }).format((minutes * days * weeks) / 60);
  return (
    <section className="retention-panel">
      <h2>Time That Matters</h2>
      <p className="retention-note">
        See how regular time for an activity can add up.
      </p>
      <form
        className="retention-form"
        onSubmit={(event) => event.preventDefault()}
      >
        <label>
          Minutes per session{" "}
          <input
            type="number"
            min="0"
            max="1440"
            value={minutes}
            onChange={(event) =>
              setMinutes(
                Math.min(1440, Math.max(0, event.target.valueAsNumber || 0)),
              )
            }
          />
        </label>
        <label>
          Sessions per week{" "}
          <input
            type="number"
            min="0"
            max="168"
            value={days}
            onChange={(event) =>
              setDays(
                Math.min(168, Math.max(0, event.target.valueAsNumber || 0)),
              )
            }
          />
        </label>
        <label>
          Planning weeks{" "}
          <input
            type="number"
            min="0"
            max="520"
            value={weeks}
            onChange={(event) =>
              setWeeks(
                Math.min(520, Math.max(0, event.target.valueAsNumber || 0)),
              )
            }
          />
        </label>
      </form>
      <p>
        <output aria-live="polite">
          <strong>{hours} hours</strong> across {weeks} weeks
        </output>
      </p>
    </section>
  );
}
