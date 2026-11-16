import test from "node:test";
import assert from "node:assert/strict";
import {
  SHARE_URL,
  buildGridPrompt,
  buildJsonPayload,
  buildMetaPrompt,
  buildShareMessage,
  buildTextPrompt,
  buildVariationsPrompt,
  currentShareUrl,
  spectrumStops,
} from "../js/prompts.js";

const SARCASM = [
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

const AUTHORITY = [
  "Respectful",
  "Earnest",
  "Gentle",
  "Playful",
  "Ironic",
  "Sarcastic",
  "Cutting",
  "Disrespectful",
  "Ridiculing",
  "Scathing",
  "Defamatory",
];

const profile = {
  title: "John Cleese Style Humor",
  category: "Comedy",
  focus_instruction: "Focus on the style of the humor",
  contextText: "Two men argue about a dead parrot.",
  latent_dimensions: [
    {
      name: "Sarcasm Intensity",
      explanation: "The harshness or bite of the sarcastic tone",
      value: "Moderate Sarcasm",
      importance: 73,
      example_value: '"which side of the stamp to spit on"',
      values: [...SARCASM],
    },
    {
      name: "Authority Satire",
      explanation: "Degree of mockery aimed at authority",
      value: "Sarcastic",
      importance: 88,
      example_value: '"commemorative stamps"',
      values: [...AUTHORITY],
    },
  ],
};

test("spectrumStops returns minimum, middle and maximum", () => {
  assert.deepEqual(spectrumStops(SARCASM), [0, 5, 10]);
  assert.deepEqual(spectrumStops(["a", "b"]), [0, 0, 1]);
  assert.deepEqual(spectrumStops([]), []);
});

test("the meta prompt starts with the focus instruction followed by a colon", () => {
  const prompt = buildMetaPrompt(profile);
  assert.ok(
    prompt.startsWith(
      "Focus on the style of the humor: From the given input, generate a JSON object",
    ),
    prompt.slice(0, 120),
  );
  assert.ok(prompt.includes("exactly 20"));
  assert.ok(prompt.includes("exactly 11"));
  assert.ok(prompt.includes('"example_value"'));
});

test("without focus the meta prompt starts with the base instruction", () => {
  const prompt = buildMetaPrompt({ ...profile, focus_instruction: "" });
  assert.ok(prompt.startsWith("From the given input"));
});

test("the meta prompt appends the context in a quoted block", () => {
  const prompt = buildMetaPrompt(profile);
  assert.ok(prompt.includes('Target context:\n"""\nTwo men argue about a dead parrot.\n"""'));
});

test("the meta prompt omits an empty context block", () => {
  const prompt = buildMetaPrompt({ ...profile, contextText: "   " });
  assert.equal(prompt.includes("Target context:"), false);
});

test("the text prompt is a flat comma-separated list", () => {
  assert.equal(
    buildTextPrompt(profile),
    "Sarcasm Intensity: Moderate Sarcasm, Authority Satire: Sarcastic",
  );
});

test("the JSON payload follows the PRD schema", () => {
  const parsed = JSON.parse(buildJsonPayload(profile));
  assert.equal(parsed.title, "John Cleese Style Humor");
  assert.equal(parsed.category, "Comedy");
  assert.equal(parsed.focus_instruction, "Focus on the style of the humor");
  assert.equal(parsed.latent_dimensions.length, 2);

  const first = parsed.latent_dimensions[0];
  assert.deepEqual(Object.keys(first).sort(), [
    "example_value",
    "explanation",
    "importance",
    "name",
    "value",
    "values",
  ]);
  assert.equal(first.values.length, 11);
  assert.equal(first.value, first.values[5]);
});

test("the JSON payload omits an empty title and focus", () => {
  const parsed = JSON.parse(
    buildJsonPayload({ category: "General", latent_dimensions: [] }),
  );
  assert.equal("title" in parsed, false);
  assert.equal("focus_instruction" in parsed, false);
});

test("the grid prompt describes nine cells across two axes", () => {
  const prompt = buildGridPrompt(profile, { xIndex: 0, yIndex: 1 });
  assert.ok(prompt.includes('"Sarcasm Intensity" (X axis)'));
  assert.ok(prompt.includes('"Authority Satire" (Y axis)'));
  assert.equal((prompt.match(/^- Row /gm) || []).length, 3);

  const json = JSON.parse(prompt.slice(prompt.indexOf("{", prompt.lastIndexOf("JSON for the grid:"))));
  assert.equal(json.grid.length, 9);
  assert.deepEqual(
    json.grid.map((cell) => cell.position),
    ["r1c1", "r1c2", "r1c3", "r2c1", "r2c2", "r2c3", "r3c1", "r3c2", "r3c3"],
  );
  assert.equal(json.grid[0].x.value, "Sincere");
  assert.equal(json.grid[1].x.value, "Moderate Sarcasm");
  assert.equal(json.grid[2].x.value, "Venomous");
  assert.equal(json.grid[0].y.value, "Respectful");
  assert.equal(json.grid[8].y.value, "Defamatory");
  assert.equal(json.base_config.length, 2);
});

test("the grid prompt tolerates a single dimension", () => {
  const single = { ...profile, latent_dimensions: [profile.latent_dimensions[0]] };
  const prompt = buildGridPrompt(single, { xIndex: 0, yIndex: 5 });
  assert.ok(prompt.includes("Sarcasm Intensity"));
  assert.equal((prompt.match(/^- Row /gm) || []).length, 3);
});

test("the variations prompt lists all eleven values once", () => {
  const prompt = buildVariationsPrompt(profile, {
    selectedIndex: 0,
    targetText: "The pigeon article",
  });

  assert.ok(prompt.includes("**Sarcasm Intensity variations**"));
  assert.ok(prompt.includes("> The pigeon article"));
  assert.equal(
    (prompt.match(/\[Rewrite the passage so Sarcasm Intensity/g) || []).length,
    11,
  );
  for (const value of SARCASM) {
    assert.ok(prompt.includes(`| ${value} |`), value);
  }
  assert.ok(prompt.includes('"latent_dimensions"'));
  assert.equal(prompt.includes("Authority Satire"), true);
});

test("the variations prompt falls back to a placeholder target", () => {
  const prompt = buildVariationsPrompt(profile, { selectedIndex: 0, targetText: "" });
  assert.ok(prompt.includes("[Insert the original phrase/text from context here]"));
});

test("the share message points at the JSON field in step 1", () => {
  const message = buildShareMessage(profile, {
    url: "https://example.test/app/",
  });

  assert.ok(message.startsWith("🔗 Latent Dimension Prompt Builder - Style Share"));
  assert.ok(message.includes("1. Visit: https://example.test/app/"));
  assert.ok(message.includes('2. Open step 1 "Get"'));
  assert.ok(message.includes('"Paste the LLM answer"'));
  assert.ok(message.includes('3. Click "Load JSON"'));
  assert.ok(message.includes('4. Continue in step 2 "Adjust"'));
  assert.ok(message.includes("JSON Data:\n{"));
  assert.ok(message.trimEnd().endsWith("Shared with Latent Dimension Prompt Builder"));

  const json = JSON.parse(
    message.slice(message.indexOf("{"), message.lastIndexOf("}") + 1),
  );
  assert.equal(json.latent_dimensions.length, 2);
});

test("the share message defaults to the public demo URL", () => {
  assert.ok(buildShareMessage(profile).includes(SHARE_URL));
});

test("currentShareUrl falls back to the public URL outside a browser", () => {
  assert.equal(currentShareUrl(), SHARE_URL);
});

test("builders are deterministic", () => {
  assert.equal(buildJsonPayload(profile), buildJsonPayload(profile));
  assert.equal(
    buildMetaPrompt(profile),
    buildMetaPrompt({ ...profile }),
  );
});
