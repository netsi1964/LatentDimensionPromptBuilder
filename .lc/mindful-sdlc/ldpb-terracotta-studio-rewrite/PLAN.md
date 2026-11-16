# PLAN — LDPB Terracotta Studio rewrite

Phase: plan · Input: `DESIGN.md` (approved)

## Purpose

Seven bounded increments. Each ends in a state that can be loaded in a browser and
checked, so a mistake is found in the increment that caused it.

## Evidence

DESIGN.md module map and store semantics; SPEC.md acceptance criteria 1–14; current repo
files (`index.html`, `js/app.js`, `js/utils.js`, `js/web-components.js`,
`css/styles.css`) are superseded and will be removed or replaced in T1 and T8.

## Decisions

**Rollback unit:** the whole change is one commit-sized replacement on a clean working
tree (only `PRD.md` and `stitch_latent_dimension_prompt_builder/` are untracked). Any
increment can be reverted with `git checkout -- <paths>`; the old app is in git history
at `4e87ac0`.

**Test tooling:** `node --test` (Node 22, built in) for pure modules, plus one real-browser
pass with the in-app browser for DOM/a11y/console. No npm dependencies. A minimal
`package.json` with `"type": "module"` is added so Node treats `js/**/*.js` as ESM; it has
no dependencies and no build script.

**Serving:** `python3 -m http.server 8000` in the repo root (ES modules need http).

| # | Increment | Files | Done when |
|---|-----------|-------|-----------|
| T1 | Shell and design tokens | `index.html`, `css/design-tokens.css`, `css/base.css`, `css/components.css`, `package.json` | Page loads with header, banner, footer, skip link, empty mount, no console error. Tokens contain every colour used. |
| T2 | Pure core | `js/data/normalize.js`, `js/prompts.js`, `js/utils.js` | `node --test tests/normalize.test.js tests/prompts.test.js` passes. |
| T3 | i18n | `js/i18n/i18n.js`, `en.js`, `da.js`, `es.js`, `zh.js`, `js/components/I18nSelector.js` | Key-parity test passes; selector switches locale and persists. |
| T4 | Store and boot | `js/store.js`, `js/data/presets.js`, `js/app.js` | Browser console: 14 presets normalised, first loaded, no errors. |
| T5 | Dimensions UI | `LatentDimensionApp.js`, `DimensionCard.js`, `SpectrumSlider.js` | Screen matches `screen.png` structure; slider move updates store without losing focus; search + 6 pills filter. |
| T6 | Output views | `ExtractionStudio.js`, `PromptOutputPanel.js`, `VariationsTable.js`, `GridMatrix.js` | All four prompt views show current state; copy works; variations lists 11 rows for the selected dimension; grid shows 9 cells. |
| T7 | Library and sharing | `PresetLibrary.js`, `StyleSharing.js`, `ToastNotification.js` | All 14 presets load; share text matches README; JSON import (3 shapes) and download work; toasts announced. |
| T8 | Cleanup and docs | remove `js/app.js` old content, `js/web-components.js`, `js/utils.js` old content, `css/styles.css`; rewrite `README.md` sections that describe the old UI | Repo has no dead files; README documents serving, features, i18n, a11y and file map. |
| T9 | Verification | `tests/*.test.js`, browser pass | `node --test tests` green; contrast audit script green; browser screenshots of all 9 views; console clean; keyboard tab walk. |

Each increment: run the check, then continue. If a check fails, fix before the next
increment (never accumulate a broken baseline).

## Per-increment checks

- T1: `python3 -m http.server` + open `/`; inspect DOM for `#main-content`, `.skip-link`,
  `[aria-live]`; no 404s.
- T2: unit tests for normalisation (3 shapes, missing values, out-of-range importance,
  duplicate names preserved) and prompts (focus prefix exact, 11-row variations, 9-cell
  grid JSON, share structure, text format).
- T3: key-parity test over all four dictionaries; browser: switch to `da`, reload, still
  `da`, `<html lang="da">`.
- T4: console assertion; store unit test covers kind emission (`structure` on load/filter,
  `value` on slider, `meta` on context).
- T5: two cards share the name "Nostalgic Tone" in the Cleese profile — moving one must
  not move the other (index identity proof). Drag a slider and confirm the thumb keeps
  focus.
- T6: copy a prompt, paste into a scratch field, compare; variations row count = 11;
  grid JSON has 9 cells; changing the variation radio changes both variations and grid.
- T7: import a README share, an `examples/dimensions.json` entry and a bare array; import
  `{}` and see an error, not a crash.
- T8: `grep` for removed globals (`window.sample`, `netsi-tab`, `tailwind`) returns nothing
  in shipped files.
- T9: full command list and exit codes recorded in `TEST.md`.

## Risks

- Increments T5–T7 add DOM code that Node tests cannot see. Mitigation: the browser pass
  in T9 is mandatory, not optional, and exercises keyboard and console.
- `examples/dimensions.json` is fetched at runtime; if fetch fails the app must still
  boot. Mitigation: `presets.js` has a built-in two-dimension fallback and a toast.
- Rewriting `README.md` could delete author content. Mitigation: keep the philosophy,
  creator and resource sections; replace only the UI/feature/usage sections that are now
  false.

## Next Action

Implement T1–T2 first; show the requester the running shell plus one real prompt output
before continuing with the component views.

Status: Approved
