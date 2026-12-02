import { pasteLocalDate } from "./date-entry";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { countdownTarget, timeLeft, toLocalInput } from "./countdown-time";
import {
  countdownOccasions,
  isCountdownOccasion,
  type CountdownEvent,
  type CountdownOccasion,
} from "./data";
import { ShareFormatSelect } from "./ShareFormatSelect";
import {
  configurationUrl,
  copyShareLink,
  downloadShareCard,
  readConfiguration,
  sharePalettes,
  type ShareFormat,
} from "./share";
import "./countdown.css";

const themes = {
  forest: "Forest",
  ocean: "Ocean",
  dusk: "Dusk",
  ember: "Ember",
};
const [customOccasion] = countdownOccasions;
const occasionDesigns: Partial<
  Record<CountdownOccasion, { theme: string; artwork: string }>
> = {
  Birthday: { theme: "dusk", artwork: "tokyo-nights" },
  Anniversary: { theme: "ember", artwork: "rainy-cafe" },
  Wedding: { theme: "forest", artwork: "zen-garden" },
  Vacation: { theme: "ocean", artwork: "ocean-escape" },
  Exam: { theme: "ember", artwork: "grand-library" },
  Holiday: { theme: "ember", artwork: "winter-cabin" },
  "Personal goal": { theme: "forest", artwork: "alpine-retreat" },
};

const themeArtwork: Record<string, string> = {
  forest: "misty-forest",
  ocean: "ocean-escape",
  dusk: "tokyo-nights",
  ember: "winter-cabin",
};

function initialOccasion(): CountdownOccasion {
  const type = new URLSearchParams(window.location.search).get("type");
  return (
    countdownOccasions.find((option) => option.toLowerCase() === type) ??
    customOccasion
  );
}

function eventArtwork(event: Pick<CountdownEvent, "theme" | "occasion">) {
  const design = event.occasion && occasionDesigns[event.occasion];
  return design && design.theme === event.theme
    ? design.artwork
    : themeArtwork[validTheme(event.theme) ? event.theme : "forest"];
}

function validTheme(theme: string): boolean {
  return Object.hasOwn(themes, theme);
}

function sharedCountdown(): CountdownEvent | null {
  const value = readConfiguration("countdown");
  if (!value || typeof value !== "object") return null;
  const { title, date, theme, occasion } = value as Record<string, unknown>;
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
  return {
    id: "shared",
    title,
    date,
    theme,
    ...(isCountdownOccasion(occasion) && { occasion }),
  };
}

