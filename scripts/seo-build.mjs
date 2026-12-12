// Runs after `vite build` and the SSR build. Turns dist/ into an SEO- and AI-friendly site:
//   - prerenders every public page into real HTML (dist/index.html, dist/gym-buddy/<city>/index.html)
//   - keeps a clean app-shell.html for every other URL (login, the signed-in app)
//   - writes robots.txt, sitemap.xml, llms.txt and llms-full.txt for the configured VITE_SITE_URL
import fs from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";

const root = path.resolve(import.meta.dirname, "..");
const dist = path.join(root, "dist");

const mod = await import(pathToFileURL(path.join(root, "dist-ssr", "entry-server.js")).href);
const { SITE, PUBLIC_PATHS, PRIVATE_PREFIXES, AI_CRAWLERS, FAQ, FEATURES, SEO_CITIES, cityFaq } = mod;

const MARK = /<!--seo:start-->[\s\S]*?<!--seo:end-->/;
const ROOT = '<div id="root"></div>';

const template = await fs.readFile(path.join(dist, "index.html"), "utf8");
if (!MARK.test(template) || !template.includes(ROOT)) {
  throw new Error("index.html is missing the <!--seo:start--> ... <!--seo:end--> block or <div id=\"root\"></div>");
}

const write = async (file, content) => {
  await fs.mkdir(path.dirname(path.join(dist, file)), { recursive: true });
  await fs.writeFile(path.join(dist, file), content);
};

// 1) the shell served for every non-public URL
await write("app-shell.html", template.replace(MARK, `<!--seo:start-->\n    ${mod.shellHead()}\n    <!--seo:end-->`));

// 2) prerendered public pages
for (const route of PUBLIC_PATHS) {
  const { app, head } = mod.render(route);
  const html = template
    .replace(MARK, `<!--seo:start-->\n    ${head}\n    <!--seo:end-->`)
    .replace(ROOT, `<div id="root" data-prerendered="1" data-prerendered-path="${route}">${app}</div>`);
  await write(route === "/" ? "index.html" : path.join(route, "index.html"), html);
  console.log(`prerendered ${route}  (${(html.length / 1024).toFixed(1)} KB)`);
}

// 3) robots.txt
const disallow = PRIVATE_PREFIXES.map((p) => `Disallow: ${p}`).join("\n");
const group = (agent) => `User-agent: ${agent}\nAllow: /\n${disallow}\n`;
await write("robots.txt", [
  group("*"),
  "# AI search and assistant crawlers are welcome to read the public pages.",
  "# Delete a block below if you do not want that crawler to use your pages.",
  ...AI_CRAWLERS.map(group),
  `Sitemap: ${SITE.url}/sitemap.xml`,
  "",
].join("\n"));

// 4) sitemap.xml
const today = new Date().toISOString().slice(0, 10);
const loc = (p) => (p === "/" ? `${SITE.url}/` : `${SITE.url}${p}`);
await write("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${PUBLIC_PATHS.map((p) => `  <url>\n    <loc>${loc(p)}</loc>\n    <lastmod>${today}</lastmod>\n  </url>`).join("\n")}
</urlset>
`);

// 5) llms.txt (short) and llms-full.txt (complete): plain-language summaries for AI assistants
const faqMd = (items) => items.map(({ q, a }) => `### ${q}\n${a}`).join("\n\n");
const pages = [
  `- [GymBuddy home](${loc("/")}): what GymBuddy is, how it works and common questions.`,
  ...SEO_CITIES.map((c) => `- [Find a gym partner in ${c.name}](${loc(`/gym-buddy/${c.slug}`)}): how to find a workout buddy in ${c.name}, ${c.state}.`),
];

await write("llms.txt", `# ${SITE.name}

> ${SITE.shortDefinition}

${SITE.description}

## Pages
${pages.join("\n")}

## Key facts
${FEATURES.map((f) => `- ${f}`).join("\n")}

## More detail
- [Full description and FAQ](${SITE.url}/llms-full.txt)
`);

await write("llms-full.txt", `# ${SITE.name}: full description

> ${SITE.shortDefinition}

## What GymBuddy does
${FEATURES.map((f) => `- ${f}`).join("\n")}

## Frequently asked questions
${faqMd(FAQ)}

${SEO_CITIES.map((c) => `## Gym partners in ${c.name}, ${c.state}\n${c.blurb}\nPage: ${loc(`/gym-buddy/${c.slug}`)}\n\n${faqMd(cityFaq(c))}`).join("\n\n")}

## Contact and updates
Website: ${SITE.url}/
`);

console.log(`\nSEO files written for ${SITE.url}`);
if (SITE.url.includes("localhost")) {
  console.log("Note: VITE_SITE_URL is not set, so sitemap/canonical URLs use localhost. Set it before building for production.");
}
