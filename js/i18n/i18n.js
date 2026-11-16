/**
 * Translation engine.
 *
 * The active locale lives here (not in the store) because `t()` must be a
 * synchronous function that any component can call without a subscription.
 * The store delegates locale changes to `setLocale` and then announces them.
 */
import en from "./en.js";
import da from "./da.js";
import es from "./es.js";
import zh from "./zh.js";

export const LOCALES = ["en", "da", "es", "zh"];

export const LANGUAGE_NAMES = {
  en: "English",
  da: "Dansk",
  es: "Español",
  zh: "中文",
};

const DICTIONARIES = { en, da, es, zh };
const STORAGE_KEY = "ldpb_lang";

let current = "en";

function isBrowser() {
  return typeof document !== "undefined" && typeof window !== "undefined";
}

export function dictionary(locale) {
  return DICTIONARIES[locale] || DICTIONARIES.en;
}

/** Stored choice first, then the browser language, then English. */
export function detectLocale() {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (LOCALES.includes(stored)) return stored;
  } catch {
    /* storage may be blocked */
  }
  try {
    const language = (navigator.language || "en").toLowerCase();
    if (language.startsWith("zh")) return "zh";
    const short = language.slice(0, 2);
    if (LOCALES.includes(short)) return short;
  } catch {
    /* no navigator in Node */
  }
  return "en";
}

export function getLocale() {
  return current;
}

export function setLocale(locale) {
  if (!LOCALES.includes(locale)) return current;
  current = locale;

  if (isBrowser()) {
    document.documentElement.lang = locale === "zh" ? "zh-Hans" : locale;
    applyStaticTranslations(document);
    document.dispatchEvent(
      new CustomEvent("ldpb:locale", { detail: { locale } }),
    );
  }

  try {
    window.localStorage.setItem(STORAGE_KEY, locale);
  } catch {
    /* storage may be blocked */
  }

  return current;
}

function resolve(key) {
  const parts = String(key).split(".");
  let value = DICTIONARIES[current];
  for (const part of parts) {
    if (!value || typeof value !== "object" || !(part in value)) return undefined;
    value = value[part];
  }
  return value;
}

/**
 * Resolves a dotted key and fills {placeholders}.
 * A missing key renders as «key» so it is visible during review, never blank.
 */
export function t(key, params = {}) {
  const value = resolve(key);
  if (typeof value !== "string") return `«${key}»`;
  return Object.entries(params).reduce(
    (text, [name, replacement]) =>
      // A replacer function keeps `$&`, `$1` and `$$` literal in user data.
      text.replaceAll(`{${name}}`, () => String(replacement ?? "")),
    value,
  );
}

/** Applies data-i18n / data-i18n-aria-label / data-i18n-title in `root`. */
export function applyStaticTranslations(root) {
  if (!root || typeof root.querySelectorAll !== "function") return;

  root.querySelectorAll("[data-i18n]").forEach((element) => {
    element.textContent = t(element.getAttribute("data-i18n"));
  });

  root.querySelectorAll("[data-i18n-aria-label]").forEach((element) => {
    element.setAttribute(
      "aria-label",
      t(element.getAttribute("data-i18n-aria-label")),
    );
  });

  root.querySelectorAll("[data-i18n-title]").forEach((element) => {
    element.setAttribute("title", t(element.getAttribute("data-i18n-title")));
  });
}
