import { StrictMode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { Provider } from "react-redux";
import { RouterProvider } from "react-router-dom";
import { store } from "@/app/store";
import { createAppRouter, hydrationFor } from "@/app/router";
import { registerSW } from "virtual:pwa-register";
import "./index.css";

const container = document.getElementById("root");

// scripts/seo-build.mjs puts the real HTML of the public pages inside #root. When it belongs to the page being
// visited React hydrates it in place (no flicker, and the first paint is the LCP). Otherwise start clean.
const current = location.pathname.length > 1 ? location.pathname.replace(/\/+$/, "") : "/";
const prerendered = Boolean(container.dataset.prerendered) && container.dataset.prerenderedPath === current;

if (!prerendered) {
  container.replaceChildren();
  delete container.dataset.prerendered;
}

const app = (
  <StrictMode>
    <Provider store={store}>
      <RouterProvider router={createAppRouter(prerendered ? hydrationFor(current) : undefined)} />
    </Provider>
  </StrictMode>
);

// Hydration should reuse the server HTML. If it ever cannot, React falls back to a normal render; this logs why.
const onRecoverableError = (error) => console.warn("[hydration] fell back to client render:", error?.message ?? error);

if (prerendered) hydrateRoot(container, app, { onRecoverableError });
else createRoot(container).render(app);
// PWA: lets the app be installed on the home screen and keeps the static files cached.
// A new version is picked up automatically on the next visit.
registerSW({ immediate: true });