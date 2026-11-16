import test from "node:test";
import assert from "node:assert/strict";
import en from "../js/i18n/en.js";
import da from "../js/i18n/da.js";
import es from "../js/i18n/es.js";
import zh from "../js/i18n/zh.js";
import {
  LOCALES,
  LANGUAGE_NAMES,
  getLocale,
  setLocale,
  t,
} from "../js/i18n/i18n.js";

const DICTIONARIES = { en, da, es, zh };

function flatten(value, prefix = "") {
  return Object.entries(value).flatMap(([key, entry]) =>
    entry && typeof entry === "object"
      ? flatten(entry, `${prefix}${key}.`)
      : [[`${prefix}${key}`, entry]],
  );
}

const englishKeys = flatten(en).map(([key]) => key).sort();

test("every locale has exactly the English key set", () => {
  for (const locale of LOCALES) {
    const keys = flatten(DICTIONARIES[locale]).map(([key]) => key).sort();
    assert.deepEqual(keys, englishKeys, `${locale} key set differs`);
  }
});

test("no translation is empty or non-string", () => {
  for (const locale of LOCALES) {
    for (const [key, value] of flatten(DICTIONARIES[locale])) {
      assert.equal(typeof value, "string", `${locale}.${key} is not a string`);
      assert.ok(value.trim().length > 0, `${locale}.${key} is empty`);
    }
  }
});

test("placeholders survive translation", () => {
  const placeholders = (text) => (text.match(/\{[a-z]+\}/g) || []).sort();

  for (const [key, source] of flatten(en)) {
    const expected = placeholders(source);
    for (const locale of LOCALES) {
      const translated = flatten(DICTIONARIES[locale]).find(([k]) => k === key)[1];
      assert.deepEqual(
        placeholders(translated),
        expected,
        `${locale}.${key} placeholders differ`,
      );
    }
  }
});

test("t resolves nested keys and interpolates", () => {
  setLocale("en");
  assert.equal(t("tabs.adjust"), "Adjust dimensions");
  assert.equal(t("profile.dimensions", { count: 7 }), "7 style dimensions");
  assert.equal(t("adjust.importanceLabel", { name: "Sarcasm" }), "Weight for Sarcasm");
});

test("interpolation keeps $ patterns literal", () => {
  setLocale("en");
  assert.equal(
    t("adjust.importanceLabel", { name: "Cost $& $1 $$" }),
    "Weight for Cost $& $1 $$",
  );
});

test("a missing key is visible instead of blank", () => {
  setLocale("en");
  assert.equal(t("does.not.exist"), "«does.not.exist»");
});

test("a locale switch changes t and reports the applied locale", () => {
  const original = getLocale();
  assert.equal(setLocale("da"), "da");
  assert.equal(t("tabs.adjust"), "Juster dimensioner");
  setLocale("zh");
  assert.equal(t("tabs.adjust"), "调整维度");
  setLocale("es");
  assert.equal(t("tabs.adjust"), "Ajustar dimensiones");
  assert.equal(setLocale("kl"), "es", "unknown locales are ignored");
  setLocale(original);
});

test("every locale has a native language name", () => {
  for (const locale of LOCALES) {
    assert.ok(LANGUAGE_NAMES[locale]);
  }
});
