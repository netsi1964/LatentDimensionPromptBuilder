import test from "node:test";
import assert from "node:assert/strict";
import {
  LIBRARY_VIEW,
  STANDALONE_VIEWS,
  STEPS,
  WELCOME_VIEW,
  adjacentStep,
  stepForView,
  stepIndexForView,
  validateSteps,
  viewsForStep,
} from "../js/data/steps.js";

const ALL_VIEWS = [
  "welcome",
  "extract",
  "adjust",
  "variations",
  "grid",
  "text",
  "json",
  "presets",
  "share",
];

const PLACED_VIEWS = ALL_VIEWS.filter((view) => !STANDALONE_VIEWS.includes(view));

test("the step model is internally consistent", () => {
  assert.deepEqual(validateSteps(), []);
});

test("every studio view belongs to exactly one step, except the standalone ones", () => {
  const placed = STEPS.flatMap((step) => step.views);

  assert.equal(new Set(placed).size, placed.length, "a view is placed twice");
  assert.deepEqual([...placed].sort(), [...PLACED_VIEWS].sort());
  for (const view of STANDALONE_VIEWS) {
    assert.equal(stepForView(view), null, `${view} must not be a step`);
  }
});

test("steps read in the intended workflow order", () => {
  assert.deepEqual(
    STEPS.map((step) => step.id),
    ["start", "adjust", "test", "use"],
  );
  assert.equal(stepForView("extract").id, "start");
  assert.equal(stepForView("adjust").id, "adjust");
  assert.equal(stepForView("grid").id, "test");
  assert.equal(stepForView("share").id, "use");
  assert.equal(stepIndexForView("share"), 3);
});

test("the LLM prompt lives in step 1 only, not again in step 4", () => {
  assert.deepEqual(viewsForStep("start"), ["extract"]);
  assert.deepEqual(viewsForStep("use"), ["text", "json", "share"]);
  assert.equal(
    STEPS.some((step) => step.views.includes("llm")),
    false,
    "the duplicate LLM prompt view is gone",
  );
});

test("the welcome screen and the example library are standalone views", () => {
  assert.equal(WELCOME_VIEW, "welcome");
  assert.deepEqual(STANDALONE_VIEWS, ["welcome", "presets"]);
  assert.equal(stepIndexForView(WELCOME_VIEW), -1);
  assert.equal(stepIndexForView(LIBRARY_VIEW), -1);
});

test("viewsForStep keeps order and returns empty for unknown steps", () => {
  assert.deepEqual(viewsForStep("test"), ["variations", "grid"]);
  assert.deepEqual(viewsForStep("nope"), []);
});

test("adjacentStep walks the steps and stops at the ends", () => {
  assert.equal(adjacentStep("start", -1), null);
  assert.equal(adjacentStep("start", 1), "adjust");
  assert.equal(adjacentStep("use", -1), "test");
  assert.equal(adjacentStep("use", 1), null);
  assert.equal(adjacentStep("unknown", 1), null);
});
