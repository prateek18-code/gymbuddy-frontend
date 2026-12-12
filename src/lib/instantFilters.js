// Filters and stickers for instants.
// Each filter is plain data, rendered two ways from the SAME numbers:
//   - live preview / still preview: CSS filter + blended overlay divs
//   - final photo: canvas pixels + canvas gradients (bakeInstant)
// so what you see while choosing is what the other person gets.

export const FILTERS = [
  { id: "normal", name: "Normal", emoji: "🙂", color: {}, layers: [] },
  {
    id: "glow", name: "Glow", emoji: "✨",
    color: { brightness: 1.06, contrast: 1.04, saturate: 1.25 },
    layers: [{ kind: "linear", angle: 180, stops: [[0, "rgba(255,214,170,0.30)"], [1, "rgba(255,160,200,0.22)"]], blend: "soft-light" }],
  },
  {
    id: "pump", name: "Pump", emoji: "🔥",
    color: { contrast: 1.25, saturate: 1.15, brightness: 0.98 },
    layers: [
      { kind: "linear", angle: 0, stops: [[0, "rgba(255,90,31,0.60)"], [0.6, "rgba(255,90,31,0)"]], blend: "overlay" },
      { kind: "vignette", strength: 0.5 },
    ],
  },
  {
    id: "neon", name: "Neon", emoji: "💜",
    color: { saturate: 1.5, contrast: 1.12, hue: -8 },
    layers: [{ kind: "linear", angle: 135, stops: [[0, "rgba(255,0,150,0.50)"], [1, "rgba(0,210,255,0.50)"]], blend: "overlay" }],
  },
  {
    id: "sunset", name: "Sunset", emoji: "🌇",
    color: { saturate: 1.2, contrast: 1.05 },
    layers: [{ kind: "linear", angle: 160, stops: [[0, "rgba(255,170,40,0.55)"], [1, "rgba(220,60,140,0.50)"]], blend: "overlay" }],
  },
  {
    id: "ice", name: "Ice", emoji: "🧊",
    color: { brightness: 1.05, saturate: 0.95, hue: -12 },
    layers: [{ kind: "linear", angle: 180, stops: [[0, "rgba(120,220,255,0.35)"], [1, "rgba(60,110,255,0.30)"]], blend: "overlay" }],
  },
  {
    id: "film", name: "Film", emoji: "🎞️",
    color: { sepia: 0.3, contrast: 1.08, saturate: 0.9, brightness: 1.02 },
    layers: [{ kind: "vignette", strength: 0.4 }],
  },
  {
    id: "noir", name: "Noir", emoji: "🖤",
    color: { grayscale: 1, contrast: 1.3, brightness: 0.96 },
    layers: [{ kind: "vignette", strength: 0.55 }],
  },
];

export const STICKERS = [
  { id: "none", text: "", label: "No sticker" },
  { id: "pr", text: "💪 PR DAY" },
  { id: "leg", text: "🔥 LEG DAY" },
  { id: "spot", text: "🏋️ SPOT ME?" },
  { id: "pump", text: "⚡ PUMP MODE" },
  { id: "rest", text: "😮‍💨 REST DAY" },
];

export const getFilter = (id) => FILTERS.find((f) => f.id === id) ?? FILTERS[0];
export const getSticker = (id) => STICKERS.find((s) => s.id === id) ?? STICKERS[0];

/* ---------- CSS side (preview) ---------- */

export const colorCss = (c = {}) => {
  const parts = [];
  if (c.brightness != null) parts.push(`brightness(${c.brightness})`);
  if (c.contrast != null) parts.push(`contrast(${c.contrast})`);
  if (c.saturate != null) parts.push(`saturate(${c.saturate})`);
  if (c.grayscale != null) parts.push(`grayscale(${c.grayscale})`);
  if (c.sepia != null) parts.push(`sepia(${c.sepia})`);
  if (c.hue != null) parts.push(`hue-rotate(${c.hue}deg)`);
  return parts.length ? parts.join(" ") : "none";
};

const stopsCss = (stops) => stops.map(([p, col]) => `${col} ${p * 100}%`).join(", ");

export const layerStyle = (layer) =>
  layer.kind === "vignette"
    ? { background: `radial-gradient(circle farthest-corner at 50% 50%, rgba(0,0,0,0) 45%, rgba(0,0,0,${layer.strength}) 100%)` }
    : { background: `linear-gradient(${layer.angle}deg, ${stopsCss(layer.stops)})`, mixBlendMode: layer.blend };

/* ---------- canvas side (final photo) ---------- */

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

