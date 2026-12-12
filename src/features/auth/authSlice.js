import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { api } from "@/app/api";

const read = () => {
  try {
    return JSON.parse(localStorage.getItem("gb-user"));
  } catch {
    return null;
  }
};
const write = (u) => {
  try {
    if (u) localStorage.setItem("gb-user", JSON.stringify(u));
    else localStorage.removeItem("gb-user");
  } catch {
    /* ignore */
  }
};

/**
 * Backend has no /auth/me. GET /profile/me does the job:
 *  200 → logged in + profile exists, 404 → logged in but needs onboarding,
 *  401 (after a failed silent refresh) → guest.
 */
const probe = async (dispatch) => {
  const req = dispatch(
    api.endpoints.getMyProfile.initiate(undefined, { forceRefetch: true }),
  );
  const res = await req;
  req.unsubscribe();
  if (!res.error) return { authed: true, hasProfile: true };
  if (res.error.status === 404) return { authed: true, hasProfile: false };
  return { authed: false, hasProfile: null };
};

export const bootstrapSession = createAsyncThunk(
  "auth/bootstrap",
  (_, { dispatch }) => probe(dispatch),
);
export const checkProfile = createAsyncThunk(
  "auth/checkProfile",
  (_, { dispatch }) => probe(dispatch),
);

const initial = { user: read(), status: "loading", hasProfile: null };

const slice = createSlice({
  name: "auth",
  initialState: initial,
  reducers: {
    loggedIn(state, { payload }) {
      state.user = payload;
      state.status = "authenticated";
      state.hasProfile = null; // unknown until the route loader checks
      write(payload);
    },
    profileCreated(state) {
      state.hasProfile = true;
    },
    loggedOut(state) {
      state.user = null;
      state.status = "guest";
      state.hasProfile = null;
      write(null);
    },
  },
  extraReducers: (b) => {
    b.addCase(bootstrapSession.fulfilled, (s, { payload }) => {
      s.status = payload.authed ? "authenticated" : "guest";
      s.hasProfile = payload.hasProfile;
      if (!payload.authed) {
        s.user = null;
        write(null);
      }
    });
    b.addCase(bootstrapSession.rejected, (s) => {
      s.status = "guest";
    });
    b.addCase(checkProfile.fulfilled, (s, { payload }) => {
      if (!payload.authed) {
        s.status = "guest";
        s.user = null;
        write(null);
      } else s.hasProfile = payload.hasProfile;
    });
    b.addCase("auth/sessionExpired", (s) => {
      s.status = "guest";
      s.user = null;
      s.hasProfile = null;
      write(null);
    });
  },
});

export const { loggedIn, loggedOut, profileCreated } = slice.actions;
export default slice.reducer;
