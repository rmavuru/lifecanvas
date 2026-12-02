import { Download, Heart } from "lucide-react";
import { useState } from "react";
import {
  defaultWisdom,
  optInWisdom,
  quoteForDay,
  wisdomCategories,
  wisdomQuotes,
} from "./wisdom";
import type { WisdomSettings } from "./wisdom";
import { downloadShareCard } from "./share";

export function DailyWisdom({
  date,
  settings = defaultWisdom,
  change,
}: {
  date: Date;
  settings?: WisdomSettings;
  change: (update: (settings: WisdomSettings) => WisdomSettings) => void;
}) {
  const [preparing, setPreparing] = useState(false);
  const [status, setStatus] = useState("");
  const quote = quoteForDay(date, settings.categories);
  const saved = wisdomQuotes.filter(
    (item) =>
      settings.favorites.includes(item.id) &&
      settings.categories.includes(item.category),
  );
  const download = async (item: (typeof wisdomQuotes)[number]) => {
    setPreparing(true);
    setStatus("");
    try {
      await downloadShareCard({
        eyebrow: "Daily Wisdom",
        title: item.text,
        detail: item.source,
        format: "portrait",
      });
    } catch {
      setStatus("The quote card could not be downloaded.");
    } finally {
      setPreparing(false);
    }
  };
  const favorite = (id: string) =>
    change((current) => ({
      ...current,
      favorites: current.favorites.includes(id)
        ? current.favorites.filter((item) => item !== id)
        : [...current.favorites, id],
    }));
  return (
    <section
      className="retention-panel wisdom-card"
      aria-labelledby="wisdom-title"
    >
      <h2 id="wisdom-title">Daily Wisdom</h2>
      {settings.enabled &&
        (quote ? (
          <>
            <figure>
              <blockquote>{quote.text}</blockquote>
              <figcaption>
                {quote.url ? (
                  <a href={quote.url} target="_blank" rel="noreferrer">
                    {quote.source}
                  </a>
                ) : (
                  quote.source
                )}
              </figcaption>
            </figure>
            <div className="button-row wisdom-actions">
              <button
                type="button"
                aria-label="Favorite quote"
                title="Favorite quote"
                aria-pressed={settings.favorites.includes(quote.id)}
                onClick={() => favorite(quote.id)}
              >
                <Heart size={18} aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Download quote card"
                title="Download quote card"
                disabled={preparing}
                onClick={() => void download(quote)}
              >
                <Download size={18} aria-hidden="true" />
              </button>
            </div>
          </>
        ) : (
          <p>Choose at least one category to see a daily quote.</p>
        ))}
      <details>
        <summary>Wisdom preferences</summary>
        <label>
          <input
            type="checkbox"
            checked={settings.enabled}
            onChange={(event) => {
              const enabled = event.currentTarget.checked;
              change((current) => ({ ...current, enabled }));
            }}
          />{" "}
          Show Daily Wisdom
        </label>
        <label>
          <input
            type="checkbox"
            checked={settings.inFocus}
            disabled={!settings.enabled}
            onChange={(event) => {
              const inFocus = event.currentTarget.checked;
              change((current) => ({ ...current, inFocus }));
            }}
          />{" "}
          Show in Focus Studio and clock mode
        </label>
        <fieldset disabled={!settings.enabled}>
          <legend>Preferred categories</legend>
          {wisdomCategories.map(([id, name]) => (
            <label key={id}>
              <input
                type="checkbox"
                checked={settings.categories.includes(id)}
                onChange={(event) => {
                  const checked = event.currentTarget.checked;
                  change((current) => ({
                    ...current,
                    categories: checked
                      ? [...current.categories, id]
                      : current.categories.filter(
                          (category) => category !== id,
                        ),
                  }));
                }}
              />{" "}
              {name}
              {optInWisdom.has(id) && " (opt-in)"}
            </label>
          ))}
        </fieldset>
      </details>
      {settings.enabled && saved.length > 0 && (
        <details>
          <summary>Favorites ({saved.length})</summary>
          <ul>
            {saved.map((item) => (
              <li key={item.id}>
                <p>{item.text}</p>
                <small>{item.source}</small>
                <div className="button-row">
                  <button
                    type="button"
                    disabled={preparing}
                    onClick={() => void download(item)}
                  >
                    Download
                  </button>
                  <button type="button" onClick={() => favorite(item.id)}>
                    Remove favorite
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </details>
      )}
      {status && <p role="status">{status}</p>}
    </section>
  );
}
