import { createSelector, createSlice } from "@reduxjs/toolkit";
import { api } from "@/app/api";

const DAY = 24 * 60 * 60 * 1000;
// Skips are saved on the server too (POST /buddies/:id/pass). This local copy only makes
// a card disappear instantly and survive a quick refresh.
const loadPassed = () => {
  try {
    const raw = JSON.parse(localStorage.getItem("gb-passed") || "{}");
    const now = Date.now();
    return Object.fromEntries(Object.entries(raw).filter(([, t]) => now - t < DAY));
  } catch { return {}; }
};
const savePassed = (p) => { try { localStorage.setItem("gb-passed", JSON.stringify(p)); } catch { /* ignore */ } };
const loadMode = () => { try { return localStorage.getItem("gb-discover-mode") || "swipe"; } catch { return "swipe"; } };

const fresh = { items: [], page: 0, hasNext: true };

const slice = createSlice({
  name: "discover",
  initialState: { ...fresh, mode: loadMode(), sort: "match", passed: loadPassed(), sent: [], undo: [] },
  reducers: {
    // Swipe deck hides skipped people, the feed shows them again, so each mode loads its own list.
    setMode(s, { payload }) {
      if (s.mode === payload) return;
      s.mode = payload;
      Object.assign(s, fresh);
      try { localStorage.setItem("gb-discover-mode", payload); } catch { /* ignore */ }
    },
    setSort(s, { payload }) { s.sort = payload; },
    passBuddy(s, { payload }) {
      s.passed[payload] = Date.now();
      s.undo.push(payload);
      if (s.undo.length > 10) s.undo.shift();
      savePassed(s.passed);
    },
    // Returns the id that was brought back (or nothing) so the caller can tell the server
    undoPass(s) {
      const id = s.undo.pop();
      if (id) { delete s.passed[id]; savePassed(s.passed); }
    },
    markSent(s, { payload }) { if (!s.sent.includes(payload)) s.sent.push(payload); },
    unmarkSent(s, { payload }) { s.sent = s.sent.filter((id) => id !== payload); },
    resetDiscover(s) { Object.assign(s, fresh); s.sent = []; s.undo = []; },
  },
  extraReducers: (b) => {
    b.addMatcher(api.endpoints.discover.matchFulfilled, (s, { payload, meta }) => {
      const page = meta.arg.originalArgs.page ?? 1;
      const incoming = payload.data ?? [];
      if (page === 1) s.items = incoming;
      else {
        const seen = new Set(s.items.map((i) => i.userId));
        s.items.push(...incoming.filter((i) => !seen.has(i.userId)));
      }
      s.page = page;
      s.hasNext = Boolean(payload.pagination?.hasNextPage);
    });
  },
});

export const { setMode, setSort, passBuddy, undoPass, markSent, unmarkSent, resetDiscover } = slice.actions;
export default slice.reducer;

export const selectVisibleBuddies = createSelector(
  [(s) => s.discover.items, (s) => s.discover.passed, (s) => s.discover.sent, (s) => s.discover.sort, (s) => s.discover.mode],
  (items, passed, sent, sort, mode) => {
    // In the feed, skipped people stay visible (the server marks them with passed: true)
    const list = items.filter((i) => !sent.includes(i.userId) && (mode === "feed" || !passed[i.userId]));
    if (mode === "feed" && sort === "distance") {
      return [...list].sort((a, b) => (a.distanceKm ?? 1e9) - (b.distanceKm ?? 1e9));
    }
    return list;
  },
);

export const selectLastPassed = (s) => s.discover.undo.at(-1) ?? null;
