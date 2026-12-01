const units = [
  ["days", 86400],
  ["hours", 3600],
  ["minutes", 60],
  ["seconds", 1],
] as const;

export function toLocalInput(iso: string): string {
  const date = new Date(iso);
  const wallTime = date.getTime() - date.getTimezoneOffset() * 60000;
  return new Date(wallTime).toISOString().slice(0, 16);
}

export function countdownTarget(
  value: string,
  original?: string,
): string | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
  if (original && value === toLocalInput(original)) return original;
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return null;
  const iso = date.toISOString();
  return toLocalInput(iso) === value ? iso : null;
}

export function timeLeft(date: string, now: number) {
  const seconds = Math.max(0, Math.ceil((Date.parse(date) - now) / 1000));
  return units.map(([label, size], index) => ({
    label,
    value:
      Math.floor(seconds / size) %
      (index === 0 ? Infinity : units[index - 1][1] / size),
  }));
}
