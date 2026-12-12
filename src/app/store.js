import { configureStore } from "@reduxjs/toolkit";
import { api } from "./api";
import auth from "@/features/auth/authSlice";
import theme from "@/features/theme/themeSlice";
import discover from "@/features/discover/discoverSlice";

export const store = configureStore({
  reducer: { [api.reducerPath]: api.reducer, auth, theme, discover },
  middleware: (gdm) => gdm().concat(api.middleware),
});
