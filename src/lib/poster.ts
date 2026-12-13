"use client";

/**
 * Draws the year review as an image (1080 × 1350) to save and share.
 * Plain canvas, no dependencies. Covers and artist images are drawn when a URL
 * exists; in this version there are none, so placeholders fill their spots.
 */

export interface PosterData {
  year: number;
  hours: number;
  streams: number;
  artists: number;
  topArtist: { name: string; plays: number; hours: number; image: string | null } | null;
  topTracks: Array<{ name: string; artist: string; plays: number; image: string | null }>;
}

const W = 1080;
const H = 1350;
const ACCENT = "#7B61FF";
const FONT = '-apple-system, BlinkMacSystemFont, "SF Pro Display", "Helvetica Neue", Arial, sans-serif';
const number = new Intl.NumberFormat("en-US");

function loadImage(url: string | null): Promise<HTMLImageElement | null> {
  if (!url) return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

/** Text cut to the given width with "…" when needed. */
function fitText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let cut = text;
  while (cut.length > 1 && ctx.measureText(`${cut}…`).width > maxWidth) cut = cut.slice(0, -1);
  return `${cut.trimEnd()}…`;
}

function roundedImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null,
  x: number,
  y: number,
  size: number,
  radius: number,
) {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, size, size, radius);
  ctx.clip();
  if (img) {
    // like object-fit: cover
    const side = Math.min(img.naturalWidth, img.naturalHeight);
    ctx.drawImage(
      img,
      (img.naturalWidth - side) / 2,
      (img.naturalHeight - side) / 2,
      side,
      side,
      x,
      y,
      size,
      size,
    );
  } else {
    ctx.fillStyle = "rgba(255,255,255,0.08)";
    ctx.fillRect(x, y, size, size);
  }
  ctx.restore();
}

export async function renderPoster(data: PosterData): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas_unavailable");

  const [artistImage, ...covers] = await Promise.all([
    loadImage(data.topArtist?.image ?? null),
    ...data.topTracks.map((t) => loadImage(t.image)),
  ]);

  // Background: black with two green glows
  ctx.fillStyle = "#050505";
  ctx.fillRect(0, 0, W, H);
  const glow = (x: number, y: number, r: number, alpha: number) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(123,97,255,${alpha})`);
    g.addColorStop(1, "rgba(123,97,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  };
  glow(120, 60, 760, 0.42);
  glow(W - 60, H - 40, 620, 0.2);

  const PAD = 84;
  ctx.textBaseline = "alphabetic";

  // Header
  ctx.fillStyle = ACCENT;
  ctx.font = `600 34px ${FONT}`;
  ctx.fillText("My year in music", PAD, 130);
  ctx.fillStyle = "#fff";
  ctx.font = `700 250px ${FONT}`;
  ctx.fillText(String(data.year), PAD - 12, 350);

  // Top-Artist
  let y = 430;
  if (data.topArtist) {
    roundedImage(ctx, artistImage, PAD, y, 200, 100);
    const x = PAD + 240;
    ctx.fillStyle = "rgba(255,255,255,0.6)";
    ctx.font = `500 30px ${FONT}`;
    ctx.fillText("Top artist", x, y + 62);
    ctx.fillStyle = "#fff";
    ctx.font = `700 68px ${FONT}`;
    ctx.fillText(fitText(ctx, data.topArtist.name, W - x - PAD), x, y + 134);
    ctx.fillStyle = "rgba(255,255,255,0.6)";
    ctx.font = `400 30px ${FONT}`;
    ctx.fillText(
      `${number.format(data.topArtist.plays)} streams, ${number.format(data.topArtist.hours)} hours`,
      x,
      y + 182,
    );
  }

  // Top songs
  y = 700;
  ctx.fillStyle = "rgba(255,255,255,0.6)";
  ctx.font = `500 30px ${FONT}`;
  ctx.fillText("Top songs", PAD, y);
  y += 30;
  data.topTracks.slice(0, 5).forEach((track, i) => {
    const rowY = y + i * 86;
    ctx.fillStyle = "rgba(255,255,255,0.35)";
    ctx.font = `700 34px ${FONT}`;
    ctx.fillText(String(i + 1), PAD, rowY + 50);
    roundedImage(ctx, covers[i] ?? null, PAD + 50, rowY + 4, 68, 12);

    const x = PAD + 142;
    const streams = `${number.format(track.plays)}×`;
    ctx.fillStyle = "rgba(255,255,255,0.6)";
    ctx.font = `500 30px ${FONT}`;
    const streamsWidth = ctx.measureText(streams).width;
    ctx.fillText(streams, W - PAD - streamsWidth, rowY + 50);

    const room = W - PAD - streamsWidth - 30 - x;
    ctx.fillStyle = "#fff";
    ctx.font = `600 34px ${FONT}`;
    ctx.fillText(fitText(ctx, track.name, room), x, rowY + 36);
    ctx.fillStyle = "rgba(255,255,255,0.6)";
    ctx.font = `400 26px ${FONT}`;
    ctx.fillText(fitText(ctx, track.artist, room), x, rowY + 70);
  });

  // Stats
  const stats = [
    { value: number.format(data.hours), label: "Hours" },
    { value: number.format(data.streams), label: "Streams" },
    { value: number.format(data.artists), label: "Artists" },
  ];
  const column = (W - PAD * 2) / stats.length;
  stats.forEach((s, i) => {
    const x = PAD + i * column;
    ctx.fillStyle = "#fff";
    ctx.font = `700 60px ${FONT}`;
    ctx.fillText(s.value, x, 1248);
    ctx.fillStyle = "rgba(255,255,255,0.6)";
    ctx.font = `400 28px ${FONT}`;
    ctx.fillText(s.label, x, 1290);
  });

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("export_failed"))), "image/png");
  });
}

/** Renders the poster and starts the download. */
export async function downloadPoster(data: PosterData) {
  const blob = await renderPoster(data);
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `real-wrapped-${data.year}.png`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
