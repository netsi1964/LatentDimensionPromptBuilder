import test from "node:test";
import assert from "node:assert/strict";
import {
  CATEGORIES,
  cloneProfile,
  deriveCategory,
  isRawImageExample,
  normalizeProfile,
  toExportProfile,
} from "../js/data/normalize.js";

const VALUES = [
  "Sincere",
  "Light",
  "Playful",
  "Dry",
  "Wry",
  "Moderate Sarcasm",
  "Cutting",
  "Bitter",
  "Scornful",
  "Cruel",
  "Venomous",
];

function dimension(overrides = {}) {
  return {
    name: "Sarcasm Intensity",
    explanation: "The harshness or bite of the sarcastic tone",
    value: "Moderate Sarcasm",
    importance: 73,
    example_value: '"people could not figure out which side of the stamp to spit on"',
    values: [...VALUES],
    ...overrides,
  };
}

test("canonical shape keeps title, category and focus", () => {
  const result = normalizeProfile({
    title: "John Cleese",
    category: "Comedy",
    focus_instruction: "Focus on the style of the humor",
    latent_dimensions: [dimension()],
  });

  assert.equal(result.ok, true);
  assert.equal(result.profile.title, "John Cleese");
  assert.equal(result.profile.category, "Comedy");
  assert.equal(result.profile.focus_instruction, "Focus on the style of the humor");
  assert.equal(result.profile.latent_dimensions.length, 1);
  assert.equal(result.profile.latent_dimensions[0].value, "Moderate Sarcasm");
});

test("legacy examples/dimensions.json shape is unwrapped", () => {
  const result = normalizeProfile({
    id: "cleese",
    title: "Cleese example",
    description: "described",
    category: "Comedy",
    selectedDimension: "Sarcasm Intensity",
    dimensions: { latent_dimensions: [dimension()] },
  });

  assert.equal(result.ok, true);
  assert.equal(result.profile.title, "Cleese example");
  assert.equal(result.profile.latent_dimensions.length, 1);
});

test("bare array is accepted with defaults", () => {
  const result = normalizeProfile([dimension()]);
  assert.equal(result.ok, true);
  assert.equal(result.profile.title, "");
  assert.equal(result.profile.category, "General");
  assert.equal(result.profile.focus_instruction, "");
});

test("stitch-style focus field is accepted as focus_instruction", () => {
  const result = normalizeProfile({ focus: "Focus on light", latent_dimensions: [dimension()] });
  assert.equal(result.ok, true);
  assert.equal(result.profile.focus_instruction, "Focus on light");
});

test("a dimension without a name or spectrum is skipped and reported", () => {
  const result = normalizeProfile({
    latent_dimensions: [
      dimension(),
      { name: "", values: VALUES },
      { name: "No spectrum", values: [] },
      { name: "One value", values: ["Only"] },
    ],
  });

  assert.equal(result.ok, true);
  assert.equal(result.profile.latent_dimensions.length, 1);
  assert.equal(result.warnings.filter((w) => w.code === "incomplete-dimension").length, 3);
});

test("a profile with no usable dimension is rejected", () => {
  const result = normalizeProfile({ latent_dimensions: [{ name: "" }] });
  assert.equal(result.ok, false);
  assert.equal(result.error, "dimensions");
});

test("an unknown shape is rejected", () => {
  assert.equal(normalizeProfile(null).ok, false);
  assert.equal(normalizeProfile("nope").ok, false);
  assert.equal(normalizeProfile({ dimensions: {} }).ok, false);
  assert.equal(normalizeProfile({}).error, "shape");
});

test("a value outside the spectrum falls back to the middle entry", () => {
  const result = normalizeProfile({
    latent_dimensions: [dimension({ value: "Not in the list" })],
  });
  assert.equal(result.ok, true);
  assert.equal(result.profile.latent_dimensions[0].value, VALUES[5]);
  assert.ok(
    result.warnings.some((w) => w.code === "value-not-in-spectrum"),
  );
});

test("importance is clamped and defaulted", () => {
  const high = normalizeProfile({
    latent_dimensions: [dimension({ importance: 500 })],
  });
  const low = normalizeProfile({
    latent_dimensions: [dimension({ importance: -4 })],
  });
  const missing = normalizeProfile({
    latent_dimensions: [dimension({ importance: undefined })],
  });

  assert.equal(high.profile.latent_dimensions[0].importance, 100);
  assert.equal(low.profile.latent_dimensions[0].importance, 1);
  assert.equal(missing.profile.latent_dimensions[0].importance, 50);
  assert.ok(missing.warnings.some((w) => w.code === "importance-defaulted"));
});

test("duplicate dimension names are preserved as separate dimensions", () => {
  const result = normalizeProfile({
    latent_dimensions: [
      dimension({ importance: 10 }),
      dimension({ importance: 90 }),
    ],
  });

  assert.equal(result.profile.latent_dimensions.length, 2);
  assert.equal(result.profile.latent_dimensions[0].importance, 10);
  assert.equal(result.profile.latent_dimensions[1].importance, 90);
});

