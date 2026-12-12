# SEO and GEO (search engines and AI assistants)

"GEO" here means Generative Engine Optimization: being readable and quotable for ChatGPT, Claude, Perplexity,
Google AI Overviews and similar. Local SEO (city pages) is covered too.

## What is in place

| Area | What | Where |
|---|---|---|
| Real HTML for crawlers | `/` and every `/gym-buddy/<city>` page is rendered to static HTML at build time, so crawlers that do not run JavaScript (most AI crawlers) see the full content. React then hydrates that same HTML. | `scripts/seo-build.mjs`, `src/entry-server.jsx` |
| Per-page head | title, description, canonical, robots, Open Graph, Twitter card, hreflang `en-IN`, geo tags on city pages. Updates on in-app navigation too. | `src/seo/*` |
| Structured data (JSON-LD) | Organization, WebSite, SoftwareApplication, FAQPage, WebPage, BreadcrumbList. It is generated from the same text that is shown on the page. | `src/seo/meta.js` |
| FAQ content | 8 factual questions, plain `<details>` so every answer is in the HTML. | `src/seo/site.js` |
| robots.txt | Public pages allowed, signed-in app and profiles blocked, AI crawlers named explicitly. | generated at build |
| sitemap.xml | Home and city pages. | generated at build |
| llms.txt, llms-full.txt | Plain summaries for AI assistants. | generated at build |
| Private pages | `noindex` meta plus `Disallow` for `/discover`, `/u/` (profiles), chat, settings, login... | `src/seo/meta.js` |
| PWA basics | web manifest and icons (installable on phones when served over HTTPS). | `public/` |
| Speed | app pages load on demand, fonts do not block rendering, no layout shift. | `src/app/router.jsx` |

Measured with Lighthouse (mobile, throttled): SEO 100, Accessibility 100, Best Practices 96, Performance 90 (home) and 94 (city page).

## Before you go live (important)

1. **Set your domain.** In `.env` (or the host's environment variables) set `VITE_SITE_URL=https://your-domain` and run `npm run build`.
   Without it the canonical links and sitemap point to localhost.
2. **Deploy the `dist/` folder** to Netlify, Cloudflare Pages or Vercel. The included `public/_redirects` and `vercel.json` already send every
   non-prerendered URL to `app-shell.html`. For nginx use
   `try_files $uri $uri/index.html /app-shell.html;`
3. **Search Console:** add the site in Google Search Console and Bing Webmaster Tools, submit `https://your-domain/sitemap.xml`,
   and use "URL inspection" on `/` once.
4. **Check the rich results** with Google's Rich Results Test on `/` (FAQ and application data).
5. Add your real social profile URLs to `SITE.sameAs` in `src/seo/site.js` once they exist.

## Honest limits

- Rankings depend on content, links and time. This makes the site fully crawlable and well described; it cannot promise a position.
- Only pages that are public and prerendered can be found (home and the city pages). Profiles, instants and posts are private by design.
- City pages: add a city to `SEO_CITIES` (`src/seo/site.js`) only where you really have, or are actively building, a community.
  Many near-identical city pages with no local substance can be treated as thin content by Google. Start with a few and give each real, local detail.
- `llms.txt` is a young convention. No major engine promises to use it; it costs nothing and may help.
- Unknown URLs still answer with HTTP 200 (a single-page app shows its own "not found" screen). That is normal for SPAs.
- Do not add fake ratings or user counts to the structured data; search engines penalise it.
