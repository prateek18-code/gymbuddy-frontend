// Build-time only (never shipped to the browser). scripts/seo-build.mjs calls render() for every public page
// and writes the result into dist/, so crawlers that don't run JavaScript still get the real content.
import { renderToString } from "react-dom/server";
import { Provider } from "react-redux";
import { Route, Routes, StaticRouter } from "react-router-dom";
import { store } from "@/app/store";
import RootLayout from "@/components/layout/RootLayout";
import Landing from "@/pages/Landing";
import CityLanding from "@/pages/CityLanding";
import { getMeta } from "@/seo/meta";
import { toHtml } from "@/seo/head";
import { AI_CRAWLERS, FAQ, FEATURES, PRIVATE_PREFIXES, PUBLIC_PATHS, SEO_CITIES, SITE, cityFaq } from "@/seo/site";

export function render(path) {
  const app = renderToString(
    <Provider store={store}>
      <StaticRouter location={path}>
        {/* same structure as the browser router, so React can hydrate this HTML in place */}
        <Routes>
          <Route element={<RootLayout />}>
            <Route path="/" element={<Landing />} />
            <Route path="gym-buddy/:city" element={<CityLanding />} />
          </Route>
        </Routes>
      </StaticRouter>
    </Provider>,
  );
  return { app, head: toHtml(getMeta(path)) };
}

// Head for pages that are NOT prerendered (login, the signed-in app...): keep them out of search results.
export const shellHead = () =>
  toHtml({ path: "/", title: "GymBuddy", description: SITE.description, robots: "noindex, follow", jsonLd: null });

export { AI_CRAWLERS, FAQ, FEATURES, PRIVATE_PREFIXES, PUBLIC_PATHS, SEO_CITIES, SITE, cityFaq };
