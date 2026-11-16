/**
 * The single source of truth.
 *
 * Components import this module-level instance and subscribe to it. Each
 * mutation emits exactly one change with a `kind`:
 *
 *   structure — the set of cards changed (profile load, search, category)
 *   value     — one dimension's value or importance changed
 *   selection — the dimension used for variations changed
 *   meta      — focus/context/target/grid axes changed, prompts only
 *   ui        — active tab or locale changed
 *   presets   — the preset list arrived or changed
 *
 * The kind decides what the app may rebuild. A slider drag emits `value`, so
 * the range input under the user's finger is never replaced.
 */
import { normalizeProfile, cloneProfile } from "./data/normalize.js";
import { WELCOME_VIEW } from "./data/steps.js";
import { clamp } from "./utils.js";
import * as i18n from "./i18n/i18n.js";

const EMPTY_PROFILE = {
  title: "",
  category: "General",
  focus_instruction: "",
  latent_dimensions: [],
};

export class LdpbStore {
  constructor() {
    this._listeners = new Set();
    this._state = {
      profile: cloneProfile(EMPTY_PROFILE),
      selectedIndex: 0,
      // Nothing is loaded at boot: the welcome screen asks how the user wants
      // to start. A profile arrives only when they choose one.
      activeTab: WELCOME_VIEW,
      searchQuery: "",
      categoryFilter: "all",
      showAllDimensions: false,
      gridX: 0,
      gridY: 1,
      testSentence: "",
      contextText: "",
      presets: [],
      currentPresetId: null,
      warnings: [],
      // The JSON answer draft and the "what happened" summary survive the
      // shell re-render that a profile load triggers.
      jsonDraft: "",
      lastImport: null,
    };
  }

  get state() {
    return this._state;
  }

  get profile() {
    return this._state.profile;
  }

  get dimensions() {
    return this._state.profile.latent_dimensions;
  }

  /** True once the user has chosen or imported a profile. */
  get hasProfile() {
    return this.dimensions.length > 0;
  }

  get selectedDimension() {
    return this.dimensions[this._state.selectedIndex] || this.dimensions[0] || null;
  }

  subscribe(listener) {
    if (typeof listener !== "function") return () => {};
    this._listeners.add(listener);
    return () => this._listeners.delete(listener);
  }

  _emit(change) {
    for (const listener of [...this._listeners]) {
      try {
        listener(change);
      } catch (error) {
        console.error("LDPB store subscriber failed", error);
      }
    }
  }

  /** Replaces the active profile from any accepted JSON shape. */
  loadFromRaw(raw, { presetId = null, selectedIndex = 0, reason = "profile" } = {}) {
    const result = normalizeProfile(raw);
    if (!result.ok) {
      return { ok: false, error: result.error, warnings: result.warnings };
    }

    const dimensions = result.profile.latent_dimensions;
    this._state.profile = result.profile;
    this._state.selectedIndex = clamp(selectedIndex, 0, dimensions.length - 1);
    this._state.gridX = 0;
    this._state.gridY = dimensions.length > 1 ? 1 : 0;
    this._state.searchQuery = "";
    this._state.categoryFilter = "all";
    this._state.showAllDimensions = false;
    this._state.contextText = "";
    this._state.currentPresetId = presetId;
    this._state.warnings = result.warnings;
    // The import summary is written before the change is emitted, so the view
    // that renders as a result already knows what happened.
    this._state.lastImport =
      reason === "import"
        ? { title: result.profile.title, count: dimensions.length }
        : null;
    if (reason !== "import") this._state.jsonDraft = "";

    this._emit({ kind: "structure", reason });
    return { ok: true, warnings: result.warnings, count: dimensions.length };
  }

  /** Replaces the active profile from an already-normalised profile. */
  loadProfile(profile, { presetId = null, selectedIndex = 0, reason = "profile" } = {}) {
    this._state.profile = cloneProfile(profile);
    this._state.selectedIndex = clamp(
      selectedIndex,
      0,
      Math.max(0, profile.latent_dimensions.length - 1),
    );
    this._state.gridX = 0;
    this._state.gridY = profile.latent_dimensions.length > 1 ? 1 : 0;
    this._state.searchQuery = "";
    this._state.categoryFilter = "all";
    this._state.showAllDimensions = false;
    this._state.contextText = "";
    this._state.currentPresetId = presetId;
    this._state.warnings = [];
    this._state.lastImport = null;
    this._state.jsonDraft = "";
    this._emit({ kind: "structure", reason });
  }

  /** @returns {{ok: boolean, code?: string, message?: string, warnings?: Array}} */
  importJson(text) {
    const trimmed = String(text ?? "").trim();
    if (!trimmed) return { ok: false, code: "empty" };

    let parsed;
    try {
      parsed = JSON.parse(trimmed);
    } catch (error) {
      return { ok: false, code: "syntax", message: error.message };
    }

    const result = this.loadFromRaw(parsed, { reason: "import" });
    if (!result.ok) {
      return { ok: false, code: result.error, warnings: result.warnings };
    }
    return {
      ok: true,
      count: result.count,
      warnings: result.warnings,
    };
  }

