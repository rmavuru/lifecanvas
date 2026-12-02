import { pastedCivilDate } from "./date-entry";
import { useId, useState } from "react";
import { civilDate } from "./calendar";

export function BirthDateField({
  value,
  min,
  max,
  onSave,
}: {
  value: string;
  min: string;
  max: string;
  onSave: (date: string) => Promise<boolean>;
}) {
  const [year, month, day] = value.split("-");
  const [parts, setParts] = useState([month ?? "", day ?? "", year ?? ""]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [calendar, setCalendar] = useState(false);
  const hint = useId();
  const [monthInput, dayInput, yearInput] = parts;
  const dirty =
    parts.join("-") !== [month ?? "", day ?? "", year ?? ""].join("-");

  async function save() {
    setError("");
    if (saving) return;
    const date = parts.every((part) => !part)
      ? ""
      : `${yearInput}-${monthInput.padStart(2, "0")}-${dayInput.padStart(2, "0")}`;
    if (
      date &&
      (!/^\d{4}$/.test(yearInput) ||
        !civilDate(date) ||
        date < min ||
        date > max)
    ) {
      setError(`Enter a valid date between ${min} and ${max}.`);
      return;
    }
    setSaving(true);
    if (!(await onSave(date))) setError("The birth date could not be saved.");
    else {
      const [savedYear, savedMonth, savedDay] = date.split("-");
      setParts([savedMonth ?? "", savedDay ?? "", savedYear]);
    }
    setSaving(false);
  }

  return (
    <form
      className="birth-date-form"
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
    >
      <fieldset aria-describedby={hint}>
        <legend>Birth date</legend>
        <div className="birth-date-parts">
          {["Month", "Day", "Year"].map((label, i) => (
            <label key={label}>
              {label}
              <input
                inputMode="numeric"
                value={parts[i]}
                onPaste={(event) => {
                  const date = pastedCivilDate(
                    event.clipboardData.getData("text"),
                  );
                  if (!date) return;
                  const [year, month, day] = date.split("-");
                  event.preventDefault();
                  setError("");
                  setParts([month, day, year]);
                }}
                maxLength={i === 2 ? 4 : 2}
                aria-invalid={Boolean(error)}
                onChange={(event) => {
                  const value = event.target.value;
                  setError("");
                  setParts((current) =>
                    current.map((part, index) => (index === i ? value : part)),
                  );
                }}
              />
            </label>
          ))}
        </div>
        <button
          type="button"
          aria-expanded={calendar}
          onClick={() => setCalendar(!calendar)}
        >
          {calendar ? "Hide calendar" : "Choose from calendar"}
        </button>
        {calendar && (
          <label>
            Birth date calendar
            <input
              type="date"
              min={min}
              max={max}
              value={
                parts.every(Boolean) &&
                civilDate(
                  `${yearInput}-${monthInput.padStart(2, "0")}-${dayInput.padStart(2, "0")}`,
                )
                  ? `${yearInput}-${monthInput.padStart(2, "0")}-${dayInput.padStart(2, "0")}`
                  : ""
              }
              onChange={(event) => {
                const [year, month, day] = event.target.value.split("-");
                setParts([month ?? "", day ?? "", year ?? ""]);
                setError("");
              }}
            />
          </label>
        )}
        <p className="retention-note" id={hint}>
          Enter month, day, and a four-digit year. This stays on this device.
        </p>
        {error && <p role="alert">{error}</p>}
        <button disabled={!dirty || saving} type="submit">
          Save birth date
        </button>
      </fieldset>
    </form>
  );
}
