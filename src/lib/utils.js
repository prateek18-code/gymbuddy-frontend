import clsx from "clsx";
export const cn = clsx;

export const initials = (name = "") =>
  name.trim().split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase()).join("") || "?";

export const timeAgo = (date) => {
  const s = Math.max(1, Math.floor((Date.now() - new Date(date).getTime()) / 1000));
  if (s < 60) return "just now";
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d}d ago`;
  return new Date(date).toLocaleDateString([], { day: "numeric", month: "short" });
};

export const formatTime = (d) =>
  new Date(d).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

// Backend errors look like { success:false, message, errors } and RTK Query puts that in error.data
export const errMsg = (e, fallback = "Something went wrong") =>
  e?.data?.message || e?.error || e?.message || fallback;

// Deterministic gradient for users without a photo
export const avatarGradient = (seed = "") => {
  let h = 0;
  for (const c of String(seed)) h = (h * 31 + c.charCodeAt(0)) % 360;
  return `linear-gradient(135deg, hsl(${(h + 15) % 360} 85% 55%), hsl(${(h + 55) % 360} 85% 40%))`;
};
