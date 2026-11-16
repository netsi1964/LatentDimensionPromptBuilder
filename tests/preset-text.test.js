import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  PRESET_TEXT,
  presetCategoryText,
  presetText,
} from "../js/data/preset-text.js";

const examples = JSON.parse(
  readFileSync(new URL("../examples/dimensions.json", import.meta.url), "utf8"),
);
const ids = examples.map((preset) => preset.id);

test("every shipped preset has a title and description in every locale", () => {
  for (const locale of ["da", "es", "zh"]) {
    for (const id of ids) {
      const entry = PRESET_TEXT[locale]?.[id];
      assert.ok(entry, `${locale} is missing preset ${id}`);
      assert.ok(entry.title.trim().length > 0, `${locale}/${id} title is empty`);
      assert.ok(
        entry.description.trim().length > 0,
        `${locale}/${id} description is empty`,
      );
    }
  }
});

test("the locales share the same preset id set", () => {
  const expected = Object.keys(PRESET_TEXT.da).sort();
  for (const locale of ["es", "zh"]) {
    assert.deepEqual(Object.keys(PRESET_TEXT[locale]).sort(), expected, locale);
  }
});

test("presetText returns the translation for the active locale", () => {
  const preset = {
    id: "john-cleese-humor",
    title: "John Cleese Style Humor",
    description: "English description",
  };
  assert.equal(
    presetText(preset, "title", "da"),
    "John Cleese-stil humor",
  );
  assert.match(presetText(preset, "description", "es"), /John Cleese/);
});

test("presetText falls back to the English source", () => {
  const preset = {
    id: "hand-added-preset",
    title: "Hand added",
    description: "Not translated yet",
  };
  assert.equal(presetText(preset, "title", "da"), "Hand added");
  assert.equal(presetText(preset, "description", "xx"), "Not translated yet");
  assert.equal(presetText(preset, "unknown", "da"), "");
  assert.equal(presetText(null, "title", "da"), "");
});

test("known categories are translated and unknown ones are kept", () => {
  assert.equal(presetCategoryText("Custom", "da"), "Tilpasset");
  assert.equal(presetCategoryText("Photography", "es"), "Fotografía");
  assert.equal(presetCategoryText("Visual", "zh"), "视觉");
  assert.equal(presetCategoryText("My Own Category", "da"), "My Own Category");
  assert.equal(presetCategoryText("", "da"), "");
});
