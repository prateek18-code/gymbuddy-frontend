// Single source of truth for everything search engines and AI assistants read about GymBuddy.
// Landing page, JSON-LD, sitemap, robots.txt and llms.txt are all generated from this file,
// so the visible text and the structured data can never drift apart.
//
// Before deploying set VITE_SITE_URL (for example https://gymbuddy.app) in the environment of the build.

export const SITE = {
  name: "GymBuddy",
  url: (import.meta.env.VITE_SITE_URL || "http://localhost:5173").replace(/\/+$/, ""),
  lang: "en-IN",
  locale: "en_IN",
  country: "IN",
  tagline: "Find a gym partner near you",
  description:
    "GymBuddy matches you with gym partners nearby by fitness goal, experience level, workout style and distance. Swipe, chat and train together. Free to join.",
  shortDefinition:
    "GymBuddy is an app that helps you find a gym partner near you. You describe your fitness goal, experience level, workout style and location, and GymBuddy shows people nearby who fit what you are looking for.",
  themeColor: "#09090a",
  ogImage: "/og-image.png",
  logo: "/icon-512.png",
  twitterHandle: "", // for example "@gymbuddyapp"
  sameAs: [], // add your Instagram / X / LinkedIn profile URLs here once they exist
};

// Pages that get their own prerendered URL. Only add a city when GymBuddy really has (or wants) members there:
// near-identical pages for many cities with no local substance can be treated as thin content by Google.
export const SEO_CITIES = [
  {
    slug: "bhopal", name: "Bhopal", state: "Madhya Pradesh", region: "IN-MP",
    lat: 23.2599, lng: 77.4126, neighbours: ["indore"],
    blurb: "Bhopal has a growing gym and fitness scene, from neighbourhood gyms to bigger fitness centres. GymBuddy helps you find someone in the city who trains like you do.",
  },
  {
    slug: "indore", name: "Indore", state: "Madhya Pradesh", region: "IN-MP",
    lat: 22.7196, lng: 75.8577, neighbours: ["bhopal"],
    blurb: "Indore is one of Madhya Pradesh's busiest cities, with plenty of gyms and people trying to stay consistent. GymBuddy helps you find a training partner nearby.",
  },
];

export const getCity = (slug) => SEO_CITIES.find((c) => c.slug === slug);

export const FEATURES = [
  "Matches by fitness goal, experience level and workout style",
  "Only shows people within the distance you choose (1 to 50 km)",
  "Swipe deck and a feed of people near you",
  "Chat opens after a buddy request is accepted",
  "Instants: view-once photos with filters, sent to connections or people in your city",
  "Photo posts with likes, visible to everyone or to connections only",
  "Block and report tools, and a switch to hide your profile",
];

// Visible on the page AND emitted as FAQPage JSON-LD. Keep answers factual, short and self-contained:
// AI assistants quote these, so every answer should make sense on its own.
export const FAQ = [
  {
    q: "What is GymBuddy?",
    a: SITE.shortDefinition,
  },
  {
    q: "How does GymBuddy find gym partners?",
    a: "GymBuddy only suggests people whose preferences fit yours and whom you fit too. It checks the distance you set, then ranks matches by how well your goals, experience level and workout style line up, and shows the closest, most compatible people first.",
  },
  {
    q: "Is GymBuddy free?",
    a: "GymBuddy is free to join and use right now. Some features may move to a paid plan in the future.",
  },
  {
    q: "Does GymBuddy share my exact location?",
    a: "No. Other members only see roughly how many kilometres away you are and your city, never your coordinates. Your gym name stays hidden unless you choose to show it, and you can hide your profile from people you have not connected with at any time.",
  },
  {
    q: "What are Instants?",
    a: "Instants are photos that each person can open only once. You take the photo in the app, add a filter, and send it to your connections or to everyone in your city. Unopened instants disappear after 24 hours, and you can unsend one at any time.",
  },
  {
    q: "How do I stay safe when meeting a gym partner?",
    a: "Chat only opens after both of you agree to connect. You can block or report any profile, hide your own profile from people you have not connected with, and keep your gym name private. We recommend meeting at a gym or another public place for the first session.",
  },
  {
    q: "Which workouts does GymBuddy support?",
    a: "Weight training, cardio, CrossFit, calisthenics, yoga and functional training. Your goal can be weight loss, weight gain, muscle gain, strength, general fitness or endurance.",
  },
  {
    q: "Which cities does GymBuddy work in?",
    a: "GymBuddy matches by distance, so it works in any city where other members are nearby. The more people train in your area, the more matches you will see.",
  },
];

export const cityFaq = (city) => [
  {
    q: `How do I find a gym partner in ${city.name}?`,
    a: `Create a free GymBuddy profile, choose your goal, experience level and workout style, and set ${city.name} as your city. GymBuddy then shows people nearby who match, and you can send a buddy request. Once they accept, you can chat and plan a session.`,
  },
  {
    q: `Is GymBuddy free to use in ${city.name}?`,
    a: "Yes. GymBuddy is free to join and use right now.",
  },
  {
    q: `Will I see people from outside ${city.name}?`,
    a: `Suggestions only include members within the distance you set, from 1 to 50 km. The "People in ${city.name}" list shows members in your city, nearest first, and only members who keep their profile visible appear.`,
  },
  {
    q: "Can I keep my gym private?",
    a: "Yes. Your gym name is hidden unless you turn it on, and other members only see an approximate distance, never your exact location.",
  },
];

// Routes the crawler may index. Everything else (the signed-in app) is private.
export const PUBLIC_PATHS = ["/", ...SEO_CITIES.map((c) => `/gym-buddy/${c.slug}`)];

export const PRIVATE_PREFIXES = [
  "/discover", "/requests", "/buddies", "/chat", "/notifications", "/profile",
  "/preferences", "/settings", "/onboarding", "/u/", "/auth/", "/pricing",
];

export const AI_CRAWLERS = [
  // retrieval / answer engines
  "OAI-SearchBot", "ChatGPT-User", "PerplexityBot", "Perplexity-User", "Claude-SearchBot", "Claude-User",
  // model training crawlers. Remove a name from this list if you do not want your pages used for training.
  "GPTBot", "ClaudeBot", "Google-Extended", "Applebot-Extended", "meta-externalagent",
];
