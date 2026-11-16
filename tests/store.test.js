import test from "node:test";
import assert from "node:assert/strict";
import { LdpbStore } from "../js/store.js";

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

function makeDimension(name, overrides = {}) {
  return {
    name,
    explanation: `${name} explanation`,
    value: VALUES[5],
    importance: 60,
    example_value: `"${name} example"`,
    values: [...VALUES],
    category: "tone",
    ...overrides,
  };
}

function makeProfile() {
  return {
    title: "Test profile",
    category: "Comedy",
    focus_instruction: "",
    latent_dimensions: [
      makeDimension("Sarcasm Intensity"),
      makeDimension("Nostalgic Tone", { importance: 20 }),
      makeDimension("Nostalgic Tone", { importance: 30 }),
    ],
  };
}

test("a profile load emits one structure change", () => {
  const store = new LdpbStore();
  const changes = [];
  store.subscribe((change) => changes.push(change));

  store.loadProfile(makeProfile(), { presetId: "test" });

  assert.deepEqual(changes, [{ kind: "structure", reason: "profile" }]);
  assert.equal(store.state.currentPresetId, "test");
  assert.equal(store.dimensions.length, 3);
});

test("duplicate names are addressed by index, not by name", () => {
  const store = new LdpbStore();
  store.loadProfile(makeProfile());

  store.setDimensionValue(1, 0);
  assert.equal(store.dimensions[1].value, "Sincere");
  assert.equal(store.dimensions[2].value, "Moderate Sarcasm");

  store.setDimensionValue(2, 10);
  assert.equal(store.dimensions[2].value, "Venomous");
});

test("value changes emit only a value change for that index", () => {
  const store = new LdpbStore();
  store.loadProfile(makeProfile());
  const changes = [];
  store.subscribe((change) => changes.push(change));

  store.setDimensionValue(0, 2);
  assert.deepEqual(changes, [{ kind: "value", index: 0 }]);
});

test("setting the same value again emits nothing", () => {
  const store = new LdpbStore();
  store.loadProfile(makeProfile());
  const changes = [];
  store.subscribe((change) => changes.push(change));

  store.setDimensionValue(0, 5);
  store.setDimensionImportance(0, 60);
  assert.equal(changes.length, 0);
});

test("importance is clamped to 1..100", () => {
  const store = new LdpbStore();
  store.loadProfile(makeProfile());

  store.setDimensionImportance(0, 500);
  assert.equal(store.dimensions[0].importance, 100);
  store.setDimensionImportance(0, -10);
  assert.equal(store.dimensions[0].importance, 1);
});

test("selection changes emit a selection change and clamp", () => {
  const store = new LdpbStore();
  store.loadProfile(makeProfile());
  const changes = [];
  store.subscribe((change) => changes.push(change));

  store.selectDimension(99);
  assert.equal(store.state.selectedIndex, 2);
  assert.deepEqual(changes, [{ kind: "selection", index: 2 }]);

  store.selectDimension(2);
  assert.equal(changes.length, 1, "selecting the same index is a no-op");
});

test("search filters names, explanations and the current value", () => {
  const store = new LdpbStore();
  store.loadProfile(makeProfile());

  store.setSearchQuery("intensity");
  assert.deepEqual(
    store.visibleDimensions().map(({ index }) => index),
    [0],
  );

  store.setSearchQuery("nostalgic");
  assert.deepEqual(
    store.visibleDimensions().map(({ index }) => index),
    [1, 2],
  );

  store.setSearchQuery("moderate sarcasm");
  assert.equal(store.visibleDimensions().length, 3);

  store.setSearchQuery("no such thing");
  assert.equal(store.visibleDimensions().length, 0);
});

test("a filter change emits structure/filter, not a full reload", () => {
  const store = new LdpbStore();
  store.loadProfile(makeProfile());
  const changes = [];
  store.subscribe((change) => changes.push(change));

  store.setCategoryFilter("visual");
  assert.deepEqual(changes, [{ kind: "structure", reason: "filter" }]);
  assert.equal(store.visibleDimensions().length, 0);

  store.setCategoryFilter("tone");
  assert.equal(store.visibleDimensions().length, 3);
});

test("a profile load resets search and filter", () => {
  const store = new LdpbStore();
  store.loadProfile(makeProfile());
  store.setSearchQuery("nothing");
  store.setCategoryFilter("visual");

  store.loadProfile(makeProfile());
  assert.equal(store.state.searchQuery, "");
  assert.equal(store.state.categoryFilter, "all");
});

test("importJson accepts the canonical shape", () => {
  const store = new LdpbStore();
  const result = store.importJson(
    JSON.stringify({ latent_dimensions: [makeDimension("One")] }),
  );
  assert.equal(result.ok, true);
  assert.equal(result.count, 1);
});

