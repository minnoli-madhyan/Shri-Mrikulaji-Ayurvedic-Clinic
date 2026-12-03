// src/data/services.js — one source of truth for how treatments are grouped and linked.
// The treatment content itself (title, description, items) lives in Supabase (table `services`);
// this file only adds the explorer groups, icons and the link from the short names used on the
// home page (translation key services.items) to each treatment's page.
import { Thermometer, Soup, Droplets, Bone, HeartPulse, Droplet, Flower2, UserRound, Baby, Leaf } from "lucide-react";

// Order matches the translation array services.items (en + hi)
export const ITEM_SLUGS = [
  "fever-infection-specialists",
  "liver-digestive-health-udar-rog",
  "kidney-urinary-care-vrikka-rog",
  "pain-management-paralysis-vat-rog",
  "heart-blood-wellness",
  "skin-dermatology-charm-rog",
  "womens-health-stri-rog",
  "mens-wellness-vitality",
  "child-care-bal-rog",
  "lifestyle-cosmetic-solutions",
];

export const SLUG_ICON = {
  "fever-infection-specialists": Thermometer,
  "liver-digestive-health-udar-rog": Soup,
  "kidney-urinary-care-vrikka-rog": Droplets,
  "pain-management-paralysis-vat-rog": Bone,
  "heart-blood-wellness": HeartPulse,
  "skin-dermatology-charm-rog": Droplet,
  "womens-health-stri-rog": Flower2,
  "mens-wellness-vitality": UserRound,
  "child-care-bal-rog": Baby,
  "lifestyle-cosmetic-solutions": Leaf,
};

// Explorer tabs. Labels: translation keys under servicesPage.groups.<key>
export const SERVICE_GROUPS = [
  { key: "all", slugs: null },
  { key: "inside", slugs: ["liver-digestive-health-udar-rog", "kidney-urinary-care-vrikka-rog", "heart-blood-wellness"] },
  { key: "painSkin", slugs: ["pain-management-paralysis-vat-rog", "skin-dermatology-charm-rog"] },
  { key: "family", slugs: ["womens-health-stri-rog", "mens-wellness-vitality", "child-care-bal-rog"] },
  { key: "feverLifestyle", slugs: ["fever-infection-specialists", "lifestyle-cosmetic-solutions"] },
];

export const groupOf = (slug) => SERVICE_GROUPS.find((g) => g.slugs?.includes(slug))?.key ?? "all";

/** "Hormonal Imbalance: Management of PCOD…" → { label: "Hormonal Imbalance", text: "Management of PCOD…" } */
export const splitItem = (item) => {
  const s = String(item || "");
  const i = s.indexOf(":");
  return i > 0 && i < 60 ? { label: s.slice(0, i).trim(), text: s.slice(i + 1).trim() } : { label: "", text: s.trim() };
};

/** Pick the visitor's language from a services row (falls back to English) */
export const localized = (svc, lang) => {
  const hi = lang === "hi";
  return {
    title: (hi && svc.title_hi) || svc.title_en || "",
    description: (hi && svc.description_hi) || svc.description_en || "",
    short: svc.short_description || "",
    items: hi && Array.isArray(svc.items_hi) && svc.items_hi.length ? svc.items_hi : svc.items_en || [],
  };
};
