import { useEffect, useState, type FormEvent } from "react";
import { countdownTarget, timeLeft, toLocalInput } from "./countdown-time";
import type { CountdownEvent } from "./data";
import {
  configurationUrl,
  copyShareLink,
  downloadShareCard,
  readConfiguration,
  sharePalettes,
} from "./share";
import "./countdown.css";

const themes = {
  forest: "Forest",
  ocean: "Ocean",
  dusk: "Dusk",
  ember: "Ember",
};
const eventTypes = [
  "Custom event",
  "Birthday",
  "Anniversary",
  "Wedding",
  "Vacation",
  "Exam",
  "Holiday",
  "Personal goal",
];

function validTheme(theme: string): boolean {
  return Object.hasOwn(themes, theme);
}

function sharedCountdown(): CountdownEvent | null {
  const value = readConfiguration("countdown");
  if (!value || typeof value !== "object") return null;
  const { title, date, theme } = value as Record<string, unknown>;
  if (
    typeof title !== "string" ||
    !title.trim() ||
    title.length > 80 ||
    typeof date !== "string" ||
    !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(date) ||
    !Number.isFinite(Date.parse(date)) ||
    new Date(date).toISOString() !== date ||
    typeof theme !== "string" ||
    !validTheme(theme)
  )
    return null;
  return { id: "shared", title, date, theme };
}

const dateFormat = new Intl.DateTimeFormat(undefined, {
  dateStyle: "full",
  timeStyle: "short",
});

