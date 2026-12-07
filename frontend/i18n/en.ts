import type { Dictionary } from "./id";

// English dictionary. Must keep exactly the same keys as id.ts (enforced by the type).
const en: Dictionary = {
  meta: {
    title: "Piposmart — Laundry POS & Management App",
    description:
      "Point-of-sale and business management app for laundries: orders, customers, deposits, expenses, sales and profit reports.",
  },
  nav: {
    home: "Home",
    features: "Features",
    pricing: "Pricing",
    solutions: "Business Solutions",
    articles: "Articles",
    partnership: "Partnership",
    support: "Support",
    tryFree: "Try Free",
  },
  home: {
    heroTitle: "Run your laundry business with ease",
    heroSubtitle:
      "Track orders, customers, deposits and expenses in one app. Check your sales and profit reports anytime.",
    heroCta: "Start a 14-day free trial",
    businessTypesTitle: "Built for every kind of laundry",
    businessTypes: ["Per-item Laundry", "Per-kilo Laundry", "Express Laundry", "Coin Laundry"],
    latestArticles: "Latest Articles",
    noArticles: "No articles yet.",
    readMore: "Read more",
  },
  articles: {
    title: "Articles",
    empty: "No published articles yet.",
    back: "Back to articles",
  },
  footer: {
    company: "PT Piposmart Digital Indonesia",
    address: "Batam, Indonesia",
    rights: "All rights reserved.",
  },
  language: {
    label: "Language",
  },
};

export default en;
