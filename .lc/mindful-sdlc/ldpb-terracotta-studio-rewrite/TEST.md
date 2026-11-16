# TEST — LDPB Terracotta Studio rewrite

Phase: examine · Inputs: `IMPLEMENTATION.md` (approved)

## Purpose

Show that the required checks actually ran, on which commands, with which exit
codes, and what remains unverified. The browser assertions were executed from a
fresh page load, not from the build session's state.

## Evidence

Environment: macOS (darwin), Node v22.15.0, npm 11.5.1, Python 3.14.7,
Google Chrome (headless and in-app).

### 1. Unit and contract tests

```
$ cd /Users/stenhougaard/Documents/GitHub/LatentDimensionPromptBuilder-1
$ npm test
# tests 64
# pass 64
# fail 0
# duration_ms 55
$ echo $?
0
```

| File | Tests | Covers |
|------|-------|--------|
| `tests/normalize.test.js` | 17 | three JSON shapes, skipped dimensions, value fallback, importance clamping, duplicate names, no mutation, category table, schema-only export |
| `tests/prompts.test.js` | 16 | focus prefix, context block, text format, JSON schema, grid 9 cells, variations 11 rows, share structure, determinism |
| `tests/store.test.js` | 15 | one change per mutation, change kinds, index identity, clamping, filtering, import errors |
| `tests/i18n.test.js` | 8 | key parity, no empty strings, placeholder parity, interpolation, locale switching |
| `tests/presets.test.js` | 5 | all 14 shipped examples normalise, preset mapping, fetch failure fallback, payload shape |
| `tests/contrast.test.js` | 3 | declared tokens, 38 WCAG pairs, primary-vs-decorative orange |

### 2. Syntax check of every module

```
$ for f in $(find js -name '*.js'); do node --check "$f"; done
$ echo $?
0
```

### 3. Static serving

```
$ python3 -m http.server 8000
$ curl -s -o /dev/null -w '%{http_code}' http://localhost:8000/            → 200
$ curl … /css/design-tokens.css  → 200
$ curl … /css/base.css           → 200
$ curl … /css/components.css     → 200
$ curl … /js/app.js              → 200
$ curl … /js/store.js            → 200
$ curl … /examples/dimensions.json → 200
```

### 4. Browser assertions (fresh load)

Protocol: serve the root, open `http://localhost:8000/`, reload, wait for the
ADJUST DIMENSIONS heading, then run the 32 assertions below. The final run after
the reflect fixes returned
`{"total":32,"failed":[],"errors":[],"pass":true}` — no console errors.

| # | Assertion | Result |
|---|-----------|--------|
| 1 | first preset renders 20 dimension cards | pass (20) |
| 2 | profile title is shown | pass |
| 3 | moving a slider keeps the same range element | pass |
| 4 | the slider keeps keyboard focus after `input` | pass |
| 5 | the range input is a 24 px pointer target | pass (24) |
| 6 | `aria-valuetext` equals the visible value chip | pass |
| 7 | the text prompt contains the new value | pass |
| 8 | the JSON payload contains the new value | pass |
| 9 | two "Nostalgic Tone" cards change independently | pass |
| 10 | search "sarcasm" leaves one card | pass (1) |
| 11 | search keeps focus in the search field | pass |
| 12 | an empty search shows the empty state | pass |
| 13 | the empty search result is announced in the live region | pass |
| 14 | the subject filter returns the four authority/social cards | pass |
| 15 | the active filter pill has `aria-pressed=true` | pass |
| 16 | variations shows 11 rows | pass |
| 17 | exactly one current row | pass |
| 18 | the middle column is a rewrite directive | pass |
| 19 | "use this value" changes the current value | pass |
| 20 | the grid renders 9 cells | pass |
| 21 | the grid prompt lists 9 positions | pass |
| 22 | `da` sets `lang`, label and `localStorage` | pass |
| 23 | `zh` sets `lang="zh-Hans"` and the label | pass |
| 24 | switching back restores English | pass |
| 25 | all three JSON import shapes load | pass |
| 26 | a successful import switches to adjust | pass |
| 27 | invalid JSON shows an alert and keeps data | pass |
| 28 | the import error has `role="alert"` | pass |
| 29 | the preset library lists 14 entries | pass |
| 30 | the prepare dialog has an accessible name | pass |
| 31 | the share message matches the README structure | pass |
| 32 | the share message embeds the profile JSON | pass |

