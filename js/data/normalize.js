/**
 * Profile normalisation.
 *
 * Three input shapes are accepted because the repository contains all of them:
 *   1. { latent_dimensions: [...] }              canonical, PRD schema, README shares
 *   2. { dimensions: { latent_dimensions: [...] } }  examples/dimensions.json
 *   3. [ ... ]                                   a bare array of dimensions
 *
 * The output always follows the PRD schema. Nothing is invented: a dimension
 * without a name and at least two spectrum values is skipped and reported.
 */

export const CATEGORIES = ["tone", "intellectual", "subject", "pacing", "visual"];

/**
 * Keyword table for the category filter. Data-supplied categories always win;
 * this table only fills the gap left by profiles authored before the filter
 * existed. Priority is the array order: subject, visual, pacing, intellectual,
 * tone. The table is deliberately small and readable rather than clever.
 */
const CATEGORY_RULES = [
  {
    // Unambiguous mood words run first: "Mood Contrast" is a tone, even though
    // "contrast" is a visual word, and "Historical Irony" is a tone, not a theme.
    category: "tone",
    pattern:
      /\b(mood|tone|emotion\w*|humou?r|sarcas\w*|iron\w*|absurd\w*|nostalg\w*|formal\w*|sincer\w*|cynic\w*|optimis\w*|pessimis\w*|edginess|dread|sentiment\w*)\b/,
  },
  {
    category: "subject",
    pattern:
      /\b(authority|satire|social|political|cultural|professional|stereotype|moral|historical|theme|portrait|setting|subject)\b/,
  },
  {
    category: "visual",
    pattern:
      /\b(colou?rs?|saturat\w*|light\w*|brush\w*|texture\w*|lines?|linework|weight|shadows?|shapes?|forms?|composition|depth|perspective|atmosphere\w*|contrast|hues?|palette|proportion\w*|detail\w*|realis\w*|abstract\w*|space|render\w*|glow|grain|typograph\w*|vector|outline\w*|gradients?|paint\w*|exposure|silhouette\w*|facial|harmony|framing|hierarchy|visual|styliz\w*|style|posture|expressiveness)\b/,
  },
  {
    category: "pacing",
    pattern:
      /\b(pacing|pace|rhythm\w*|tempo|timing|delivery|sharpness|flow\w*|cadence|speed|duration|syllab\w*|abrupt\w*)\b/,
  },
  {
    category: "intellectual",
    pattern:
      /\b(clever\w*|wit|witty|wordplay|intellect\w*|ambiguity|ambiguous|complex\w*|nuance\w*|metaphor\w*|concept\w*|logic\w*)\b/,
  },
  {
    category: "tone",
    pattern: /\b(playful\w*|whimsy|warmth)\b/,
  },
];

const isText = (value) => typeof value === "string" && value.trim().length > 0;

/**
 * True when an example value is drawing data rather than a quotable phrase.
 * The extraction prompt asks an image-capable model for an SVG path fragment,
 * so profiles authored that way carry strings such as `M 50 400 C 50 350 …`.
 * Showing one as a quote looks like a bug, so it is marked here and rendered
 * as "no text quote (image)" instead.
 */