test("the input object is not mutated", () => {
  const raw = { latent_dimensions: [dimension()] };
  const before = JSON.stringify(raw);
  normalizeProfile(raw);
  assert.equal(JSON.stringify(raw), before);
});

test("categories match the filter vocabulary", () => {
  for (const name of Object.values({
    tone: "Sarcasm Intensity",
    subject: "Authority Satire",
    pacing: "Delivery Sharpness",
    intellectual: "Cleverness Quotient",
    visual: "Line Weight Consistency",
  })) {
    assert.ok(CATEGORIES.includes(deriveCategory(name)), name);
  }
});

test("derived categories agree with the design examples", () => {
  assert.equal(deriveCategory("Sarcasm Intensity"), "tone");
  assert.equal(deriveCategory("Irony Density"), "tone");
  assert.equal(deriveCategory("Authority Satire"), "subject");
  assert.equal(deriveCategory("Delivery Sharpness"), "pacing");
  assert.equal(deriveCategory("Cleverness Quotient"), "intellectual");
  assert.equal(deriveCategory("Line Weight Consistency"), "visual");
  assert.equal(deriveCategory("Colour Saturation"), "visual");
  assert.equal(deriveCategory("Something entirely new"), "tone");
});

test("compound names follow the dominant word", () => {
  assert.equal(deriveCategory("Character Stylization"), "visual");
  assert.equal(deriveCategory("Character Lighting Edge"), "visual");
  assert.equal(deriveCategory("Mood Contrast"), "tone");
  assert.equal(deriveCategory("Historical Irony"), "tone");
  assert.equal(deriveCategory("Human Posture Expressiveness"), "visual");
  assert.equal(deriveCategory("Moral Edginess"), "tone");
  assert.equal(deriveCategory("Cultural Specificity"), "subject");
});

test("a data-supplied category wins over the keyword table", () => {
  const result = normalizeProfile({
    latent_dimensions: [dimension({ category: "Visual" })],
  });
  assert.equal(result.profile.latent_dimensions[0].category, "visual");
});

test("export keeps the PRD schema and drops UI metadata", () => {
  const result = normalizeProfile({
    title: "Export me",
    category: "Art",
    focus_instruction: "Focus on light",
    latent_dimensions: [dimension()],
  });

  const exported = toExportProfile(result.profile);
  assert.deepEqual(Object.keys(exported).sort(), [
    "category",
    "focus_instruction",
    "latent_dimensions",
    "title",
  ]);
  assert.deepEqual(
    Object.keys(exported.latent_dimensions[0]).sort(),
    ["example_value", "explanation", "importance", "name", "value", "values"],
  );
  assert.equal("example_kind" in exported.latent_dimensions[0], false);
  assert.equal("spectrum_flat" in exported.latent_dimensions[0], false);
});

test("an SVG path example is marked as image data, not a quote", () => {
  const result = normalizeProfile({
    latent_dimensions: [
      dimension({ example_value: '"M 50 400 C 50 350, 150 350, 150 400"' }),
      dimension({ example_value: '"mad dog"' }),
      dimension({ example_value: "" }),
    ],
  });

  const [drawing, quote, none] = result.profile.latent_dimensions;
  assert.equal(drawing.example_kind, "image");
  assert.equal(quote.example_kind, "text");
  assert.equal(none.example_kind, "none");
});

test("raw drawing data is recognised from its path syntax", () => {
  assert.equal(isRawImageExample("M 50 400 C 50 350, 150 350, 150 400"), true);
  assert.equal(isRawImageExample('"M 50 400"'), true);
  assert.equal(isRawImageExample("m50,400"), true);
  assert.equal(isRawImageExample('"mad dog"'), false);
  assert.equal(isRawImageExample("Mountains at dawn"), false);
  assert.equal(isRawImageExample(""), false);
  assert.equal(isRawImageExample(undefined), false);
});

test("a spectrum whose endpoints repeat is marked in normalisation", () => {
  const values = [...VALUES];
  values[0] = "Flat 2D";
  values[5] = "Flat 2D";

  const result = normalizeProfile({ latent_dimensions: [dimension({ values })] });
  const dimensionResult = result.profile.latent_dimensions[0];

  assert.equal(dimensionResult.spectrum_flat, true);
  assert.ok(result.warnings.some((warning) => warning.code === "duplicate-spectrum"));
  assert.deepEqual(
    dimensionResult.values,
    values,
    "the model's own eleven values are never rewritten",
  );
});

test("a clean spectrum is not marked as flat", () => {
  const result = normalizeProfile({ latent_dimensions: [dimension()] });
  assert.equal(result.profile.latent_dimensions[0].spectrum_flat, false);
  assert.equal(
    result.warnings.some((warning) => warning.code === "duplicate-spectrum"),
    false,
  );
});

test("cloneProfile deep-copies values", () => {
  const result = normalizeProfile({ latent_dimensions: [dimension()] });
  const copy = cloneProfile(result.profile);
  copy.latent_dimensions[0].values[0] = "Changed";
  assert.equal(result.profile.latent_dimensions[0].values[0], "Sincere");
});
