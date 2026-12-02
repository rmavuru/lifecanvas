import brand from "./brand.json";
export interface ShareCard {
  eyebrow: string;
  title: string;
  detail: string;
  theme?: string;
  format?: ShareFormat;
  artwork?: string;
  metric?: string;
  progress?: number;
  dateGrid?: {
    filled: number;
    total: number;
    columns: number;
    color?: string;
    markers?: number[];
  };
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

export const shareFormats = {
  square: { label: "Square (1:1)", width: 1080, height: 1080 },
  portrait: { label: "Portrait (4:5)", width: 1080, height: 1350 },
  story: { label: "Story (9:16)", width: 1080, height: 1920 },
  landscape: { label: "Landscape (16:9)", width: 1200, height: 675 },
} as const;

export type ShareFormat = keyof typeof shareFormats;

const scenes = [
  "misty-forest",
  "rainy-cafe",
  "ocean-escape",
  "zen-garden",
  "winter-cabin",
  "grand-library",
  "tokyo-nights",
  "alpine-retreat",
];

const paletteArtwork: Record<string, string> = {
  forest: "misty-forest",
  ocean: "ocean-escape",
  dusk: "tokyo-nights",
  ember: "winter-cabin",
};

async function loadArtwork(scene: string): Promise<HTMLImageElement | null> {
  if (!scenes.includes(scene)) return null;
  const image = new Image();
  image.src = `/environments/${scene}.webp`;
  try {
    await image.decode();
    return image;
  } catch {
    return null;
  }
}

function addArtwork(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement | null,
  width: number,
  height: number,
  background: string,
  midtone: string,
) {
  ctx.fillStyle = midtone;
  ctx.fillRect(0, 0, width, height);
  if (image) {
    const scale = Math.max(
      width / image.naturalWidth,
      height / image.naturalHeight,
    );
    const scaledWidth = image.naturalWidth * scale;
    const scaledHeight = image.naturalHeight * scale;
    ctx.drawImage(
      image,
      (width - scaledWidth) / 2,
      (height - scaledHeight) * 0.25,
      scaledWidth,
      scaledHeight,
    );
  }
  const wash = ctx.createLinearGradient(0, 0, 0, height);
  wash.addColorStop(0, "#07140ea3");
  wash.addColorStop(0.3, "#07140e82");
  wash.addColorStop(0.62, background + "eb");
  wash.addColorStop(1, background);
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, width, height);
}

function textLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  width: number,
  maximumLines: number,
) {
  const tokens = Array.from(text.trim());
  const lines: string[] = [];
  while (tokens.length && lines.length < maximumLines) {
    let count = tokens.length;
    while (
      count > 1 &&
      ctx.measureText(tokens.slice(0, count).join("")).width > width
    )
      count -= 1;
    if (count < tokens.length && lines.length + 1 < maximumLines) {
      const boundary = tokens.slice(0, count).lastIndexOf(" ");
      if (boundary > 0) count = boundary;
    }
    if (lines.length + 1 === maximumLines && count < tokens.length) {
      while (
        count > 1 &&
        ctx.measureText(tokens.slice(0, count).join("").trimEnd() + "…").width >
          width
      )
        count -= 1;
      lines.push(tokens.slice(0, count).join("").trimEnd() + "…");
      break;
    }
    lines.push(tokens.splice(0, count).join("").trim());
    while (tokens[0] === " ") tokens.shift();
  }
  return lines;
}