export function isRawImageExample(value) {
  if (!isText(value)) return false;
  const text = value.trim().replace(/^["'`]+/, "");
  return /^[Mm]\s*-?\d/.test(text);
}

/**
 * A spectrum whose minimum, centre or maximum repeats another label cannot be
 * read as a scale ("Flat 2D / Flat 2D"). It is marked with a warning rather
 * than rewritten: the eleven values are the model's own output and must not be
 * changed behind the user's back.
 */
function hasCollapsedSpectrum(values) {
  if (values.length < 2) return false;
  const last = values.length - 1;
  const middle = Math.floor(last / 2);
  return (
    values[0] === values[last] ||
    values[0] === values[middle] ||
    values[middle] === values[last]
  );
}


export function deriveCategory(name) {
  const text = String(name ?? "").toLowerCase();
  for (const rule of CATEGORY_RULES) {
    if (rule.pattern.test(text)) return rule.category;
  }
  return "tone";
}

function unwrap(raw) {
  if (Array.isArray(raw)) return { list: raw, meta: {} };
  if (!raw || typeof raw !== "object") return null;
  if (Array.isArray(raw.latent_dimensions)) {
    return { list: raw.latent_dimensions, meta: raw };
  }
  if (raw.dimensions && Array.isArray(raw.dimensions.latent_dimensions)) {
    return { list: raw.dimensions.latent_dimensions, meta: raw };
  }
  return null;
}

function normalizeCategory(rawCategory, name) {
  if (isText(rawCategory)) {
    const value = rawCategory.trim().toLowerCase();
    if (CATEGORIES.includes(value)) return value;
  }
  return deriveCategory(name);
}

function normalizeDimension(raw, index, warnings) {
  if (!raw || typeof raw !== "object") {
    warnings.push({ code: "invalid-dimension", index });
    return null;
  }

  const name = isText(raw.name) ? raw.name.trim() : "";
  const values = Array.isArray(raw.values)
    ? raw.values.filter(isText).map((value) => value.trim())
    : [];

  if (!name || values.length < 2) {
    warnings.push({ code: "incomplete-dimension", index, name });
    return null;
  }

  let value = isText(raw.value) ? raw.value.trim() : "";
  if (!values.includes(value)) {
    value = values[Math.floor((values.length - 1) / 2)];
    warnings.push({ code: "value-not-in-spectrum", index, name });
  }

  const importanceNumber = Number(raw.importance);
  const importance = Number.isFinite(importanceNumber)
    ? Math.min(100, Math.max(1, Math.round(importanceNumber)))
    : 50;
  if (!Number.isFinite(importanceNumber)) {
    warnings.push({ code: "importance-defaulted", index, name });
  }

  const collapsed = hasCollapsedSpectrum(values);
  if (collapsed) {
    warnings.push({ code: "duplicate-spectrum", index, name });
  }

  const exampleValue = isText(raw.example_value) ? raw.example_value.trim() : "";
  const exampleKind = !exampleValue
    ? "none"
    : isRawImageExample(exampleValue)
      ? "image"
      : "text";

  return {
    name,
    explanation: isText(raw.explanation) ? raw.explanation.trim() : "",
    value,
    importance,
    example_value: exampleValue,
    values,
    // UI metadata, not part of the exported schema.
    category: normalizeCategory(raw.category, name),
    example_kind: exampleKind,
    spectrum_flat: collapsed,
  };
}

/**
 * @returns {{ok: true, profile: object, warnings: Array<object>}
 *          | {ok: false, error: string, warnings: Array<object>}}
 * error is one of "shape" | "dimensions".
 */
export function normalizeProfile(raw) {
  const unwrapped = unwrap(raw);
  if (!unwrapped) {
    return { ok: false, error: "shape", warnings: [] };
  }

  const warnings = [];
  const dimensions = [];
  unwrapped.list.forEach((entry, index) => {
    const dimension = normalizeDimension(entry, index, warnings);
    if (dimension) dimensions.push(dimension);
  });

  if (dimensions.length === 0) {
    return { ok: false, error: "dimensions", warnings };
  }

  const meta = unwrapped.meta;
  const nested = meta.dimensions && typeof meta.dimensions === "object"
    ? meta.dimensions
    : {};

  const title = isText(meta.title)
    ? meta.title.trim()
    : isText(nested.title)
      ? nested.title.trim()
      : "";

  const category = isText(meta.category)
    ? meta.category.trim()
    : isText(nested.category)
      ? nested.category.trim()
      : "General";

  const focus = isText(meta.focus_instruction)
    ? meta.focus_instruction.trim()
    : isText(meta.focus)
      ? meta.focus.trim()
      : "";

  return {
    ok: true,
    warnings,
    profile: {
      title,
      category,
      focus_instruction: focus,
      latent_dimensions: dimensions,
    },
  };
}

/** Only the fields the PRD schema defines, for export. */
export function toExportProfile(profile) {
  const out = {
    category: profile.category || "General",
    latent_dimensions: profile.latent_dimensions.map((dimension) => ({
      name: dimension.name,
      explanation: dimension.explanation,
      value: dimension.value,
      importance: dimension.importance,
      example_value: dimension.example_value,
      values: [...dimension.values],
    })),
  };
  if (profile.title) out.title = profile.title;
  if (profile.focus_instruction) out.focus_instruction = profile.focus_instruction;
  return out;
}

export function cloneProfile(profile) {
  return {
    title: profile.title,
    category: profile.category,
    focus_instruction: profile.focus_instruction,
    latent_dimensions: profile.latent_dimensions.map((dimension) => ({
      ...dimension,
      values: [...dimension.values],
    })),
  };
}
