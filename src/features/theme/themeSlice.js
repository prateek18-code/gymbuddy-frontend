import { createSlice } from "@reduxjs/toolkit";

const saved = () => { try { return localStorage.getItem("gb-theme") || "dark"; } catch { return "dark"; } };

const slice = createSlice({
  name: "theme",
  initialState: { mode: saved() },
  reducers: {
    toggleTheme(s) { s.mode = s.mode === "dark" ? "light" : "dark"; },
  },
});
export const { toggleTheme } = slice.actions;
export default slice.reducer;
