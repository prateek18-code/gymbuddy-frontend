// Feature switches. Flip these (or set the env vars) as the product grows.
export const FEATURES = {
  // Shows "Sponsored" placeholder slots. Replace <AdSlot> internals with a real ad network later.
  ads: import.meta.env.VITE_ADS_ENABLED !== "false",
};
