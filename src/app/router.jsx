import { createBrowserRouter, redirect } from "react-router-dom";
import { store } from "./store";
import { bootstrapSession, checkProfile } from "@/features/auth/authSlice";

// Public pages that search engines index. They stay in the main bundle so the first visit is fast.
import RootLayout from "@/components/layout/RootLayout";
import RouteError from "@/pages/RouteError";
import Landing from "@/pages/Landing";
import CityLanding from "@/pages/CityLanding";

// Everything else loads on demand (sockets, charts of the signed-in app etc. are not needed to read the landing page).
const page = (load) => async () => ({ Component: (await load()).default });
const AuthLayout = page(() => import("@/components/layout/AuthLayout"));
const AppLayout = page(() => import("@/components/layout/AppLayout"));

// ---- loaders ---------------------------------------------------------------
let boot;
const ensureSession = () => (boot ??= store.dispatch(bootstrapSession()));

/** Protected routes: needs a valid session, and a profile (otherwise → /onboarding). */
const requireAuth = async ({ request }) => {
  await ensureSession();
  const url = new URL(request.url);
  let { auth } = store.getState();
  if (auth.status !== "authenticated") {
    throw redirect(
      `/login?next=${encodeURIComponent(url.pathname + url.search)}`,
    );
  }
  if (auth.hasProfile === null) {
    await store.dispatch(checkProfile());
    auth = store.getState().auth;
    if (auth.status !== "authenticated") throw redirect("/login");
  }
  if (!auth.hasProfile && url.pathname !== "/onboarding")
    throw redirect("/onboarding");
  if (auth.hasProfile && url.pathname === "/onboarding")
    throw redirect("/discover");
  return null;
};

/** Login/register: signed-in users go straight to the app. */
const guestOnly = async () => {
  await ensureSession();
  const { auth } = store.getState();
  if (auth.status === "authenticated")
    throw redirect(auth.hasProfile === false ? "/onboarding" : "/discover");
  return null;
};

/** Landing page must not wait on the network; navbar just reads auth state when it arrives. */
const warmSession = () => {
  ensureSession();
  return null;
};

// ---- routes ----------------------------------------------------------------
const routes = [
  {
    id: "root",
    element: <RootLayout />,
    errorElement: <RouteError />,
    children: [
      { id: "home", path: "/", element: <Landing />, loader: warmSession },
      {
        id: "city",
        path: "gym-buddy/:city",
        element: <CityLanding />,
        loader: warmSession,
      },
      {
        lazy: AuthLayout,
        loader: guestOnly,
        children: [
          { path: "login", lazy: page(() => import("@/pages/Login")) },
          { path: "register", lazy: page(() => import("@/pages/Register")) },
          {
            path: "forgot-password",
            lazy: page(() => import("@/pages/ForgotPassword")),
          },
        ],
      },
      {
        path: "auth/callback",
        lazy: page(() => import("@/pages/GoogleCallback")),
      },
      {
        path: "onboarding",
        lazy: page(() => import("@/pages/Onboarding")),
        loader: requireAuth,
      },
      {
        lazy: AppLayout,
        loader: requireAuth,
        children: [
          { path: "discover", lazy: page(() => import("@/pages/Discover")) },
          { path: "requests", lazy: page(() => import("@/pages/Requests")) },
          { path: "buddies", lazy: page(() => import("@/pages/Buddies")) },
          { path: "posts", lazy: page(() => import("@/pages/Posts")) },
          { path: "p/:postId", lazy: page(() => import("@/pages/PostView")) },
          { path: "messages", lazy: page(() => import("@/pages/Messages")) },
          {
            path: "messages/:conversationId",
            lazy: page(() => import("@/pages/Chat")),
          },
          // old links (Buddies page, notifications) → the buddy's conversation
          {
            path: "chat/:connectionId",
            lazy: page(() => import("@/pages/ChatRedirect")),
          },
          {
            path: "notifications",
            lazy: page(() => import("@/pages/Notifications")),
          },
          { path: "profile", lazy: page(() => import("@/pages/Profile")) },
          {
            path: "preferences",
            lazy: page(() => import("@/pages/Preferences")),
          },
          { path: "settings", lazy: page(() => import("@/pages/Settings")) },
          {
            path: "u/:userId",
            lazy: page(() => import("@/pages/PublicProfile")),
          },
          { path: "pricing", lazy: page(() => import("@/pages/Pricing")) },
        ],
      },
      { path: "*", element: <RouteError notFound /> },
    ],
  },
];

/** Loader data for the pages that are prerendered: their loader only warms the session, so it returns nothing. */
export const hydrationFor = (path) => {
  if (path === "/") return { loaderData: { home: null } };
  if (/^\/gym-buddy\/[a-z-]+$/.test(path))
    return { loaderData: { city: null } };
  return undefined;
};

/**
 * With hydrationData the router starts "ready" (no loader run, no blank frame), which lets React reuse the
 * prerendered HTML instead of replacing it. We still start the session check ourselves.
 */
export const createAppRouter = (hydrationData) => {
  if (hydrationData) warmSession();
  return createBrowserRouter(
    routes,
    hydrationData ? { hydrationData } : undefined,
  );
};