### 5. Re-run after the reflect fixes

Three defects were found during reflect and fixed (see `REVIEW.md`):
MIND-001 (`t()` replacement patterns), MIND-002 (compound category names) and
MIND-003 (8 px slider target). After the fixes:

- `npm test` → 64 tests, 0 failures, exit 0 (two new tests: `$&` interpolation
  and compound category names).
- Category re-check in the browser, Cleese profile: tone 10, subject 4
  (Authority Satire, Cultural Specificity, Social Commentary Depth, Professional
  Stereotype Use), intellectual 3, pacing 2, visual 1 = 20.
- Slider re-check: box height 24 px, focus retained, `aria-valuetext` equals the
  chip; 60-event timing unchanged.
- The full 32-assertion browser run was repeated: 32/32, no console errors.
- MIND-004 (empty result announcement): the polite live region now receives the
  visible empty message on the transition to an empty result; the browser check
  compares `[data-announcer]` with the empty-state text and passes.

Additional browser checks (separate runs):

- All nine tabs switch, with exactly one visible `role="tabpanel"`, and the
  console stays clean after every tab.
- Keyboard: ArrowRight/ArrowLeft move between tabs, End/Home jump, roving
  `tabindex` leaves only the active tab at `0`.
- Dialog: opens with `:modal`, focuses the id field, Esc/close/cancel close it.
- Preset load anchors focus on the active tab (no focus drop to `<body>`).
- English text pairs: computed active tab is `rgb(194,65,12)` with white text.
- Mobile (420 px, device emulation): `document.documentElement.scrollWidth`
  equals `innerWidth` on all nine tabs; no page overflow; the tab strip and the
  variations table scroll only inside their own containers; 11 rows present.
- Performance: 60 consecutive slider `input` events took 42.1 ms in total
  (median 0.7 ms, p95 1.1 ms, max 1.2 ms).

Screenshots of the real app are in `screenshots/`: `adjust.png`, `extract.png`,
`variations.png`, `presets.png`, `share.png`, `mobile.png`.

### Example tied to the requester's decision

The requester chose "rewrite instruction" over fabricated example sentences for
the variations table. Verified in the browser: with the Cleese profile and
"Sarcasm Intensity" selected, row 6 reads
*"Rewrite the target text so Sarcasm Intensity = “Moderate Sarcasm”."* and the
prompt inside the details block contains 11 rows plus the fixed profile JSON.

## Decisions

- Required tests: the Node suite, the syntax check, the static-serving check and
  the browser assertion run. All passed, so the gate is met.
- The browser run is not automated inside the repository. It needs a running
  Chrome with a debugging port or the in-app browser; embedding that would add a
  dependency or environment coupling the project does not want. The protocol and
  the 30 assertions are written down here so it can be repeated.
- The contrast test checks the token pairs the UI uses, not every rendered
  pixel. It also asserts that white on `#EA580C` fails, documenting why the
  button fill is `#C2410C`.

## Risks

- **Not verified in this environment:** Lighthouse/Axe scores (PRD §8.4 asks for
  ≥95). The concrete WCAG rules from PRD §5 are verified instead; a Lighthouse
  number would need a separate tool run and is not claimed.
- **Clipboard behaviour** was observed working in the in-app browser (toasts for
  share/prompt/example copies). The legacy `execCommand` fallback for insecure
  origins was not exercised.
- **Real screen readers** were not run. The ARIA attributes, live region and
  focus behaviour were inspected in the DOM and via the accessibility snapshot;
  this is not the same as NVDA/VoiceOver testing.
- **One shipped profile has a 10-value dimension** ("Cultural Specificity").
  The slider adapts and the test asserts every dimension has at least two values;
  the PRD's "11 stops" holds for all other dimensions.
- **Translations** are structurally correct (key and placeholder parity) but were
  not proofread by native speakers.
- **Firefox/Safari** were not run; the code uses widely supported APIs, and
  `<dialog>` and ES modules are supported in current versions.

## Next Action

Reflect on the result: independent scrutiny of correctness, security, privacy,
accessibility and maintainability, with any actionable defect returned to its
earliest affected phase.

Status: Approved
