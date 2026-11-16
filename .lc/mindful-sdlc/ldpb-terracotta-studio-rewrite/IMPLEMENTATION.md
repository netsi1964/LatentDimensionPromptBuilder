# IMPLEMENTATION — LDPB Terracotta Studio rewrite

Phase: craft · Inputs: `PLAN.md` (approved)

## Purpose

Replace the Tailwind-CDN prototype with the PRD's studio: nine views, four
languages, a reactive store, and no fake extraction. This artifact records what
was built, why some details differ from the plan, and one worked example of a
change travelling through the system.

## Evidence

### Files created

```
index.html
package.json                      (type: module, start/test scripts, no dependencies)
css/design-tokens.css             all colours, type, spacing, elevation
css/base.css                      reset, shell (header, banner, footer), utilities
css/components.css                tabs, cards, sliders, tables, outputs, dialog, toasts
js/app.js                         boot: locale → presets → profile → register elements
js/store.js                       LdpbStore + shared store
js/prompts.js                     6 pure prompt builders + currentShareUrl()
js/utils.js                       escape/clamp/debounce/slugify/clipboard/download/toast
js/data/normalize.js              3 input shapes, validation, category derivation, export
js/data/presets.js                examples/dimensions.json + fallback profile
js/i18n/i18n.js                   locale detection, persistence, t(), static translation
js/i18n/{en,da,es,zh}.js          four dictionaries, identical key sets
js/components/LatentDimensionApp.js
js/components/ExtractionStudio.js
js/components/DimensionCard.js    + <dimension-slider-card> alias
js/components/SpectrumSlider.js
js/components/VariationsTable.js
js/components/GridMatrix.js
js/components/PromptOutputPanel.js
js/components/PresetLibrary.js
js/components/StyleSharing.js
js/components/ToastNotification.js
js/components/I18nSelector.js
tests/normalize.test.js
tests/prompts.test.js
tests/store.test.js
tests/i18n.test.js
tests/presets.test.js
tests/contrast.test.js
```

### Files changed

- `index.html` — replaced entirely (semantic shell, module entry, skip link,
  live region host, i18n selector, banner preset links, footer credits).
- `README.md` — features, workflow, usage, structure, languages, accessibility
  and tests rewritten; philosophy, examples, creator and licence kept.
- `js/app.js`, `js/utils.js`, `js/README.md` — replaced with the modules described
  above.
- Removed: `js/web-components.js` (netsi-tab components), `css/styles.css`.

### Verified while building

- `npm test` → 64 tests, 0 failures (details and exit codes in `TEST.md`).
- Browser pass on `http://localhost:8000/` (in-app browser + headless Chrome):
  all nine tabs render, no console errors, no page overflow at 420 px,
  slider focus retained, duplicate dimension names independent, 14 presets
  listed, import (3 shapes) and error paths work.
- Screenshots of the real app: `screenshots/adjust.png`, `extract.png`,
  `variations.png`, `presets.png`, `share.png`, `mobile.png`.
- Slider responsiveness: 60 consecutive `input` events on the selected
  dimension took 42 ms total (median 0.7 ms), so outputs are rebuilt
  synchronously without debouncing.

## Decisions

Deviations from, or refinements of, `DESIGN.md`:

1. **Boot order.** `app.js` loads presets and the first profile *before* importing
   the component modules. The first paint has real data; there is no
   "0 dimensions" flash. All component modules are imported sequentially before
   `LatentDimensionApp` so child elements upgrade with their definitions.
2. **No `window` globals.** The old `window.sample` / `window.generate*Prompt`
   bridge is gone; components import the store and the pure builders directly.
3. **Tab strip wraps** on ≥641 px and scrolls horizontally below that, with the
   active tab scrolled into view. The mock cut the last tab off; wrapping keeps
   all nine reachable with a mouse.
4. **Example quotes are not re-quoted.** The data already contains quotes
   (`"M 50 400 …"`); the mock added decorative quotes around them.
5. **Control borders are `#7C8798`** (3.4:1) rather than `#CBD5E1` (1.5:1), so
   inputs and ghost buttons meet WCAG 1.4.11. Card dividers stay `#E2E8F0`
   because they are decorative; the card boundary is also carried by its shadow.
