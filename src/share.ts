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
    current?: number;
    months?: { label: string; length: number }[];
    chapters?: { first: number; last: number; color: string }[];
    story?: string;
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

const graphemes =
  typeof Intl.Segmenter === "function"
    ? new Intl.Segmenter(undefined, { granularity: "grapheme" })
    : undefined;

export function wrapCardText(
  text: string,
  width: number,
  measure: (text: string) => number,
) {
  const lines: string[] = [];
  for (const paragraph of text.trim().split(/\r?\n/)) {
    let line = "";
    for (const word of paragraph.trim().split(/\s+/u)) {
      if (!word) continue;
      const joined = line ? `${line} ${word}` : word;
      if (measure(joined) <= width) {
        line = joined;
        continue;
      }
      if (line) lines.push(line);
      line = "";
      const segments = graphemes
        ? Array.from(graphemes.segment(word), ({ segment }) => segment)
        : Array.from(word);
      for (const segment of segments) {
        if (line && measure(line + segment) > width) {
          lines.push(line);
          line = "";
        }
        line += segment;
      }
    }
    if (line) lines.push(line);
  }
  return lines;
}

function measureBlock(
  ctx: CanvasRenderingContext2D,
  text: string,
  width: number,
  size: number,
  face: string,
  weight: number,
) {
  const font = `${weight} ${size}px ${face}`;
  ctx.font = font;
  const lines = wrapCardText(
    text,
    width,
    (line) => ctx.measureText(line).width,
  );
  const lineHeight = Math.ceil(size * 1.18);
  return { font, size, lines, lineHeight, height: lineHeight * lines.length };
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
  const markerSet = new Set(grid.markers);
  function cell(index: number, left: number, top: number, gap: number) {
    const size = gap * 0.76;
    ctx.globalAlpha = index < grid.filled ? 1 : 0.28;
    ctx.fillStyle = grid.color ?? accent;
    ctx.fillRect(left, top, size, size);
    ctx.globalAlpha = 1;
    const chapter = grid.chapters?.find(
      ({ first, last }) => index >= first && index <= last,
    );
    if (chapter) {
      ctx.fillStyle = chapter.color;
      ctx.fillRect(left, top + size * 0.69, size, size * 0.31);
    }
    if (index === grid.current) {
      ctx.strokeStyle = "#fffaf2";
      ctx.lineWidth = Math.max(0.7, gap * 0.1);
      ctx.strokeRect(left, top, size, size);
    }
    if (markerSet.has(index)) {
      ctx.fillStyle = "#ffd395";
      ctx.beginPath();
      ctx.arc(left + size / 2, top + size / 2, gap * 0.34, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const legend = [
    "Elapsed",
    "Ahead",
    ...(grid.current === undefined ? [] : ["Current"]),
    ...(grid.chapters?.length ? ["Chapter bars"] : []),
    ...(markerSet.size ? ["Milestones"] : []),
  ].join(" · ");
  ctx.fillStyle = "#fffaf2";
  ctx.font = "500 17px system-ui, sans-serif";
  ctx.fillText(legend, x, y + height);
  const gridHeight = height - 25;
  if (grid.months) {
    const columns = 4;
    const rows = Math.ceil(grid.months.length / columns);
    const gap = Math.min(width / (columns * 8), (gridHeight / rows - 20) / 5);
    let offset = 0;
    grid.months.forEach(({ label, length }, index) => {
      const left = x + ((index % columns) * width) / columns;
      const top = y + (Math.floor(index / columns) * gridHeight) / rows;
      ctx.fillStyle = "#fffaf2";
      ctx.fillText(label, left, top + 15);
      for (let day = 0; day < length; day++)
        cell(
          offset + day,
          left + (day % 7) * gap,
          top + 21 + Math.floor(day / 7) * gap,
          gap,
        );
      offset += length;
    });
    return;
  }
  const rows = Math.ceil(grid.total / grid.columns);
  const gap = Math.min(width / grid.columns, gridHeight / rows);
  const cellWidth = Math.min(width / grid.columns, gap * 1.45);
  for (let index = 0; index < grid.total; index++)
    cell(
      index,
      x +
        (width - grid.columns * cellWidth) / 2 +
        (index % grid.columns) * cellWidth,
      y + Math.floor(index / grid.columns) * gap,
      gap,
    );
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
  let { width, height }: { width: number; height: number } =
    shareFormats[format];
  const [image] = await Promise.all([
    loadArtwork(artwork ?? paletteArtwork[palette]),
    document.fonts?.load('500 76px "Fraunces Variable"', title).catch(() => []),
    document.fonts?.ready,
  ]);
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Image export is unavailable in this browser.");
  const margin = 68;
  const landscapeGrid = Boolean(dateGrid) && format === "landscape";
  const progressHeight =
    typeof progress === "number" && Number.isFinite(progress) ? 32 : 0;
  const serif = '"Fraunces Variable", Georgia, serif';
  const sans = "system-ui, sans-serif";
  const buildLayout = (scale: number) => {
    const copyWidth = landscapeGrid
      ? Math.floor(width * 0.4)
      : width - margin * 2;
    const blocks = [
      measureBlock(
        ctx,
        eyebrow.toUpperCase(),
        copyWidth,
        Math.max(16, Math.round(23 * scale)),
        sans,
        600,
      ),
      measureBlock(
        ctx,
        title,
        copyWidth,
        Math.max(32, Math.round((format === "landscape" ? 68 : 86) * scale)),
        serif,
        500,
      ),
      measureBlock(
        ctx,
        metric ?? "",
        copyWidth,
        Math.max(27, Math.round(72 * scale)),
        sans,
        500,
      ),
      measureBlock(
        ctx,
        [detail, dateGrid?.story].filter(Boolean).join("\n"),
        copyWidth,
        Math.max(19, Math.round(28 * scale)),
        sans,
        400,
      ),
    ];
    const gridHeight =
      dateGrid && !landscapeGrid
        ? height * (dateGrid.months ? 0.34 : 0.35) + 28
        : 0;
    const used =
      blocks.reduce(
        (sum, block) => sum + (block.height ? block.height + 12 : 0),
        0,
      ) +
      progressHeight +
      gridHeight;
    return { blocks, copyWidth, gridHeight, top: height - 142 - used };
  };
  let layout = buildLayout(1);
  for (let scale = 0.95; layout.top < 132 && scale >= 0.39; scale -= 0.05)
    layout = buildLayout(scale);
  // Long imported content gets a larger composition at the selected aspect ratio.
  const ratio = width / height;
  while (layout.top < 132 && Math.max(width, height) < 4096) {
    const larger = Math.min(
      Math.round(height * 1.22),
      Math.floor(4096 / Math.max(1, ratio)),
    );
    if (larger <= height) break;
    height = larger;
    width = Math.round(height * ratio);
    layout = buildLayout(0.55);
  }
  if (layout.top < 132)
    throw new Error(
      "This text is too long for this image. Try a portrait or story format, or exclude story details.",
    );

  canvas.width = width;
  canvas.height = height;
  const { copyWidth, gridHeight, top, blocks } = layout;
  const textWidth = width - margin * 2;
  addArtwork(ctx, image, width, height, background, midtone);
  ctx.strokeStyle = "#fffaf26f";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(30, 30, width - 60, height - 60);
  ctx.fillStyle = "#fffaf2";
  ctx.font = `500 32px ${serif}`;
  ctx.fillText(brand.name, margin, 94);

  let cursor = top;
  blocks.forEach((block, index) => {
    if (!block.height) return;
    ctx.fillStyle = index === 0 || index === 2 ? accent : "#fffaf2";
    ctx.font = block.font;
    block.lines.forEach((line, lineIndex) =>
      ctx.fillText(
        line,
        margin,
        cursor + block.size + block.lineHeight * lineIndex,
      ),
    );
    cursor += block.height + 12;
  });
  if (typeof progress === "number" && Number.isFinite(progress)) {
    const trackWidth = copyWidth;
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
      drawDateGrid(
        ctx,
        dateGrid,
        margin + copyWidth + 72,
        183,
        width - 2 * margin - copyWidth - 72,
        height - 324,
        accent,
      );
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
  link.download = "mynextself-card.png";
  link.href = canvas.toDataURL("image/png");
  link.click();
}
