import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fallbackPreset, loadPresets } from "../js/data/presets.js";
import { normalizeProfile } from "../js/data/normalize.js";

const examples = JSON.parse(
  readFileSync(new URL("../examples/dimensions.json", import.meta.url), "utf8"),
);

async function withFetch(implementation, run) {
  const original = globalThis.fetch;
  globalThis.fetch = implementation;
  try {
    return await run();
  } finally {
    globalThis.fetch = original;
  }
}

test("every shipped example normalises without dropping a dimension", () => {
  assert.ok(Array.isArray(examples) && examples.length >= 14);

  for (const entry of examples) {
    const result = normalizeProfile(entry);
    assert.equal(result.ok, true, entry.id);
    assert.equal(
      result.profile.latent_dimensions.length,
      entry.dimensions.latent_dimensions.length,
      `${entry.id} lost dimensions`,
    );

    for (const dimension of result.profile.latent_dimensions) {
      assert.ok(dimension.name.length > 0);
      assert.ok(dimension.values.length >= 2, dimension.name);
      assert.ok(dimension.values.includes(dimension.value), dimension.name);
      assert.ok(dimension.importance >= 1 && dimension.importance <= 100);
    }
  }
});

test("loadPresets maps the example file and preselects a dimension", async () => {
  const result = await withFetch(
    async () => ({
      ok: true,
      json: async () => [
        {
          id: "one",
          title: "One",
          description: "desc",
          selectedDimension: "Second",
          dimensions: {
            latent_dimensions: [
              {
                name: "First",
                explanation: "",
                value: "b",
                importance: 10,
                values: ["a", "b", "c"],
              },
              {
                name: "Second",
                explanation: "",
                value: "b",
                importance: 20,
                values: ["a", "b", "c"],
              },
            ],
          },
        },
      ],
    }),
    () => loadPresets("fake.json"),
  );

  assert.equal(result.fallback, false);
  assert.equal(result.presets.length, 1);
  assert.equal(result.presets[0].id, "one");
  assert.equal(result.presets[0].selectedIndex, 1);
});

test("loadPresets falls back when the request fails", async () => {
  const result = await withFetch(
    async () => ({ ok: false, status: 404, json: async () => ({}) }),
    () => loadPresets("missing.json"),
  );

  assert.equal(result.fallback, true);
  assert.equal(result.presets.length, 1);
  assert.equal(result.presets[0].id, "demo-fallback");
  assert.ok(result.error.includes("404"));
});

test("loadPresets falls back when the payload is not an array", async () => {
  const result = await withFetch(
    async () => ({ ok: true, json: async () => ({ nope: true }) }),
    () => loadPresets("wrong.json"),
  );
  assert.equal(result.fallback, true);
});

test("fallbackPreset is usable on its own", () => {
  const preset = fallbackPreset();
  assert.equal(preset.profile.latent_dimensions.length, 3);
  assert.equal(preset.selectedIndex, 0);
  assert.ok(preset.focus_instruction.length > 0);
});