6. **Category filter derivation** lives in `normalize.js` as an ordered keyword
   table, applied once per dimension. Data-supplied categories win. Because the
   filter also matches the *current value*, searching "sarcasm" finds every
   dimension currently set to "Moderate Sarcasm" — intentional, documented in
   the store test.
7. **Preset load switches to "Adjust dimensions"** (as the old app did) so the
   result is visible; the toast names the profile.
8. **The profile bar keeps three actions** (copy text prompt, share, extraction
   studio) as in the visual reference; presets and JSON import/export are the
   adjacent tabs. `DESIGN.md` §9 follows `screen.png` here.
9. **The "prepare example JSON" helper** was kept as PLAN T7 required, implemented
   with a native `<dialog>` (focus trap and Esc for free).

## What Changed in Practice

Take one real action: dragging the first slider in the Cleese profile from
**Strong** to **Ink Density**.

1. `SpectrumSlider.render()` binds `input`; the handler calls
   `store.setDimensionValue(0, 10)` (`js/components/SpectrumSlider.js`,
   `render`). The input element is not replaced.
2. `LdpbStore.setDimensionValue` (`js/store.js`) writes
   `dimension.value = values[10]` and emits exactly
   `{ kind: "value", index: 0 }`.
3. `DimensionCard._onChange` (`js/components/DimensionCard.js`) sees
   `kind === "value"` for its index and calls `sync()`, which updates the chip,
   `aria-valuetext`, the importance heat and the meter in place. Focus stays on
   the range input — measured in the browser (`sameElement`, `focused` true).
4. `PromptOutputPanel.update()` rebuilds its one string from
   `buildTextPrompt` / `buildJsonPayload` / `buildMetaPrompt`
   (`js/prompts.js`); text and JSON views now contain `Line Weight Consistency:
   Ink Density`. `VariationsTable` re-renders its 11 rows only when the changed
   index is the dimension chosen for variations, and marks the new current row.
   `GridMatrix._refreshCells()` re-labels its nine cells if the changed
   dimension is an axis.
5. No `structure` event is emitted, so the 20 cards, the search box, the filter
   pills and the preset list are untouched. That is the fix for the mock's
   re-render-on-keystroke flaw.

The same path in the browser, with the value read back from the DOM, is recorded
in `TEST.md`.

## Fixes from the reflect phase

Three defects were reported during reflect and fixed here (details in
`REVIEW.md`):

1. **MIND-001** — `t()` used a string replacement in `String.replaceAll`, so a
   user value containing `$&` or `$1` was interpreted as a replacement pattern.
   Now a replacer function is used (`js/i18n/i18n.js`) and a test covers it.
2. **MIND-002** — category derivation put "Character Stylization", "Character
   Lighting Edge", "Human Posture Expressiveness" and "Mood Contrast" in the
   wrong pill. `CATEGORY_RULES` now starts with an unambiguous-tone rule, no
   longer treats "character" as a subject word, and includes visual design words
   (`js/data/normalize.js`). Cleese: tone 10, subject 4, intellectual 3,
   pacing 2, visual 1.
3. **MIND-003** — the range input was 8 px tall, too small as a pointer target.
   The element is now 24 px tall while the 8 px track is drawn by the
   `::-webkit-slider-runnable-track` / `::-moz-range-track` pseudo-elements
   (`css/components.css`).
4. **MIND-004** — an empty search or filter result was only visible, not
   announced. `LatentDimensionApp._renderDimensions` now sends the empty message
   to the polite live region on the transition to empty
   (`js/components/LatentDimensionApp.js`), using the `announce` helper.

After the fixes: 64 tests pass, the 32-assertion browser run passes, no console
errors.

## Risks

- **Two-line tab strip at 1440 px** in the longest locale (Danish). All tabs are
  reachable; shortening labels would diverge from the PRD's names. Accepted.
- **Category derivation is approximate** for names outside the keyword table;
  they fall back to "Tone". Data-supplied categories override it.
- **One shipped dimension has 10 values, not 11** ("Cultural Specificity" in the
  Cleese profile). The slider adapts to `values.length - 1`; the export keeps the
  original array. Inventing an 11th value would falsify the author's data.
- **`file://` does not work** because ES modules are blocked; README documents
  `python3 -m http.server`.
- **Translations are first-pass.** Key parity and placeholders are tested;
  literary quality is not.

## Next Action

Run the examine phase: repeat the exact commands, capture exit codes, and verify
the browser claims from a fresh load rather than from this build session.

Status: Approved
