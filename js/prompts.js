/**
 * Prompt builders. Pure functions: same profile in, same string out.
 * Every view copies exactly what it displays, so there is one source of truth
 * for each format.
 */

const SHARE_URL = "https://netsi1964.github.io/LatentDimensionPromptBuilder/";

const META_PROMPT = `From the given input, generate a JSON object with the key "latent_dimensions" containing exactly 20 latent space parameters.

Each parameter must include:

- "name": A descriptive name for the latent feature.
- "explanation": A short explanation of what this latent feature controls or represents.
- "value": A meaningful category value (string) selected as the middle (6th) element of the "values" array.
- "importance": An integer between 1 and 100 representing how important this parameter is for the output.
- "example_value": One example of how this latent feature is expressed depending on the input type:
  * For images: an SVG path fragment (e.g. "M 50 400 C 50 350, 150 350, 150 400") or another visual reference.
  * For text: a quoted phrase or short excerpt (e.g. "mad dog").
- "values": an array of exactly 11 relevant category values (strings), ordered from least to most expressed.
  The "value" must be the 6th item in this array (index 5), representing the neutral/mid expression.

Return the result as a JSON object under the key "latent_dimensions".`;

const EMPTY_PROFILE = { latent_dimensions: [] };

/** Indexes of the three grid stops: minimum, middle, maximum. */
export function spectrumStops(values) {
  if (!Array.isArray(values) || values.length === 0) return [];
  const last = values.length - 1;
  const middle = Math.floor(last / 2);
  return [0, middle, last];
}

export function buildMetaPrompt(profile = EMPTY_PROFILE) {
  const focus = (profile.focus_instruction || "").trim();
  const base = focus ? `${focus}: ${META_PROMPT}` : META_PROMPT;
  const context = (profile.contextText || "").trim();
  if (!context) return base;
  return `${base}

Target context:
"""
${context}
"""`;
}

export function buildTextPrompt(profile = EMPTY_PROFILE) {
  return (profile.latent_dimensions || [])
    .map((dimension) => `${dimension.name}: ${dimension.value}`)
    .join(", ");
}

export function buildJsonPayload(profile = EMPTY_PROFILE) {
  const payload = {};
  if (profile.title) payload.title = profile.title;
  payload.category = profile.category || "General";
  if (profile.focus_instruction) payload.focus_instruction = profile.focus_instruction;
  payload.latent_dimensions = (profile.latent_dimensions || []).map((dimension) => ({
    name: dimension.name,
    explanation: dimension.explanation,
    value: dimension.value,
    importance: dimension.importance,
    example_value: dimension.example_value,
    values: [...dimension.values],
  }));
  return JSON.stringify(payload, null, 2);
}

export function buildGridPrompt(profile = EMPTY_PROFILE, { xIndex = 0, yIndex = 1 } = {}) {
  const dimensions = profile.latent_dimensions || [];
  const safeX = dimensions[xIndex] ? xIndex : 0;
  const safeY = dimensions[yIndex] ? yIndex : safeX;
  const dimX = dimensions[safeX];
  const dimY = dimensions[safeY];
  if (!dimX) return "";

  const stopsX = spectrumStops(dimX.values);
  const stopsY = spectrumStops(dimY.values);
  const cells = [];
  for (let row = 0; row < 3; row += 1) {
    for (let column = 0; column < 3; column += 1) {
      cells.push({
        position: `r${row + 1}c${column + 1}`,
        x: { dimension: dimX.name, value: dimX.values[stopsX[column]] },
        y: { dimension: dimY.name, value: dimY.values[stopsY[row]] },
      });
    }
  }

  const rows = [0, 1, 2]
    .map((row) => {
      const entries = cells
        .slice(row * 3, row * 3 + 3)
        .map((cell) => `${cell.x.value} / ${cell.y.value}`)
        .join("  |  ");
      return `- Row ${row + 1}: ${entries}`;
    })
    .join("\n");

  return `Generate a 3x3 grid of variations for "${dimX.name}" (X axis) and "${dimY.name}" (Y axis).

Base configuration (keep every other dimension unchanged):
${buildTextPrompt(profile)}

X axis — ${dimX.name}: ${dimX.values[stopsX[0]]} → ${dimX.values[stopsX[1]]} → ${dimX.values[stopsX[2]]}
Y axis — ${dimY.name}: ${dimY.values[stopsY[0]]} → ${dimY.values[stopsY[1]]} → ${dimY.values[stopsY[2]]}

Grid, left to right = X axis, top to bottom = Y axis:
${rows}

Every cell keeps all other dimensions at their base value and changes only "${dimX.name}" and "${dimY.name}".

JSON for the grid:
${JSON.stringify(
  {
    base_config: dimensions.map((dimension) => ({
      name: dimension.name,
      value: dimension.value,
    })),
    grid: cells,
  },
  null,
  2,
)}`;
}

export function buildVariationsPrompt(
  profile = EMPTY_PROFILE,
  { selectedIndex = 0, targetText = "" } = {},
) {
  const dimensions = profile.latent_dimensions || [];
  const dimension = dimensions[selectedIndex] || dimensions[0];
  if (!dimension) return "";

  const values = dimension.values;
  const tableRows = values
    .map(
      (value) =>
        `| ${value} | [Rewrite the passage so ${dimension.name} = "${value}"] |`,
    )
    .join("\n");

  const target = (targetText || "").trim() || "[Insert the original phrase/text from context here]";

  return `Generate a markdown table titled:

**${dimension.name} variations**

Vary only the **"${dimension.name}"** latent dimension across the context. Use the following category values for **${dimension.name}**:

${values.map((value) => `"${value}"`).join(", ")}

All other latent parameters must remain constant.

The markdown table must contain **two columns**:

* **${dimension.name}** – listing the current category for each row
* **Value** – a variation of the phrase from the context, rewritten to match the tone and aesthetic of the respective **${dimension.name}** value.

| ${dimension.name} | Value |
|---|---|
${tableRows}

After the table, insert this markdown section:

**Based on this context:**

> ${target}

Do **not** include any JSON, images, or extra content. The style of the rewritten values must feel natural and match the ${dimension.name.toLowerCase()} dimension.

Keep every dimension below unchanged:

\`\`\`json
${JSON.stringify({ latent_dimensions: dimensions }, null, 2)}
\`\`\``;
}

export function buildShareMessage(
  profile = EMPTY_PROFILE,
  { url = SHARE_URL } = {},
) {
  return `🔗 Latent Dimension Prompt Builder - Style Share

I'm sharing a style configuration with you! Here's how to use it:

1. Visit: ${url}
2. Open step 1 "Get" and paste the JSON data below into "Paste the LLM answer"
3. Click "Load JSON" to apply the style
4. Continue in step 2 "Adjust" to make it yours

JSON Data:
${buildJsonPayload(profile)}

Shared with Latent Dimension Prompt Builder`;
}

export { SHARE_URL };

/** The page's own address when served over http(s), otherwise the public URL. */
export function currentShareUrl() {
  try {
    if (
      typeof location !== "undefined" &&
      location.protocol.startsWith("http")
    ) {
      return `${location.origin}${location.pathname}`;
    }
  } catch {
    /* no location (tests, non-browser) */
  }
  return SHARE_URL;
}
