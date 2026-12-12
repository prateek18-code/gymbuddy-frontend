import { FAQ, FEATURES, PRIVATE_PREFIXES, SEO_CITIES, SITE, cityFaq, getCity } from "./site.js";

const abs = (path) => `${SITE.url}${path === "/" ? "" : path}`;
const absUrl = (path) => (path === "/" ? `${SITE.url}/` : `${SITE.url}${path}`);

const faqLd = (items) => ({
  "@type": "FAQPage",
  mainEntity: items.map(({ q, a }) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
});

const organizationLd = () => ({
  "@type": "Organization",
  "@id": `${SITE.url}/#organization`,
  name: SITE.name,
  url: `${SITE.url}/`,
  logo: { "@type": "ImageObject", url: abs(SITE.logo), width: 512, height: 512 },
  ...(SITE.sameAs.length ? { sameAs: SITE.sameAs } : {}),
});

const websiteLd = () => ({
  "@type": "WebSite",
  "@id": `${SITE.url}/#website`,
  url: `${SITE.url}/`,
  name: SITE.name,
  description: SITE.description,
  inLanguage: SITE.lang,
  publisher: { "@id": `${SITE.url}/#organization` },
});

const applicationLd = (extra = {}) => ({
  "@type": "SoftwareApplication",
  "@id": `${SITE.url}/#app`,
  name: SITE.name,
  description: SITE.shortDefinition,
  applicationCategory: "HealthApplication",
  operatingSystem: "Web",
  url: `${SITE.url}/`,
  inLanguage: SITE.lang,
  featureList: FEATURES,
  offers: { "@type": "Offer", price: "0", priceCurrency: "INR" },
  publisher: { "@id": `${SITE.url}/#organization` },
  ...extra,
});

const NOINDEX = "noindex, nofollow";
const INDEX = "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1";

const homeMeta = () => ({
  path: "/",
  title: "GymBuddy: Find a Gym Partner Near You | Workout Buddy App",
  description: SITE.description,
  robots: INDEX,
  jsonLd: { "@context": "https://schema.org", "@graph": [organizationLd(), websiteLd(), applicationLd(), faqLd(FAQ)] },
});

const cityMeta = (city) => {
  const path = `/gym-buddy/${city.slug}`;
  const title = `Find a Gym Partner in ${city.name} | GymBuddy`;
  const description = `Looking for a gym partner in ${city.name}? GymBuddy matches you with lifters nearby by goal, experience and workout style. Swipe, chat and train together.`;
  return {
    path, title, description, robots: INDEX,
    geo: { region: city.region, placename: `${city.name}, ${city.state}`, lat: city.lat, lng: city.lng },
    jsonLd: {
      "@context": "https://schema.org",
      "@graph": [
        organizationLd(),
        websiteLd(),
        {
          "@type": "WebPage",
          "@id": `${absUrl(path)}#webpage`,
          url: absUrl(path),
          name: title,
          description,
          inLanguage: SITE.lang,
          isPartOf: { "@id": `${SITE.url}/#website` },
          about: { "@id": `${SITE.url}/#app` },
          breadcrumb: { "@id": `${absUrl(path)}#breadcrumb` },
        },
        applicationLd({ areaServed: { "@type": "City", name: city.name, containedInPlace: { "@type": "State", name: city.state } } }),
        {
          "@type": "BreadcrumbList",
          "@id": `${absUrl(path)}#breadcrumb`,
          itemListElement: [
            { "@type": "ListItem", position: 1, name: SITE.name, item: `${SITE.url}/` },
            { "@type": "ListItem", position: 2, name: `Gym partner in ${city.name}`, item: absUrl(path) },
          ],
        },
        faqLd(cityFaq(city)),
      ],
    },
  };
};

const privateMeta = (pathname, title) => ({ path: pathname, title, description: SITE.description, robots: NOINDEX, jsonLd: null });

const AUTH_TITLES = {
  "/login": "Log in | GymBuddy",
  "/register": "Create your GymBuddy account",
  "/forgot-password": "Reset your password | GymBuddy",
};

/** Everything the <head> needs for a URL. Used by the browser (route changes) and by the prerender step. */
export function getMeta(pathname) {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;

  if (path === "/") return homeMeta();

  const cityMatch = path.match(/^\/gym-buddy\/([a-z-]+)$/);
  if (cityMatch && getCity(cityMatch[1])) return cityMeta(getCity(cityMatch[1]));

  if (AUTH_TITLES[path]) return { ...privateMeta(path, AUTH_TITLES[path]), robots: "noindex, follow" };

  if (PRIVATE_PREFIXES.some((p) => path === p.replace(/\/$/, "") || path.startsWith(p))) return privateMeta(path, "GymBuddy");

  // unknown URL
  return privateMeta(path, "Page not found | GymBuddy");
}

export { absUrl, SEO_CITIES };