export function Countdown({
  events,
  onEventsChange,
}: {
  events: CountdownEvent[];
  onEventsChange: (
    update: (events: CountdownEvent[]) => CountdownEvent[],
  ) => Promise<boolean>;
}) {
  const [shared, setShared] = useState(sharedCountdown);
  const [now, setNow] = useState(Date.now);
  const [editId, setEditId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [theme, setTheme] = useState("forest");
  const [shareId, setShareId] = useState<string | null>(null);
  const [shareLink, setShareLink] = useState("");
  const [notice, setNotice] = useState("");
  const [savingShared, setSavingShared] = useState(false);
  const [formError, setFormError] = useState("");
  const [savedId, setSavedId] = useState<string | null>(null);
  const [kind, setKind] = useState(() => {
    const type = new URLSearchParams(window.location.search).get("type") ?? "";
    return (
      eventTypes.find((option) => option.toLowerCase() === type) ??
      eventTypes[0]
    );
  });

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    const refreshShared = () => setShared(sharedCountdown());
    window.addEventListener("hashchange", refreshShared);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("hashchange", refreshShared);
    };
  }, []);

  function clearForm() {
    setEditId(null);
    setTitle("");
    setDate("");
    setTheme("forest");
    setFormError("");
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const original = events.find((item) => item.id === editId);
    const target = countdownTarget(date, original?.date);
    const eventTitle = title.trim() || (kind !== eventTypes[0] ? kind : "");
    if (!eventTitle || !target) {
      setFormError(
        "Enter a title and a valid date and time in your current time zone.",
      );
      return;
    }
    const updated = {
      id: editId ?? crypto.randomUUID(),
      title: eventTitle,
      date: target,
      theme,
    };
    void onEventsChange((current) =>
      editId
        ? current.map((item) => (item.id === editId ? updated : item))
        : [...current, updated],
    );
    setSavedId(updated.id);
    if (editId === shareId) {
      setShareLink("");
      setNotice("");
    }
    clearForm();
  }

  function edit(event: CountdownEvent) {
    setEditId(event.id);
    setTitle(event.title);
    setDate(toLocalInput(event.date));
    setTheme(validTheme(event.theme) ? event.theme : "forest");
    setFormError("");
    document.getElementById("countdown-title")?.focus();
  }

  function share(event: CountdownEvent) {
    setShareId(event.id);
    setShareLink("");
    setNotice("");
  }

  async function createLink(event: CountdownEvent) {
    const url = configurationUrl("/countdown/", "countdown", {
      title: event.title,
      date: new Date(event.date).toISOString(),
      theme: validTheme(event.theme) ? event.theme : "forest",
    });
    setShareLink(url);
    try {
      await copyShareLink(url);
      setNotice("Link copied.");
    } catch {
      setNotice("Select the link below to copy it.");
    }
  }

  async function saveShared(event: CountdownEvent) {
    const sharedUrl = window.location.href;
    setSavingShared(true);
    const saved = { ...event, id: crypto.randomUUID() };
    const succeeded = await onEventsChange((current) =>
      current.some(
        (item) =>
          item.title === saved.title &&
          item.date === saved.date &&
          item.theme === saved.theme,
      )
        ? current
        : [...current, saved],
    );
    setSavingShared(false);
    if (succeeded && window.location.href === sharedUrl) {
      setShared(null);
      window.history.replaceState(
        null,
        "",
        window.location.pathname + window.location.search,
      );
    }
  }

  function renderCard(event: CountdownEvent, imported = false) {
    const [background, midtone, accent] =
      sharePalettes[validTheme(event.theme) ? event.theme : "forest"];
    const target = Date.parse(event.date);
    const displayDate = dateFormat.format(target);
    return (
      <article
        key={event.id}
        className="lc-countdown-card"
        style={{
          background: `linear-gradient(135deg, ${background}, ${midtone})`,
          borderColor: accent,
        }}
      >
        <p className="lc-countdown-date">
          <time dateTime={event.date}>{displayDate}</time>
        </p>
        <h3
          tabIndex={-1}
          ref={
            event.id === savedId
              ? (heading) => {
                  if (heading) {
                    heading.focus();
                    setSavedId(null);
                  }
                }
              : undefined
          }
        >
          {event.title}
        </h3>
        {target > now ? (
          <dl className="lc-countdown-time" style={{ color: accent }}>
            {timeLeft(event.date, now).map(({ label, value }) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{String(value).padStart(2, "0")}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <p>The date has arrived.</p>
        )}
        <div className="lc-countdown-actions">
          {imported ? (
            <button
              type="button"
              disabled={savingShared}
              onClick={() => void saveShared(event)}
            >
              {savingShared ? "Saving…" : "Save countdown"}
            </button>
          ) : (
            <>
              <button type="button" onClick={() => edit(event)}>
                Edit
              </button>
              <button type="button" onClick={() => share(event)}>
                Share
              </button>
              <button
                type="button"
                onClick={() => {
                  if (window.confirm(`Delete "${event.title}"?`)) {
                    void onEventsChange((current) =>
                      current.filter((item) => item.id !== event.id),
                    );
                    if (editId === event.id) clearForm();
                  }
                }}
              >
                Delete
              </button>
            </>
          )}
        </div>
        {!imported && event.id === shareId && (
          <div className="lc-countdown-share">
            <p>
              Anyone with the link can see the event title and date. Share only
              details you’re comfortable making accessible.
            </p>
            <div className="lc-countdown-actions">
              <button type="button" onClick={() => void createLink(event)}>
                Include event details and copy link
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadShareCard({
                    eyebrow: "Countdown",
                    title: event.title,
                    detail: displayDate,
                    theme: event.theme,
                  })
                }
              >
                Download card
              </button>
              <button type="button" onClick={() => setShareId(null)}>
                Close
              </button>
            </div>
            <p role="status">{notice}</p>
            {shareLink && (
              <label className="lc-countdown-field">
                Share link
                <input
                  readOnly
                  value={shareLink}
                  onFocus={(e) => e.currentTarget.select()}
                />
              </label>
            )}
          </div>
        )}
      </article>
    );
  }

  return (
    <div className="lc-countdown">
      {shared && (
        <section aria-labelledby="shared-countdown-title">
          <h2 id="shared-countdown-title">Shared countdown</h2>
          {renderCard(shared, true)}
        </section>
      )}
      <section
        className="lc-countdown-editor"
        aria-labelledby="countdown-editor-title"
      >
        <h2 id="countdown-editor-title">
          {editId ? "Edit countdown" : "Create a countdown"}
        </h2>
        <form onSubmit={save}>
          <label className="lc-countdown-field">
            Occasion
            <select value={kind} onChange={(e) => setKind(e.target.value)}>
              {eventTypes.map((type) => (
                <option key={type}>{type}</option>
              ))}
            </select>
          </label>
          <label className="lc-countdown-field">
            Event title
            <input
              id="countdown-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={kind === eventTypes[0] ? "Add a title" : kind}
              maxLength={80}
              required={kind === eventTypes[0]}
            />
          </label>
          <div className="lc-countdown-field">
            <label htmlFor="lc-countdown-time">Date and time</label>
            <input
              id="lc-countdown-time"
              type="datetime-local"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
              aria-describedby="lc-countdown-zone"
            />
            <small id="lc-countdown-zone">
              {dateFormat.resolvedOptions().timeZone.replaceAll("_", " ")}
            </small>
          </div>
          <label className="lc-countdown-field">
            Color theme
            <select value={theme} onChange={(e) => setTheme(e.target.value)}>
              {Object.entries(themes).map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          {formError && <p role="alert">{formError}</p>}
          <div className="lc-countdown-actions">
            <button className="lc-countdown-primary" type="submit">
              {editId ? "Save changes" : "Create countdown"}
            </button>
            {editId && (
              <button type="button" onClick={clearForm}>
                Cancel
              </button>
            )}
          </div>
        </form>
      </section>
      <section aria-labelledby="saved-countdown-title">
        <h2 id="saved-countdown-title">Your countdowns</h2>
        {!events.length && <p>Pick a date to see how much time is left.</p>}
        <div className="lc-countdown-grid">
          {[...events]
            .sort((a, b) => Date.parse(a.date) - Date.parse(b.date))
            .map((event) => renderCard(event))}
        </div>
      </section>
    </div>
  );
}