  setPresets(presets) {
    this._state.presets = Array.isArray(presets) ? presets : [];
    this._emit({ kind: "presets" });
  }

  setActiveTab(tab) {
    if (this._state.activeTab === tab) return;
    this._state.activeTab = tab;
    this._emit({ kind: "ui", reason: "tab" });
  }

  selectDimension(index) {
    const next = clamp(index, 0, Math.max(0, this.dimensions.length - 1));
    if (next === this._state.selectedIndex) return;
    this._state.selectedIndex = next;
    this._emit({ kind: "selection", index: next });
  }

  setDimensionValue(index, valueIndex) {
    const dimension = this.dimensions[index];
    if (!dimension) return;
    const next = clamp(valueIndex, 0, dimension.values.length - 1);
    if (dimension.values[next] === dimension.value) return;
    dimension.value = dimension.values[next];
    this._emit({ kind: "value", index });
  }

  setDimensionImportance(index, importance) {
    const dimension = this.dimensions[index];
    if (!dimension) return;
    const next = Math.round(clamp(importance, 1, 100));
    if (next === dimension.importance) return;
    dimension.importance = next;
    this._emit({ kind: "value", index });
  }

  setSearchQuery(query) {
    const next = String(query ?? "");
    if (next === this._state.searchQuery) return;
    this._state.searchQuery = next;
    this._emit({ kind: "structure", reason: "filter" });
  }

  setCategoryFilter(category) {
    const allowed = ["all", "tone", "intellectual", "subject", "pacing", "visual"];
    const next = allowed.includes(category) ? category : "all";
    if (next === this._state.categoryFilter) return;
    this._state.categoryFilter = next;
    this._emit({ kind: "structure", reason: "filter" });
  }

  /**
   * Whether the adjust view shows every dimension or only the most important
   * ones. Emits structure/filter because the cards change, not the profile.
   */
  setShowAllDimensions(showAll) {
    const next = Boolean(showAll);
    if (next === this._state.showAllDimensions) return;
    this._state.showAllDimensions = next;
    this._emit({ kind: "structure", reason: "filter" });
  }

  /**
   * The paste field owns its text; the store keeps it only so a re-render of
   * the app shell does not throw away what the user typed. No change is
   * emitted: typing must not rebuild the view under the caret.
   */
  setJsonDraft(text) {
    this._state.jsonDraft = String(text ?? "");
  }

  setFocus(text) {
    this._state.profile.focus_instruction = String(text ?? "");
    this._emit({ kind: "meta", reason: "focus" });
  }

  setContext(text) {
    this._state.contextText = String(text ?? "");
    this._emit({ kind: "meta", reason: "context" });
  }

  setTestSentence(text) {
    this._state.testSentence = String(text ?? "");
    this._emit({ kind: "meta", reason: "target" });
  }

  setGridAxes(x, y) {
    const max = Math.max(0, this.dimensions.length - 1);
    this._state.gridX = clamp(x, 0, max);
    this._state.gridY = clamp(y, 0, max);
    this._emit({ kind: "meta", reason: "grid" });
  }

  setLocale(locale) {
    const applied = i18n.setLocale(locale);
    this._emit({ kind: "ui", reason: "locale", locale: applied });
  }

  /** [{ dimension, index }] after search and category filtering. */
  visibleDimensions() {
    const query = this._state.searchQuery.trim().toLowerCase();
    const category = this._state.categoryFilter;

    return this.dimensions
      .map((dimension, index) => ({ dimension, index }))
      .filter(({ dimension }) => {
        if (category !== "all" && dimension.category !== category) return false;
        if (!query) return true;
        return (
          dimension.name.toLowerCase().includes(query) ||
          dimension.explanation.toLowerCase().includes(query) ||
          dimension.value.toLowerCase().includes(query)
        );
      });
  }

  /**
   * The visible dimensions in the order the user should meet them: most
   * important first, with the source order as a stable tie-break so two cards
   * with the same weight never swap places between renders.
   *
   * Kept separate from `visibleDimensions()` because callers that address
   * dimensions by index (and the store tests) expect source order.
   */
  rankedDimensions() {
    return this.visibleDimensions().sort(
      (a, b) =>
        b.dimension.importance - a.dimension.importance || a.index - b.index,
    );
  }

  toJSON() {
    return {
      profile: cloneProfile(this._state.profile),
      selectedIndex: this._state.selectedIndex,
      activeTab: this._state.activeTab,
      gridX: this._state.gridX,
      gridY: this._state.gridY,
      testSentence: this._state.testSentence,
      contextText: this._state.contextText,
      currentPresetId: this._state.currentPresetId,
      showAllDimensions: this._state.showAllDimensions,
    };
  }
}

export const store = new LdpbStore();
