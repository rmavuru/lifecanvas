const DAY_MS = 86_400_000;

export function localDate(date: Date) {
  const year = String(date.getFullYear()).padStart(4, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function civilDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) || localDate(date) !== value
    ? null
    : date;
}

function ordinal(date: Date) {
  const utc = new Date(0);
  utc.setUTCFullYear(date.getFullYear(), date.getMonth(), date.getDate());
  return utc.getTime() / DAY_MS;
}

export function calendarDaysBetween(from: Date, to: Date) {
  return ordinal(to) - ordinal(from);
}

export function addDays(from: Date, days: number) {
  const date = new Date(from.getTime());
  date.setDate(date.getDate() + days);
  date.setHours(0, 0, 0, 0);
  return date;
}

export function anniversary(from: Date, years: number) {
  const year = from.getFullYear() + years;
  const month = from.getMonth();
  const date = new Date(from.getTime());
  date.setFullYear(year, month + 1, 0);
  date.setDate(Math.min(from.getDate(), date.getDate()));
  date.setHours(0, 0, 0, 0);
  return date;
}

export function startOfWeek(date: Date) {
  return addDays(date, -((date.getDay() + 6) % 7));
}

export function elapsedFraction(now: Date, start: Date, end: Date) {
  return Math.min(
    1,
    Math.max(
      0,
      (now.getTime() - start.getTime()) / (end.getTime() - start.getTime()),
    ),
  );
}
