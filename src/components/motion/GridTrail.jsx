import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

/**
 * The cursor-trail grid from the reference video.
 * Static grid lines are plain CSS (.grid-lines); a canvas on top lights up the cells the
 * pointer passes over and lets them fade out. The rAF loop sleeps when nothing is lit.
 */
export default function GridTrail({ cell = 44, className }) {
  const wrap = useRef(null);
  const canvas = useRef(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const el = wrap.current;
    const cv = canvas.current;
    const ctx = cv.getContext("2d");
    const cells = new Map();
    const FADE_MS = 1100;
    let raf = 0, w = 0, h = 0, last = null, prev = 0, accent = "255 90 31";

    const readAccent = () => {
      const hex = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim().replace("#", "");
      if (hex.length === 6) accent = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(" ");
    };
    readAccent();
    const mo = new MutationObserver(readAccent);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

    const resize = () => {
      const r = el.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = r.width; h = r.height;
      cv.width = w * dpr; cv.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const ro = new ResizeObserver(resize);
    ro.observe(el);
    resize();

    const light = (cx, cy, a = 1) => {
      if (cx < 0 || cy < 0 || cx * cell > w || cy * cell > h) return;
      const k = `${cx},${cy}`;
      const cur = cells.get(k);
      cells.set(k, { cx, cy, a: Math.max(cur?.a ?? 0, a) });
    };

    // Fill the gap between two pointer samples so fast moves leave a continuous trail.
    const line = (x0, y0, x1, y1) => {
      const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0);
      const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
      let err = dx - dy;
      for (;;) {
        light(x0, y0);
        if (x0 === x1 && y0 === y1) break;
        const e2 = 2 * err;
        if (e2 > -dy) { err -= dy; x0 += sx; }
        if (e2 < dx) { err += dx; y0 += sy; }
      }
    };

    const draw = (now) => {
      const dt = prev ? now - prev : 16;
      prev = now;
      ctx.clearRect(0, 0, w, h);
      for (const [k, c] of cells) {
        c.a -= dt / FADE_MS;
        if (c.a <= 0) { cells.delete(k); continue; }
        const x = c.cx * cell, y = c.cy * cell;
        ctx.fillStyle = `rgb(${accent} / ${c.a * 0.13})`;
        ctx.fillRect(x + 0.5, y + 0.5, cell - 1, cell - 1);
        ctx.strokeStyle = `rgb(${accent} / ${c.a * 0.6})`;
        ctx.lineWidth = 1;
        ctx.strokeRect(x + 0.5, y + 0.5, cell - 1, cell - 1);
      }
      if (cells.size) raf = requestAnimationFrame(draw);
      else { raf = 0; prev = 0; }
    };

    const onMove = (e) => {
      const r = el.getBoundingClientRect();
      const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
      if (!inside) { last = null; return; }
      const cx = Math.floor((e.clientX - r.left) / cell);
      const cy = Math.floor((e.clientY - r.top) / cell);
      if (last) line(last.cx, last.cy, cx, cy); else light(cx, cy);
      if (Math.random() < 0.45) light(cx + (Math.random() < 0.5 ? -1 : 1), cy, 0.45); // soft edge
      last = { cx, cy };
      if (!raf) raf = requestAnimationFrame(draw);
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(raf);
      ro.disconnect();
      mo.disconnect();
    };
  }, [cell]);

  return (
    <div ref={wrap} aria-hidden className={cn("pointer-events-none absolute inset-0", className)}
      style={{ "--cell": `${cell}px`, maskImage: "radial-gradient(ellipse 75% 85% at 50% 45%, #000 35%, transparent 100%)" }}>
      <div className="grid-lines absolute inset-0" style={{ maskImage: "none" }} />
      <canvas ref={canvas} className="absolute inset-0 h-full w-full" />
    </div>
  );
}
