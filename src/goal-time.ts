export function goalTargetHours(value: string, unit: "hours" | "minutes") {
  const input = Number(value);
  const seconds = input * (unit === "hours" ? 3600 : 60);
  const rounded = Math.round(seconds);
  return Number.isFinite(seconds) &&
    rounded >= 60 &&
    rounded <= 360_000_000 &&
    Math.abs(seconds - rounded) < 0.00001
    ? rounded / 3600
    : null;
}

export function goalDuration(ms: number, roundUp = false) {
  const seconds = Math.max(0, (roundUp ? Math.ceil : Math.floor)(ms / 1000));
  return (
    [
      Math.floor(seconds / 3600) && `${Math.floor(seconds / 3600)} hr`,
      Math.floor(seconds / 60) % 60 && `${Math.floor(seconds / 60) % 60} min`,
      seconds % 60 && `${seconds % 60} sec`,
    ]
      .filter(Boolean)
      .join(" ") || "0 min"
  );
}

export function goalPercent(fraction: number) {
  return fraction >= 1 ? 100 : Math.min(99, Math.floor(fraction * 100));
}
