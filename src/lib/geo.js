import { CITIES } from "@/lib/constants";

const rad = (d) => (d * Math.PI) / 180;

export const kmBetween = ([lng1, lat1], [lng2, lat2]) => {
  const a = Math.sin(rad(lat2 - lat1) / 2) ** 2 +
    Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lng2 - lng1) / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

/** Name of the preset city within `maxKm` of the point, or "" when none is close. */
export const nearestCity = (coordinates, maxKm = 60) => {
  let best = null;
  for (const c of CITIES) {
    const d = kmBetween(coordinates, c.coordinates);
    if (d <= maxKm && (!best || d < best.d)) best = { name: c.name, d };
  }
  return best?.name ?? "";
};