// Same order as colorCss. Each step is clamped like separate CSS filter functions.
function applyColor(data, c) {
  const { brightness = 1, contrast = 1, saturate = 1, grayscale = 0, sepia = 0, hue = 0 } = c;
  const s = saturate, a = 1 - grayscale, p = 1 - sepia;
  const rad = (hue * Math.PI) / 180, cos = Math.cos(rad), sin = Math.sin(rad);

  const hueM = [
    0.213 + cos * 0.787 - sin * 0.213, 0.715 - cos * 0.715 - sin * 0.715, 0.072 - cos * 0.072 + sin * 0.928,
    0.213 - cos * 0.213 + sin * 0.143, 0.715 + cos * 0.285 + sin * 0.140, 0.072 - cos * 0.072 - sin * 0.283,
    0.213 - cos * 0.213 - sin * 0.787, 0.715 - cos * 0.715 + sin * 0.715, 0.072 + cos * 0.928 + sin * 0.072,
  ];

  for (let i = 0; i < data.length; i += 4) {
    let r = data[i] / 255, g = data[i + 1] / 255, b = data[i + 2] / 255;

    if (brightness !== 1) { r = clamp01(r * brightness); g = clamp01(g * brightness); b = clamp01(b * brightness); }
    if (contrast !== 1) { r = clamp01((r - 0.5) * contrast + 0.5); g = clamp01((g - 0.5) * contrast + 0.5); b = clamp01((b - 0.5) * contrast + 0.5); }

    if (s !== 1) {
      const nr = (0.213 + 0.787 * s) * r + (0.715 - 0.715 * s) * g + (0.072 - 0.072 * s) * b;
      const ng = (0.213 - 0.213 * s) * r + (0.715 + 0.285 * s) * g + (0.072 - 0.072 * s) * b;
      const nb = (0.213 - 0.213 * s) * r + (0.715 - 0.715 * s) * g + (0.072 + 0.928 * s) * b;
      r = clamp01(nr); g = clamp01(ng); b = clamp01(nb);
    }

    if (grayscale) {
      const nr = (0.2126 + 0.7874 * a) * r + (0.7152 - 0.7152 * a) * g + (0.0722 - 0.0722 * a) * b;
      const ng = (0.2126 - 0.2126 * a) * r + (0.7152 + 0.2848 * a) * g + (0.0722 - 0.0722 * a) * b;
      const nb = (0.2126 - 0.2126 * a) * r + (0.7152 - 0.7152 * a) * g + (0.0722 + 0.9278 * a) * b;
      r = clamp01(nr); g = clamp01(ng); b = clamp01(nb);
    }

    if (sepia) {
      const nr = (0.393 + 0.607 * p) * r + (0.769 - 0.769 * p) * g + (0.189 - 0.189 * p) * b;
      const ng = (0.349 - 0.349 * p) * r + (0.686 + 0.314 * p) * g + (0.168 - 0.168 * p) * b;
      const nb = (0.272 - 0.272 * p) * r + (0.534 - 0.534 * p) * g + (0.131 + 0.869 * p) * b;
      r = clamp01(nr); g = clamp01(ng); b = clamp01(nb);
    }

    if (hue) {
      const nr = hueM[0] * r + hueM[1] * g + hueM[2] * b;
      const ng = hueM[3] * r + hueM[4] * g + hueM[5] * b;
      const nb = hueM[6] * r + hueM[7] * g + hueM[8] * b;
      r = clamp01(nr); g = clamp01(ng); b = clamp01(nb);
    }

    data[i] = r * 255; data[i + 1] = g * 255; data[i + 2] = b * 255;
  }
}

function drawLayer(ctx, layer, w, h) {
  let gradient;

  if (layer.kind === "vignette") {
    gradient = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.hypot(w / 2, h / 2));
    gradient.addColorStop(0, "rgba(0,0,0,0)");
    gradient.addColorStop(0.45, "rgba(0,0,0,0)");
    gradient.addColorStop(1, `rgba(0,0,0,${layer.strength})`);
  } else {
    // same geometry as CSS linear-gradient(<angle>deg, ...)
    const rad = (layer.angle * Math.PI) / 180;
    const dx = Math.sin(rad), dy = -Math.cos(rad);
    const len = Math.abs(w * dx) + Math.abs(h * dy);
    gradient = ctx.createLinearGradient(w / 2 - (dx * len) / 2, h / 2 - (dy * len) / 2, w / 2 + (dx * len) / 2, h / 2 + (dy * len) / 2);
    layer.stops.forEach(([p, col]) => gradient.addColorStop(p, col));
  }

  ctx.globalCompositeOperation = layer.blend ?? "source-over";
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = "source-over";
}

function drawSticker(ctx, sticker, w, h) {
  const size = w * 0.055; // matches 5.5cqw in the DOM preview
  ctx.font = `800 ${size}px Archivo, system-ui, sans-serif`;
  const textW = ctx.measureText(sticker.text).width;
  const padX = size * 0.75, padY = size * 0.4;
  const pillW = textW + padX * 2, pillH = size * 1.2 + padY * 2;
  const x = (w - pillW) / 2, y = h * 0.84 - pillH / 2, r = pillH / 2;

  ctx.fillStyle = "rgba(255,255,255,0.92)";
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + pillW, y, x + pillW, y + pillH, r);
  ctx.arcTo(x + pillW, y + pillH, x, y + pillH, r);
  ctx.arcTo(x, y + pillH, x, y, r);
  ctx.arcTo(x, y, x + pillW, y, r);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#111";
  ctx.textBaseline = "middle";
  ctx.textAlign = "center";
  ctx.fillText(sticker.text, w / 2, y + pillH / 2 + size * 0.04);
}

/** Applies the chosen filter + sticker to the raw photo and returns the JPEG that gets uploaded. */
export async function bakeInstant(rawBlob, { filterId = "normal", stickerId = "none", quality = 0.86 } = {}) {
  const filter = getFilter(filterId);
  const sticker = getSticker(stickerId);

  const bitmap = await createImageBitmap(rawBlob);
  const { width: w, height: h } = bitmap;
  const canvas = document.createElement("canvas");
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(bitmap, 0, 0);
  bitmap.close?.();

  if (colorCss(filter.color) !== "none") {
    const img = ctx.getImageData(0, 0, w, h);
    applyColor(img.data, filter.color);
    ctx.putImageData(img, 0, 0);
  }

  filter.layers.forEach((layer) => drawLayer(ctx, layer, w, h));
  if (sticker.text) drawSticker(ctx, sticker, w, h);

  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not create the photo"))), "image/jpeg", quality));
}