function drawDateGrid(
  ctx: CanvasRenderingContext2D,
  grid: NonNullable<ShareCard["dateGrid"]>,
  x: number,
  y: number,
  width: number,
  height: number,
  accent: string,
) {
  if (grid.columns < 1 || grid.total < 1) return;
  const gap = Math.min(
    20,
    width / grid.columns,
    height / Math.ceil(grid.total / grid.columns),
  );
  ctx.fillStyle = grid.color ?? accent;
  for (let cell = 0; cell < grid.total; cell += 1) {
    ctx.globalAlpha = cell < grid.filled ? 1 : 0.28;
    ctx.fillRect(
      x + (cell % grid.columns) * gap,
      y + Math.floor(cell / grid.columns) * gap,
      gap * 0.76,
      gap * 0.76,
    );
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = "#ffd395";
  for (const cell of grid.markers ?? []) {
    if (!Number.isInteger(cell) || cell < 0 || cell >= grid.total) continue;
    ctx.beginPath();
    ctx.arc(
      x + ((cell % grid.columns) + 0.38) * gap,
      y + (Math.floor(cell / grid.columns) + 0.38) * gap,
      gap * 0.48,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }
}

function productAddress() {
  const canonical = document.querySelector<HTMLLinkElement>(
    'link[rel="canonical"]',
  )?.href;
  return canonical ? new URL(canonical).host : "";
}

export async function downloadShareCard({
  eyebrow,
  title,
  detail,
  theme = "forest",
  format = "landscape",
  artwork,
  metric,
  progress,
  dateGrid,
}: ShareCard): Promise<void> {
  const palette = Object.hasOwn(sharePalettes, theme) ? theme : "forest";
  const [background, midtone, accent] = sharePalettes[palette];
  const { width, height } = shareFormats[format];
  const [image] = await Promise.all([
    loadArtwork(artwork ?? paletteArtwork[palette]),
    document.fonts?.load('500 76px "Fraunces Variable"').catch(() => []),
  ]);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Image export is unavailable in this browser.");
  addArtwork(ctx, image, width, height, background, midtone);
  const margin = 68;
  const textWidth = width - margin * 2;
  const landscapeGrid = Boolean(dateGrid) && format === "landscape";
  const copyWidth = landscapeGrid ? 480 : textWidth;

  ctx.strokeStyle = "#fffaf26f";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(30, 30, width - 60, height - 60);
  ctx.fillStyle = "#fffaf2";
  ctx.font = '500 32px "Fraunces Variable", Georgia, serif';
  ctx.fillText(brand.name, margin, 94);

  const headingFont = format === "landscape" ? 68 : 86;
  ctx.font = `500 ${headingFont}px "Fraunces Variable", Georgia, serif`;
  const titleLines = textLines(ctx, title, copyWidth, 2);
  ctx.font = "28px system-ui, sans-serif";
  const detailLines = textLines(ctx, detail, copyWidth, 2);
  const titleStep = headingFont * 1.03;
  const metricHeight = metric ? 94 : 0;
  const progressHeight = typeof progress === "number" ? 32 : 0;
  const gridHeight = dateGrid && !landscapeGrid ? height * 0.25 + 28 : 0;
  const top =
    height -
    142 -
    titleStep * titleLines.length -
    38 * detailLines.length -
    metricHeight -
    progressHeight -
    gridHeight;

  ctx.fillStyle = accent;
  ctx.font = "600 23px system-ui, sans-serif";
  ctx.fillText(
    textLines(ctx, eyebrow.toUpperCase(), copyWidth, 1)[0] ?? "",
    margin,
    top,
  );
  ctx.fillStyle = "#fffaf2";
  ctx.font = `500 ${headingFont}px "Fraunces Variable", Georgia, serif`;
  titleLines.forEach((line, index) =>
    ctx.fillText(line, margin, top + titleStep * (index + 1)),
  );
  let cursor = top + titleStep * titleLines.length + 45;
  if (metric) {
    ctx.fillStyle = accent;
    ctx.font = "500 72px system-ui, sans-serif";
    ctx.fillText(
      textLines(ctx, metric, copyWidth, 1)[0] ?? "",
      margin,
      cursor + 46,
    );
    cursor += metricHeight;
  }
  ctx.fillStyle = "#fffaf2";
  ctx.font = "28px system-ui, sans-serif";
  detailLines.forEach((line, index) =>
    ctx.fillText(line, margin, cursor + 38 * index),
  );
  cursor += detailLines.length * 38;
  if (typeof progress === "number" && Number.isFinite(progress)) {
    const trackWidth = Math.min(600, copyWidth);
    ctx.fillStyle = "#fffaf23d";
    ctx.fillRect(margin, cursor, trackWidth, 7);
    ctx.fillStyle = accent;
    ctx.fillRect(
      margin,
      cursor,
      trackWidth * Math.min(1, Math.max(0, progress)),
      7,
    );
    cursor += progressHeight;
  }
  if (dateGrid) {
    if (landscapeGrid)
      drawDateGrid(ctx, dateGrid, 620, 183, width - 688, height - 324, accent);
    else
      drawDateGrid(
        ctx,
        dateGrid,
        margin,
        cursor + 6,
        copyWidth,
        gridHeight - 28,
        accent,
      );
  }

  ctx.strokeStyle = "#fffaf260";
  ctx.beginPath();
  ctx.moveTo(margin, height - 109);
  ctx.lineTo(width - margin, height - 109);
  ctx.stroke();
  ctx.fillStyle = "#fffaf2";
  ctx.font = "23px system-ui, sans-serif";
  ctx.fillText(productAddress(), margin, height - 65, textWidth);
  const link = document.createElement("a");
  link.download = "lifecanvas-card.png";
  link.href = canvas.toDataURL("image/png");
  link.click();
}
