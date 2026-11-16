/**
 * The studio workflow.
 *
 * The work reads as four numbered steps. Two views are deliberately outside
 * that sequence:
 *
 *   welcome — the front door: three ways in, shown before any profile exists
 *   presets — the example library, a starting point rather than a stage
 *
 * Keeping this model pure (no DOM, no store) makes the ordering testable and
 * lets the app shell, the footer and the tests share one source of truth.
 */

export const STEPS = [
  { id: "start", views: ["extract"] },
  { id: "adjust", views: ["adjust"] },
  { id: "test", views: ["variations", "grid"] },
  { id: "use", views: ["text", "json", "share"] },
];

/** The example library, reachable from the welcome screen and the profile bar. */
export const LIBRARY_VIEW = "presets";

/** The front door. It is not a step: nothing is "current" until the user picks. */
export const WELCOME_VIEW = "welcome";

export const STANDALONE_VIEWS = [WELCOME_VIEW, LIBRARY_VIEW];

/**
 * @param {string} view
 * @returns {number} index of the step containing the view, or -1
 */
export function stepIndexForView(view) {
  return STEPS.findIndex((step) => step.views.includes(view));
}

/**
 * @param {string} view
 * @returns {{id: string, views: string[]}|null}
 */
export function stepForView(view) {
  const index = stepIndexForView(view);
  return index < 0 ? null : STEPS[index];
}

/**
 * @param {string} stepId
 * @returns {string[]} the views of that step, in order; empty when unknown
 */
export function viewsForStep(stepId) {
  return STEPS.find((step) => step.id === stepId)?.views ?? [];
}

/**
 * @param {string} stepId
 * @param {number} direction -1 for previous, 1 for next
 * @returns {string|null} neighbouring step id, or null at the ends
 */
export function adjacentStep(stepId, direction) {
  const index = STEPS.findIndex((step) => step.id === stepId);
  if (index < 0) return null;
  return STEPS[index + direction]?.id ?? null;
}

/**
 * A view must belong to exactly one step, and every step must have a view.
 * The app shell relies on both, so the checks live here rather than in a test
 * only — a broken map should fail loudly in development.
 *
 * @returns {string[]} human-readable problems; empty when the model is valid
 */
export function validateSteps() {
  const problems = [];
  const seen = new Map();

  for (const step of STEPS) {
    if (step.views.length === 0) problems.push(`step "${step.id}" has no views`);
    for (const view of step.views) {
      if (seen.has(view)) {
        problems.push(`view "${view}" is in both "${seen.get(view)}" and "${step.id}"`);
      }
      seen.set(view, step.id);
    }
  }

  for (const view of STANDALONE_VIEWS) {
    if (seen.has(view)) {
      problems.push(`view "${view}" is standalone but also placed in "${seen.get(view)}"`);
    }
  }

  return problems;
}
