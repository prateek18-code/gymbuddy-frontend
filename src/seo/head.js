import { SITE } from "./site.js";
import { absUrl } from "./meta.js";

// One description of the <head> tags for a page, rendered two ways:
//   toHtml()      -> a string, used when the page is prerendered at build time
//   applyToDom()  -> real elements, used when the user navigates inside the app
// Every managed tag carries data-seo so it can be replaced cleanly.

export function headTags(meta) {
  const url = absUrl(meta.path);
  const image = `${SITE.url}${SITE.ogImage}`;
  const indexable = !meta.robots.startsWith("noindex");
  const tags = [
    { tag: "meta", name: "description", content: meta.description },
    { tag: "meta", name: "robots", content: meta.robots },
  ];

  if (indexable) {
    tags.push(
      { tag: "link", rel: "canonical", href: url },
      { tag: "link", rel: "alternate", hreflang: SITE.lang, href: url },
      { tag: "link", rel: "alternate", hreflang: "x-default", href: url },
      { tag: "meta", property: "og:type", content: "website" },
      { tag: "meta", property: "og:site_name", content: SITE.name },
      { tag: "meta", property: "og:locale", content: SITE.locale },
      { tag: "meta", property: "og:title", content: meta.title },
      { tag: "meta", property: "og:description", content: meta.description },
      { tag: "meta", property: "og:url", content: url },
      { tag: "meta", property: "og:image", content: image },
      { tag: "meta", property: "og:image:width", content: "1200" },
      { tag: "meta", property: "og:image:height", content: "630" },
      { tag: "meta", property: "og:image:alt", content: `${SITE.name}: ${SITE.tagline}` },
      { tag: "meta", name: "twitter:card", content: "summary_large_image" },
      { tag: "meta", name: "twitter:title", content: meta.title },
      { tag: "meta", name: "twitter:description", content: meta.description },
      { tag: "meta", name: "twitter:image", content: image },
    );
    if (SITE.twitterHandle) tags.push({ tag: "meta", name: "twitter:site", content: SITE.twitterHandle });
  }

  if (meta.geo) {
    tags.push(
      { tag: "meta", name: "geo.region", content: meta.geo.region },
      { tag: "meta", name: "geo.placename", content: meta.geo.placename },
      { tag: "meta", name: "geo.position", content: `${meta.geo.lat};${meta.geo.lng}` },
      { tag: "meta", name: "ICBM", content: `${meta.geo.lat}, ${meta.geo.lng}` },
    );
  }

  if (meta.jsonLd) tags.push({ tag: "script", type: "application/ld+json", json: meta.jsonLd });

  return tags;
}

const escapeAttr = (v) => String(v).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const escapeText = (v) => String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;");

export function toHtml(meta) {
  const body = headTags(meta)
    .map(({ tag, json, ...attrs }) => {
      if (tag === "script") return `<script data-seo type="application/ld+json">${JSON.stringify(json).replace(/</g, "\\u003c")}</script>`;
      const a = Object.entries(attrs).map(([k, v]) => `${k}="${escapeAttr(v)}"`).join(" ");
      return `<${tag} data-seo ${a}>`;
    })
    .join("\n    ");

  return `<title>${escapeText(meta.title)}</title>\n    ${body}`;
}

export function applyToDom(meta) {
  document.title = meta.title;
  document.head.querySelectorAll("[data-seo]").forEach((el) => el.remove());

  headTags(meta).forEach(({ tag, json, ...attrs }) => {
    const el = document.createElement(tag);
    el.setAttribute("data-seo", "");
    if (tag === "script") { el.type = "application/ld+json"; el.textContent = JSON.stringify(json); }
    else Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
    document.head.appendChild(el);
  });
}
