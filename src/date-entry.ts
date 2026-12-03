import type { ClipboardEvent } from "react";
import { civilDate } from "./calendar";
import { countdownTarget } from "./countdown-time";

export function pastedCivilDate(value: string) {
  const text = value.trim();
  const us = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(text);
  const iso = us
    ? `${us[3]}-${us[1].padStart(2, "0")}-${us[2].padStart(2, "0")}`
    : text;
  return civilDate(iso) ? iso : null;
}

export function pasteLocalDate(
  event: ClipboardEvent<HTMLInputElement>,
  update?: (value: string) => void,
) {
  const text = event.clipboardData.getData("text").trim();
  let date = pastedCivilDate(text);
  if (event.currentTarget.type === "datetime-local") {
    const parts = /^(\S+)[T ](\d{1,2}):(\d{2})\s*(am|pm)?$/i.exec(text);
    if (!parts) return;
    const day = pastedCivilDate(parts[1]);
    const hours = Number(parts[2]);
    const suffix = parts[4]?.toLowerCase();
    if (!day || (suffix && (hours < 1 || hours > 12))) return;
    const hour = suffix ? (hours % 12) + (suffix === "pm" ? 12 : 0) : hours;
    const local = `${day}T${String(hour).padStart(2, "0")}:${parts[3]}`;
    date = countdownTarget(local) ? local : null;
  }
  if (!date) return;
  event.preventDefault();
  if (update) update(date);
  else event.currentTarget.value = date;
}
