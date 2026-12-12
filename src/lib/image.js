/** Resize any image (File, Blob or <video>/<canvas>) to a JPEG blob with the longest edge <= maxEdge. */
export async function toJpegBlob(source, { maxEdge = 1080, quality = 0.82, mirror = false } = {}) {
  let bitmap = null;
  let w, h, draw;

  if (source instanceof Blob) {
    bitmap = await createImageBitmap(source, { imageOrientation: "from-image" });
    w = bitmap.width; h = bitmap.height;
    draw = (ctx, cw, ch) => ctx.drawImage(bitmap, 0, 0, cw, ch);
  } else {
    // <video> element
    w = source.videoWidth; h = source.videoHeight;
    draw = (ctx, cw, ch) => ctx.drawImage(source, 0, 0, cw, ch);
  }

  const scale = Math.min(1, maxEdge / Math.max(w, h));
  const cw = Math.round(w * scale);
  const ch = Math.round(h * scale);

  const canvas = document.createElement("canvas");
  canvas.width = cw; canvas.height = ch;
  const ctx = canvas.getContext("2d");
  if (mirror) { ctx.translate(cw, 0); ctx.scale(-1, 1); } // selfie camera is shown mirrored, keep it that way
  draw(ctx, cw, ch);
  bitmap?.close?.();

  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not process the image"))), "image/jpeg", quality));
}

/**
 * Crops the largest centred area with the given aspect (default 3:4 portrait) from a
 * <video> element or an image Blob and returns it as a JPEG blob. This is the "raw" photo:
 * filters and stickers are applied afterwards by bakeInstant().
 */
export async function captureCover(source, { aspect = 3 / 4, maxWidth = 1080, quality = 0.92, mirror = false } = {}) {
  let bitmap = null;
  let sw, sh, drawable;

  if (source instanceof Blob) {
    bitmap = await createImageBitmap(source, { imageOrientation: "from-image" });
    sw = bitmap.width; sh = bitmap.height; drawable = bitmap;
  } else {
    sw = source.videoWidth; sh = source.videoHeight; drawable = source;
  }

  let cw = sw;
  let ch = sw / aspect;
  if (ch > sh) { ch = sh; cw = sh * aspect; }
  const sx = (sw - cw) / 2;
  const sy = (sh - ch) / 2;

  const outW = Math.min(maxWidth, Math.round(cw));
  const outH = Math.round(outW / aspect);

  const canvas = document.createElement("canvas");
  canvas.width = outW; canvas.height = outH;
  const ctx = canvas.getContext("2d");
  if (mirror) { ctx.translate(outW, 0); ctx.scale(-1, 1); }
  ctx.drawImage(drawable, sx, sy, cw, ch, 0, 0, outW, outH);
  bitmap?.close?.();

  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not process the image"))), "image/jpeg", quality));
}
