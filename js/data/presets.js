/**
 * Preset library loading.
 *
 * The canonical source is examples/dimensions.json, kept in the repository so
 * the author can add profiles by hand. If it cannot be fetched (offline, opened
 * from the filesystem) the studio still boots with one small demo profile.
 */
import { normalizeProfile } from "./normalize.js";

const PRESETS_URL = "examples/dimensions.json";

const FALLBACK_RAW = {
  title: "Demo latent space",
  category: "General",
  focus_instruction: "Focus on the dominant mood and visual texture",
  latent_dimensions: [
    {
      name: "Emotional Tone",
      explanation: "The dominant emotional tone conveyed by the subject",
      value: "Neutral",
      importance: 87,
      example_value: '"A calm and thoughtful gaze"',
      values: [
        "Flat",
        "Muted",
        "Slightly Sad",
        "Melancholic",
        "Subdued",
        "Neutral",
        "Balanced",
        "Uplifted",
        "Joyful",
        "Playful",
        "Radiant",
      ],
    },
    {
      name: "Visual Complexity",
      explanation: "The amount of detail and visual elements present",
      value: "Moderate",
      importance: 75,
      example_value: '"Clean lines with subtle texture"',
      values: [
        "Minimal",
        "Sparse",
        "Simple",
        "Clean",
        "Balanced",
        "Moderate",
        "Detailed",
        "Rich",
        "Complex",
        "Intricate",
        "Overwhelming",
      ],
    },
    {
      name: "Color Saturation",
      explanation: "Intensity and vibrancy of the colours used",
      value: "Balanced",
      importance: 82,
      example_value: '"Soft pastels with selective accent colours"',
      values: [
        "Grayscale",
        "Desaturated",
        "Muted",
        "Soft",
        "Natural",
        "Balanced",
        "Vibrant",
        "Rich",
        "Intense",
        "Saturated",
        "Neon",
      ],
    },
  ],
};

export function fallbackPreset() {
  const result = normalizeProfile(FALLBACK_RAW);
  return {
    id: "demo-fallback",
    title: FALLBACK_RAW.title,
    description:
      "A small built-in profile used when examples/dimensions.json cannot be loaded.",
    category: result.profile.category,
    focus_instruction: result.profile.focus_instruction,
    selectedIndex: 0,
    profile: result.profile,
  };
}

function toPreset(entry, index) {
  if (!entry || typeof entry !== "object") return null;
  const result = normalizeProfile(entry);
  if (!result.ok) return null;

  const profile = result.profile;
  const wanted = typeof entry.selectedDimension === "string"
    ? entry.selectedDimension
    : "";
  const found = profile.latent_dimensions.findIndex(
    (dimension) => dimension.name === wanted,
  );

  return {
    id: typeof entry.id === "string" && entry.id ? entry.id : `preset-${index + 1}`,
    title: entry.title || profile.title || `Preset ${index + 1}`,
    description: typeof entry.description === "string" ? entry.description : "",
    category: profile.category,
    focus_instruction: profile.focus_instruction,
    selectedIndex: found >= 0 ? found : 0,
    profile,
  };
}

/** @returns {Promise<{presets: Array, fallback: boolean, error: string|null}>} */
export async function loadPresets(url = PRESETS_URL) {
  try {
    const response = await fetch(url, { cache: "no-store" });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    if (!Array.isArray(data)) throw new Error("Expected an array of presets");

    const presets = data
      .map((entry, index) => toPreset(entry, index))
      .filter(Boolean);

    if (presets.length === 0) throw new Error("No usable presets");
    return { presets, fallback: false, error: null };
  } catch (error) {
    return {
      presets: [fallbackPreset()],
      fallback: true,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}
