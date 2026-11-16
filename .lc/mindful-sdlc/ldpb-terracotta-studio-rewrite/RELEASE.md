# RELEASE — LDPB Terracotta Studio rewrite

Phase: release · Inputs: `REVIEW.md` (approved)

## Purpose

Hand over the rebuilt app with a truthful statement of what exists, what was
tested, what was **not** done, and how the requester can inspect and change it.

## Evidence

### Built

The repository root now contains the app described in `PRD.md`: nine views in one
page, vanilla JS custom elements, native CSS tokens, four languages, and no
build step or npm dependency. Run `git status --short` to see the full change
set; `js/app.js` is the entry point.

### Tested (not inferred)

- `npm test` → 64 tests, 0 failures, exit 0 (normalisation, prompt builders,
  store semantics, preset loading, i18n parity, contrast pairs).
- `node --check` on every `js/**/*.js` → exit 0.
- Served over `python3 -m http.server` → `/`, all three stylesheets, `js/app.js`,
  `js/store.js` and `examples/dimensions.json` return 200.
- Browser protocol: 32/32 assertions on a fresh load, console clean, all nine
  tabs, keyboard tab navigation, three import shapes, invalid-input error,
  language switching, share message, empty-result announcement.
- Mobile emulation at 420 px: no page-level horizontal overflow on any tab.
- Slider: 60 consecutive updates in 42 ms; focus and the input element survive.
- Screenshots of the running app: `screenshots/adjust.png`, `extract.png`,
  `variations.png`, `presets.png`, `share.png`, `mobile.png`.

### Not done

- **Not committed, not pushed, not deployed.** The working tree is modified and
  new files are untracked. Nothing was published; GitHub Pages will not change
  until someone commits and pushes.
- No Lighthouse/Axe numeric score. Concrete WCAG rules and a token contrast
  matrix were checked instead; PRD §8.4's "≥95" is not claimed.
- No real screen-reader or Firefox/Safari session.
- Translations are first-pass, not proofread by native speakers.

### Acceptance criteria (SPEC §"Acceptance criteria")

| # | Criterion | State |
|---|-----------|-------|
| 1 | PRD file layout, all named custom elements registered | met (incl. `<dimension-slider-card>` alias) |
| 2 | First profile loads with title, category, count, focus | met |
| 3 | Extraction prompt reflects focus and context; copy + toast + live region | met |
| 4 | Dimensions show name, category, importance, 11-stop slider, example | met |
| 5 | Slider updates all prompt views without rebuilding the card | met |
| 6 | Search, six filter pills, empty result announced | met after MIND-004 |
| 7 | Variations list 11 rows, mark current, set active | met |
| 8 | Import three shapes, readable errors, JSON download | met |
| 9 | Share text matches the README structure | met |
| 10 | All 14 presets load | met |
| 11 | Language switch updates everything, persists, updates `<html lang>` | met |
| 12 | Tablist keyboard pattern, skip link, named sliders, polite live region | met |
| 13 | 4.5:1 text and 3:1 control boundaries | met (38 token pairs) |
| 14 | Credits: Sten Hougaard / netsi.dk, MIT, philosophy line | met |

## Decisions

- **Your three choices were followed:** replace the app in the root, native CSS
  tokens, and no fake extraction — the studio produces the prompt, your LLM does
  the work. Later you chose the **rewrite instruction** column in the variations
  table and **keyword-derived categories** for the filter pills. Both are in the
  shipped code, and both are documented in `DESIGN.md` under "Decision to Share".
- **No publication.** The release is left as a handoff-ready working tree. Say
  the word if you want a commit, a branch or a push; those are separate actions
  and were not taken.
- **The old version is recoverable** from git at commit `4e87ac0`; nothing was
  force-deleted from history.

## Risks

- Two-row tab strip in Danish at 1440 px; all tabs visible, unlike the mock's
  cut-off last tab.
- Category derivation is a heuristic; data-supplied categories win.
- Google Fonts is an external request; the fallback stack keeps the app usable
  without it.
- One shipped dimension has 10 values; the slider adapts instead of inventing an
  11th.
- Browser verification is a documented protocol, not CI. A future CSS regression
  could pass `npm test`.
- `debounce` (`js/utils.js`) and `dictionary` (`js/i18n/i18n.js`) are unused
  exports; harmless, but they are the first tidy-up candidate.

## Next Action

1. Inspect: open `http://localhost:8000/` (the server from this session may need
   `python3 -m http.server 8000` in the repository root) or look at
   `screenshots/adjust.png` first.
2. Verify yourself: `npm test`, then load a preset, move a slider and confirm the
   text and JSON tabs change, then copy the prompt and paste it into your LLM.
3. Change safely: presets are data in `examples/dimensions.json`; UI strings are
   in `js/i18n/*.js`; prompt wording is in `js/prompts.js`; colours and contrast
   live in `css/design-tokens.css` with an automated test.
4. Publish when you decide: commit and push to the default branch.

## What to Remember

**What you contributed.** You chose to replace the old app in place rather than
fork it, to drop the Tailwind CDN for native CSS tokens, and to keep the tool
honest: no simulated "extract" button. You also chose the two details that shape
daily use — the variations table gives you a *rewrite instruction* per step
instead of fabricated prose, and the category pills are filled by a documented
keyword table because the existing JSON has no categories.

**What the app does now.** It is a loop around your own model: describe the
context, copy the 20-dimension prompt, paste the JSON back, calibrate 1–100
importance and one of 11 spectrum values per dimension, then export a text
prompt, a JSON payload, a 3×3 grid prompt or an 11-step variations prompt — in
English, Danish, Spanish or Chinese.

**The invariant worth protecting.** A dimension is identified by its **array
index**, never its name. The real Cleese profile contains "Nostalgic Tone"
twice; name-keyed state would move the wrong slider. The store expresses this as
three change kinds — `structure` rebuilds the cards, `value` patches one card and
the prompts, `ui` switches tabs — so dragging a slider never replaces the input
under your finger.

**One concrete check.** Load *John Cleese Style Humor*, open **Adjust
dimensions**, drag "Sarcasm Intensity" to *Cutting*, then open **Text / JSON
payload**: the JSON shows `"value": "Cutting"` for that dimension and nothing else
changed. The variations tab, if Sarcasm is the selected dimension, marks row 7 as
current.

**How to change things later.**
- Add a style profile: append an entry to `examples/dimensions.json` (the
  *Preset library → Prepare example JSON* helper produces the exact shape).
- Add or reword a UI string: edit all four files in `js/i18n/`; `npm test` fails
  if a key or placeholder is missing.
- Change prompt wording: `js/prompts.js`; tests assert the focus prefix, the
  11-row table and the 9-cell grid.
- Adjust a colour: `css/design-tokens.css`; `tests/contrast.test.js` will fail if
  a text pair drops below 4.5:1 or a control boundary below 3:1.
- Roll back: `git checkout 4e87ac0 -- .` restores the previous app (or use the
  commit to compare).

**Artifacts for this run** are in `.lc/mindful-sdlc/ldpb-terracotta-studio-rewrite/`:
`SPEC.md`, `DESIGN.md`, `PLAN.md`, `IMPLEMENTATION.md`, `TEST.md` (with exact
commands and exit codes), `REVIEW.md`, this file, `test-evidence.json` and the
screenshots.

Status: Approved