test("importJson accepts the legacy examples shape and a bare array", () => {
  const store = new LdpbStore();
  const legacy = store.importJson(
    JSON.stringify({
      title: "Legacy",
      dimensions: { latent_dimensions: [makeDimension("One")] },
    }),
  );
  assert.equal(legacy.ok, true);
  assert.equal(store.profile.title, "Legacy");

  const bare = store.importJson(JSON.stringify([makeDimension("Two")]));
  assert.equal(bare.ok, true);
  assert.equal(store.dimensions[0].name, "Two");
});

test("importJson reports empty, syntax, shape and dimension errors", () => {
  const store = new LdpbStore();

  assert.equal(store.importJson("").code, "empty");
  assert.equal(store.importJson("{oops").code, "syntax");
  assert.equal(store.importJson("{}").code, "shape");
  assert.equal(
    store.importJson(JSON.stringify({ latent_dimensions: [{ name: "x" }] })).code,
    "dimensions",
  );
});

test("focus and context changes emit meta with a reason", () => {
  const store = new LdpbStore();
  store.loadProfile(makeProfile());
  const changes = [];
  store.subscribe((change) => changes.push(change));

  store.setFocus("Focus on light");
  store.setContext("A poem");
  store.setTestSentence("Rewrite me");
  store.setGridAxes(2, 1);

  assert.deepEqual(changes.map((change) => change.reason), [
    "focus",
    "context",
    "target",
    "grid",
  ]);
  assert.ok(changes.every((change) => change.kind === "meta"));
});

test("tab changes emit ui/tab and ignore the current tab", () => {
  const store = new LdpbStore();
  const changes = [];
  store.subscribe((change) => changes.push(change));

  // The app opens on the welcome screen, before any profile exists.
  assert.equal(store.state.activeTab, "welcome");
  assert.equal(store.hasProfile, false);

  store.setActiveTab("welcome");
  assert.equal(changes.length, 0);

  store.setActiveTab("variations");
  assert.deepEqual(changes, [{ kind: "ui", reason: "tab" }]);
});

test("rankedDimensions sorts by weight and keeps the source index", () => {
  const store = new LdpbStore();
  store.loadProfile(makeProfile()); // weights 60, 20, 30

  assert.deepEqual(
    store.visibleDimensions().map(({ index }) => index),
    [0, 1, 2],
    "the filtered list stays in source order",
  );
  assert.deepEqual(
    store.rankedDimensions().map(({ index }) => index),
    [0, 2, 1],
    "the display list is most important first",
  );
});

test("rankedDimensions breaks equal weights by source order", () => {
  const store = new LdpbStore();
  store.loadProfile({
    ...makeProfile(),
    latent_dimensions: [
      makeDimension("First", { importance: 50 }),
      makeDimension("Second", { importance: 50 }),
    ],
  });

  assert.deepEqual(
    store.rankedDimensions().map(({ index }) => index),
    [0, 1],
  );
});

test("show-all is off after a load and emits structure/filter when toggled", () => {
  const store = new LdpbStore();
  store.loadProfile(makeProfile());
  assert.equal(store.state.showAllDimensions, false);

  const changes = [];
  store.subscribe((change) => changes.push(change));

  store.setShowAllDimensions(true);
  assert.deepEqual(changes, [{ kind: "structure", reason: "filter" }]);
  assert.equal(store.state.showAllDimensions, true);

  store.setShowAllDimensions(true);
  assert.equal(changes.length, 1, "the same value is a no-op");

  store.loadProfile(makeProfile());
  assert.equal(store.state.showAllDimensions, false, "a new profile starts collapsed");
});

test("an import keeps its draft and summary; a preset load clears them", () => {
  const store = new LdpbStore();
  store.setJsonDraft('{"latent_dimensions": []}');

  const result = store.importJson(
    JSON.stringify({ title: "Imported", latent_dimensions: [makeDimension("One")] }),
  );
  assert.equal(result.ok, true);
  assert.deepEqual(store.state.lastImport, { title: "Imported", count: 1 });
  assert.equal(store.state.jsonDraft.length > 0, true, "the pasted JSON stays");

  store.loadProfile(makeProfile(), { presetId: "demo" });
  assert.equal(store.state.lastImport, null);
  assert.equal(store.state.jsonDraft, "");
});

test("setJsonDraft does not emit a change", () => {
  const store = new LdpbStore();
  const changes = [];
  store.subscribe((change) => changes.push(change));

  store.setJsonDraft("typing");
  assert.equal(store.state.jsonDraft, "typing");
  assert.equal(changes.length, 0);
});

test("presets publish a presets change", () => {
  const store = new LdpbStore();
  const changes = [];
  store.subscribe((change) => changes.push(change));

  store.setPresets([{ id: "a" }]);
  assert.deepEqual(changes, [{ kind: "presets" }]);
  assert.equal(store.state.presets.length, 1);
});