const dateFormat = new Intl.DateTimeFormat(undefined, {
  dateStyle: "full",
  timeStyle: "short",
});
const exportDateFormat = new Intl.DateTimeFormat(undefined, {
  year: "numeric",
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
  timeZoneName: "short",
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
  const [kind, setKind] = useState(initialOccasion);
  const [theme, setTheme] = useState(
    () => occasionDesigns[kind]?.theme ?? "forest",
  );
  const [format, setFormat] = useState<ShareFormat>("landscape");
  const [presentation, setPresentation] = useState<CountdownEvent | null>(null);
  const presentationDialog = useRef<HTMLDialogElement>(null);
  const [shareId, setShareId] = useState<string | null>(null);
  const [shareLink, setShareLink] = useState("");
  const [notice, setNotice] = useState("");
  const [savingShared, setSavingShared] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [savedId, setSavedId] = useState<string | null>(null);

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
    const initial = initialOccasion();
    setKind(initial);
    setTheme(occasionDesigns[initial]?.theme ?? "forest");
    setFormError("");
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const original = events.find((item) => item.id === editId);
    const target = countdownTarget(date, original?.date);
    const eventTitle = title.trim() || (kind !== customOccasion ? kind : "");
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
      ...(kind !== customOccasion && { occasion: kind }),
    };
    setSaving(true);
    setFormError("");
    const saved = await onEventsChange((current) =>
      editId
        ? current.map((item) => (item.id === editId ? updated : item))
        : [...current, updated],
    );
    setSaving(false);
    if (!saved) {
      setFormError("The countdown could not be saved. Try again.");
      return;
    }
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
    setKind(event.occasion ?? customOccasion);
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
      ...(event.occasion && { occasion: event.occasion }),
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
          item.theme === saved.theme &&
          item.occasion === saved.occasion,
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

  async function exportCountdown(event: CountdownEvent) {
    const firstUnit = timeLeft(event.date, Date.now()).find(
      ({ value }) => value > 0,
    );
    try {
      await downloadShareCard({
        eyebrow: event.occasion ?? "Countdown",
        title: event.title,
        detail: exportDateFormat.format(Date.parse(event.date)),
        theme: event.theme,
        artwork: eventArtwork(event),
        metric: firstUnit
          ? `${firstUnit.value} ${firstUnit.value === 1 ? firstUnit.label.slice(0, -1) : firstUnit.label} to go`
          : "The date has arrived",
        format,
      });
    } catch {
      setNotice("Could not download the image. Try again.");
    }
  }

  function present(event: CountdownEvent) {
    const dialog = presentationDialog.current;
    if (!dialog) return;
    setPresentation(event);
    dialog.showModal();
    if (dialog.requestFullscreen)
      void dialog.requestFullscreen().catch(() => {});
  }

  function closePresentation() {
    const dialog = presentationDialog.current;
    if (document.fullscreenElement === dialog)
      void document.exitFullscreen().catch(() => {});
    setPresentation(null);
  }

  function renderTime(event: CountdownEvent, accent: string) {
    return Date.parse(event.date) > now ? (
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
    );
  }

  function renderCard(event: CountdownEvent, imported = false) {
    const [background, midtone, accent] =
      sharePalettes[validTheme(event.theme) ? event.theme : "forest"];
    const target = Date.parse(event.date);
    const displayDate = dateFormat.format(target);
    return (
      <article
        key={event.id}
        className={
          imported
            ? "lc-countdown-card lc-countdown-recipient"
            : "lc-countdown-card"
        }
        style={{
          backgroundColor: background,
          borderColor: midtone,
        }}
      >
        <img
          className="lc-countdown-artwork"
          src={`/environments/${eventArtwork(event)}.webp`}
          alt=""
          loading={imported ? "eager" : "lazy"}
        />
        {event.occasion && (
          <p className="lc-countdown-occasion" style={{ color: accent }}>
            {event.occasion}
          </p>
        )}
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
        {renderTime(event, accent)}
        <div className="lc-countdown-actions">
          <button type="button" onClick={() => present(event)}>
            Fullscreen
          </button>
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
            <ShareFormatSelect value={format} onChange={setFormat} />
            <div className="lc-countdown-actions">
              <button type="button" onClick={() => void createLink(event)}>
                Include event details and copy link
              </button>
              <button type="button" onClick={() => void exportCountdown(event)}>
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
      <dialog
        ref={presentationDialog}
        onClose={closePresentation}
        className="lc-countdown-presentation"
        aria-labelledby="lc-countdown-present-title"
      >
        {presentation && (
          <>
            <img
              className="lc-countdown-artwork"
              src={`/environments/${eventArtwork(presentation)}.webp`}
              alt=""
            />
            <button
              className="lc-countdown-close"
              type="button"
              onClick={() => presentationDialog.current?.close()}
            >
              Close fullscreen
            </button>
            <div className="lc-countdown-present-content">
              <p className="lc-countdown-date">
                <time dateTime={presentation.date}>
                  {dateFormat.format(Date.parse(presentation.date))}
                </time>
              </p>
              <h2 id="lc-countdown-present-title">{presentation.title}</h2>
              {renderTime(presentation, "#fef7e4")}
            </div>
          </>
        )}
      </dialog>
      {shared && (
        <section aria-labelledby="shared-countdown-title">
          <h2 id="shared-countdown-title">Shared countdown</h2>
          <p className="lc-countdown-recipient-help">
            View the live countdown or save a copy to this device.
          </p>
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
        <div className="lc-countdown-editor-layout">
          <form onSubmit={(event) => void save(event)}>
            <label className="lc-countdown-field">
              Occasion
              <select
                value={kind}
                onChange={(e) => {
                  const next = e.target.value;
                  if (!isCountdownOccasion(next)) return;
                  setKind(next);
                  setTheme(occasionDesigns[next]?.theme ?? "forest");
                }}
              >
                {countdownOccasions.map((type) => (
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
                placeholder={kind === customOccasion ? "Add a title" : kind}
                maxLength={80}
                required={kind === customOccasion}
              />
            </label>
            <div className="lc-countdown-field">
              <label htmlFor="lc-countdown-time">Date and time</label>
              <input
                id="lc-countdown-time"
                type="datetime-local"
                onPaste={(event) => pasteLocalDate(event, setDate)}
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
              <button
                className="lc-countdown-primary"
                type="submit"
                disabled={saving}
              >
                {saving
                  ? "Saving…"
                  : editId
                    ? "Save changes"
                    : "Create countdown"}
              </button>
              {editId && (
                <button type="button" onClick={clearForm} disabled={saving}>
                  Cancel
                </button>
              )}
            </div>
          </form>
          <figure className="lc-countdown-preview">
            <img
              src={`/environments/thumbnails/${eventArtwork({ occasion: kind, theme })}.webp`}
              alt=""
              width={270}
              height={160}
            />
            <figcaption>Scene preview</figcaption>
          </figure>
        </div>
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
