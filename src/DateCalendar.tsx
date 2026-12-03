import "./date-picker.css";
import { pasteLocalDate } from "./date-entry";
import { useRef, useState } from "react";
import { civilDate, localDate } from "./calendar";

const monthName = new Intl.DateTimeFormat(undefined, { month: "long" });
const dayName = new Intl.DateTimeFormat(undefined, { dateStyle: "full" });
const nowLabel = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });

export function DateCalendar({
  value,
  min,
  max,
  onChange,
}: {
  value: string;
  min: string;
  max: string;
  onChange: (date: string) => void;
}) {
  const today = localDate(new Date());
  const initial =
    civilDate(value) && value >= min && value <= max
      ? value
      : today < min
        ? min
        : today > max
          ? max
          : today;
  const [year, setYear] = useState(Number(initial.slice(0, 4)));
  const [month, setMonth] = useState(Number(initial.slice(5, 7)));
  const firstYear = Number(min.slice(0, 4));
  const lastYear = Number(max.slice(0, 4));
  const first = new Date(0);
  first.setFullYear(year, month - 1, 1);
  const last = new Date(first);
  last.setMonth(month, 0);
  const selected = civilDate(value);
  return (
    <div className="lc-date-calendar">
      <p className="lc-date-selection">
        {selected ? nowLabel.format(selected) : "No date selected"}
      </p>
      <div className="lc-date-month-year">
        <label>
          Calendar month
          <select
            value={month}
            onChange={(event) => setMonth(Number(event.target.value))}
          >
            {Array.from({ length: 12 }, (_, i) => (
              <option key={i} value={i + 1}>
                {monthName.format(new Date(2024, i, 1))}
              </option>
            ))}
          </select>
        </label>
        <label>
          Calendar year
          <select
            value={year}
            onChange={(event) => setYear(Number(event.target.value))}
          >
            {Array.from({ length: lastYear - firstYear + 1 }, (_, i) => (
              <option key={i} value={lastYear - i}>
                {lastYear - i}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="lc-date-days" role="group" aria-label="Calendar days">
        {Array.from({ length: last.getDate() }, (_, index) => {
          const day = new Date(first);
          day.setDate(index + 1);
          const iso = localDate(day);
          return (
            <button
              key={iso}
              type="button"
              aria-label={dayName.format(day)}
              aria-current={iso === today ? "date" : undefined}
              aria-pressed={iso === value}
              disabled={iso < min || iso > max}
              style={
                index === 0
                  ? { gridColumnStart: ((first.getDay() + 6) % 7) + 1 }
                  : undefined
              }
              onClick={() => onChange(iso)}
            >
              {index + 1}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function DateField({
  label,
  value,
  min,
  max,
  onChange,
  required,
  timed = false,
  describedBy,
  name,
}: {
  label: string;
  value: string;
  min?: string;
  max?: string;
  onChange: (date: string) => void;
  required?: boolean;
  timed?: boolean;
  describedBy?: string;
  name?: string;
}) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const year = new Date().getFullYear();
  const date = value.slice(0, 10);
  const selectedYear = Number(date.slice(0, 4)) || year;
  const earliest = `${Math.min(year - 125, selectedYear)}-01-01`;
  const latest = `${Math.max(year + 50, selectedYear)}-12-31`;
  const close = () => {
    setOpen(false);
    trigger.current?.focus();
  };
  return (
    <div
      className="lc-date-field"
      onKeyDown={(event) => {
        if (open && event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          close();
        }
      }}
    >
      <label>
        {label}
        <input
          type={timed ? "datetime-local" : "date"}
          name={name}
          value={value}
          min={min}
          max={max}
          required={required}
          aria-describedby={describedBy}
          onChange={(event) => onChange(event.target.value)}
          onPaste={(event) => pasteLocalDate(event, onChange)}
        />
      </label>
      <button
        ref={trigger}
        className="lc-date-toggle"
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {open ? "Hide calendar" : "Choose from calendar"}
      </button>
      {open && (
        <DateCalendar
          value={date}
          min={min && min > earliest ? min.slice(0, 10) : earliest}
          max={max && max < latest ? max.slice(0, 10) : latest}
          onChange={(next) => {
            onChange(
              timed ? `${next}T${value.split("T")[1] || "09:00"}` : next,
            );
            close();
          }}
        />
      )}
    </div>
  );
}
