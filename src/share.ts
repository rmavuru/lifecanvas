export interface ShareCard {
  eyebrow: string;
  title: string;
  detail: string;
  theme?: string;
  dateGrid?: { filled: number; total: number; columns: number };
}

export const sharePalettes: Record<string, readonly [string, string, string]> =
  {
    forest: ["#102d23", "#245342", "#d8f1b1"],
    ocean: ["#142e44", "#25576a", "#c1ecf2"],
    dusk: ["#3e2633", "#654453", "#f5d5b8"],
    ember: ["#412b21", "#794b2b", "#ffd7aa"],
  };

export function configurationUrl(
  path: string,
  key: string,
  data: unknown,
): string {
  const url = new URL(path, window.location.origin);
  url.hash = new URLSearchParams({ [key]: JSON.stringify(data) }).toString();
  return url.href;
}

export function readConfiguration(key: string): unknown {
  const fragment = window.location.hash;
  if (fragment.length > 16_000) return null;
  const value = new URLSearchParams(fragment.slice(1)).get(key);
  if (!value || value.length > 2000) return null;
  try {
    return JSON.parse(value) as unknown;
  } catch {
    return null;
  }
}

export async function copyShareLink(url: string): Promise<void> {
  await navigator.clipboard.writeText(url);
}

function clampToWidth(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  const characters = Array.from(text);
  while (
    characters.length &&
    ctx.measureText(characters.join("") + "…").width > maxWidth
  )
    characters.pop();
  return characters.join("") + "…";
}

export function downloadShareCard({
  eyebrow,
  title,
  detail,
  theme = "forest",
  dateGrid,
}: ShareCard): void {
  const colors = Object.hasOwn(sharePalettes, theme)
    ? sharePalettes[theme]
    : sharePalettes.forest;
  const [background, midtone, accent] = colors;
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 675;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const gradient = ctx.createLinearGradient(0, canvas.height, canvas.width, 0);
  gradient.addColorStop(0, background);
  gradient.addColorStop(1, midtone);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = accent;
  ctx.globalAlpha = 0.26;
  for (const radius of [100, 158, 218, 276]) {
    ctx.beginPath();
    ctx.arc(1100, 62, radius, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = accent;
  ctx.font = "600 24px system-ui";
  ctx.fillText(clampToWidth(ctx, eyebrow.toUpperCase(), 970), 76, 111);
  ctx.fillStyle = "#fffaf2";
  ctx.font = "64px Georgia, serif";
  ctx.fillText(clampToWidth(ctx, title, 1048), 76, dateGrid ? 187 : 328);
  ctx.font = "28px system-ui";
  ctx.fillText(clampToWidth(ctx, detail, 1048), 78, dateGrid ? 232 : 392);
  if (dateGrid) {
    const { columns, filled, total } = dateGrid;
    const gap = Math.min(17, 1048 / columns, 275 / Math.ceil(total / columns));
    for (let cell = 0; cell < total; cell += 1) {
      ctx.fillStyle = accent;
      ctx.globalAlpha = cell < filled ? 1 : 0.28;
      ctx.fillRect(
        78 + (cell % columns) * gap,
        258 + Math.floor(cell / columns) * gap,
        gap * 0.72,
        gap * 0.72,
      );
    }
    ctx.globalAlpha = 1;
  }
  ctx.fillStyle = accent;
  ctx.font = "600 26px system-ui";
  ctx.fillText("LifeCanvas", 76, 592);
  const link = document.createElement("a");
  link.download = "lifecanvas-card.png";
  link.href = canvas.toDataURL("image/png");
  link.click();
}
