# SPEC — LDPB Terracotta Studio rewrite

Phase: listen · Role: mindful-sdlc · Requested: 2026-11-15

## Purpose

Replace the current three-script prototype with the product described in `PRD.md`: a
single-page **AI Latent Vector Studio** that extracts nothing by itself but gives a
practitioner a complete loop for *describing* an LLM's latent reading of a context and
*reusing* it as a prompt.

The requester gets four concrete outcomes:

1. Copy a 20-dimension extraction prompt for any LLM, optionally prefixed with a focus
   instruction ("Focus on the style of the humor").
2. Paste the JSON answer back and calibrate every dimension — importance 1–100 and one
   of 11 named spectrum values — with every change reflected immediately in all outputs.
3. Read the 11-step spectrum of the dimension chosen for variation, and get a prompt that
   makes an LLM rewrite a target text once per step.
4. Export the result as text, JSON, a 3×3 variation grid prompt, or a share message, in
   one of four UI languages.

### Who it is for

The requester (Sten Hougaard, netsi.dk) and visitors of the GitHub Pages demo. Visitors
are assumed to be comfortable with pasting a prompt into ChatGPT/Claude and pasting JSON
back — no technical setup beyond a browser. Screen-reader and keyboard users are
explicitly in scope (PRD §5).

## Evidence

- `PRD.md` §2.2 fixes the target file layout, §3 the visual language, §4 the five
  features, §5 the a11y contract, §6 i18n, §7 the JSON schema, §8 the Definition of Done.
- `stitch_latent_dimension_prompt_builder/DESIGN.md` supplies the Terracotta Studio
  tokens (colors, type scale, radii, elevation).
- `stitch_latent_dimension_prompt_builder/screen.png` is the visual reference for the
  "Adjust Dimensions" view: dark slate header, orange banner strip, loaded-profile bar,
  one tab bar inside one white card, two-column dimension cards.
- `stitch_latent_dimension_prompt_builder/code.html` is a runnable mock. It proves the
  layout, but it re-renders `innerHTML` on every keystroke (loses focus and scroll
  position), holds only 4 hand-written presets with 2–6 dimensions, and its "extract"
  button simulates an LLM call. Treated as design input, not as working code.
- `examples/dimensions.json` holds 14 real profiles with 19–21 dimensions each, including
  duplicate dimension names ("Nostalgic Tone" twice in the Cleese profile). This forces
  index-based identity rather than name-based identity.
- `README.md` defines the share message format and documents the focus-tip workflow.
- Current code: `index.html` (491 lines, Tailwind CDN), `js/app.js` (881), `js/utils.js`
  (120), `js/web-components.js` (1087), `css/styles.css` (207). Behaviour worth keeping:
  the five prompt formats, the share text, `examples/dimensions.json` loading, and the
  prepare-example helper.

## Decisions

| # | Decision | Reason |
|---|----------|--------|
| 1 | Replace the app in the repository root (`index.html`, `css/`, `js/`). | Requester chose this; git history keeps the old version recoverable. |
| 2 | Native CSS custom properties, no Tailwind, no CDN. | Requester chose this. Removes FOUC/network dependency and makes a contrast audit possible. |
| 3 | No fake extraction. The studio produces the meta-prompt; the user runs the LLM. | Requester chose this. Removes a button that would imply a capability the app lacks. |
| 4 | Solid buttons use `#C2410C` (not `#EA580C`) behind white text. | White on `#EA580C` is 3.56:1, below WCAG AA for body-size bold text. `#C2410C` is 5.18:1. Orange stays for rings, borders, marks and the banner. |
| 5 | Dimensions are identified by array index everywhere. | The real data contains duplicate names. |
| 6 | Per-dimension category is taken from data when present, otherwise derived once from the name by a documented keyword table. | `examples/dimensions.json` predates the filter (§4.2) and has no category field. |
| 7 | Import accepts the canonical `{latent_dimensions}` shape, the legacy `{dimensions:{latent_dimensions}}` shape and a bare array. | Existing presets and README shares use different wrappers. |
| 8 | Pure logic (prompt building, normalisation, i18n dictionaries) lives in DOM-free ES modules. | Makes it testable with `node --test` and no new dependencies. |
| 9 | Keep the "Prepare Example JSON" helper from the old app, rebuilt as part of the preset library. | It is the documented way the author adds presets; dropping it would break a real workflow. |
| 10 | Tests: Node's built-in runner plus a real-browser pass. | No third-party test dependency; the browser pass covers the DOM behaviour Node cannot. |

## Non-goals

- No LLM API calls, no API keys, no server. The tool is a prompt studio.
- No image analysis or file upload: the PRD mentions "image reference" only as text the
  user describes.
- No build step, no framework, no npm runtime dependencies.
- No dark mode (the design brief is warm-light; a high-contrast toggle is optional and
  not required by the PRD).
- No change to the JSON schema; existing profiles must keep loading.

## Acceptance criteria

Traceable to PRD §8. Each is checked in the examine phase.

1. `index.html` + `css/` + `js/` follow PRD §2.2's layout; every PRD-named custom element
   exists and is registered.
2. The page loads with a profile from `examples/dimensions.json` and shows its title,
   category, dimension count and focus quote.
3. The extraction prompt reflects the focus field (`"<focus>: <base prompt>"`) and the
   context; a copy action confirms via toast and the live region.
4. All dimensions render with name, category, importance 1–100, an 11-stop slider with
   min/center/max labels and the active value, and the verbatim `example_value`.
5. Moving a slider changes the text prompt, JSON payload, grid prompt and variations
   prompt without rebuilding the card (no focus loss).
6. Search filters by name/explanation/value; the six category pills filter; combined
   filtering works; an empty result is announced.
7. The variations view lists exactly 11 rows for the selected dimension, marks the
   current value, and can set any row active.
8. JSON import handles the three accepted shapes, rejects invalid input with a readable
   error, and JSON export downloads a `.json` file.
9. Share text matches the README structure (instructions + JSON + link).
10. Presets: all 14 from `examples/dimensions.json` are listed and loadable.
11. Language switch updates every label, tab, button, helper and toast in en/da/es/zh,
    persists in `localStorage.ldpb_lang`, and updates `<html lang>`.
12. Tabs implement the ARIA tablist pattern with Arrow/Home/End; skip link is the first
    focusable element; sliders and importance inputs have accessible names and
    `aria-valuetext`; toasts are announced politely.
13. Text/background pairs used in the UI meet 4.5:1; UI borders and focus rings meet 3:1.
14. Header and footer credit Sten Hougaard / netsi.dk, MIT, and the philosophy line.

## Risks

- **Scope**: seven views and four locales is a lot of UI for one pass. Mitigation: build
  the shell and store first, then one view at a time, testing after each.
- **Data drift**: `examples/dimensions.json` is authored by hand and may contain uneven
  `values` arrays. Mitigation: normalise defensively, never mutate the source objects.
- **Translations**: da/es/zh strings written by me may read mechanically. Mitigation:
  keep sentences short, use established UI vocabulary, and document that they are
  first-pass translations in `RELEASE.md`.
- **`file://`**: ES modules do not load from the filesystem. Mitigation: document
  `python3 -m http.server` in the README; this is a known limitation, not a defect.
- **A11y claim**: "Lighthouse ≥ 95" cannot be produced by this environment reliably.
  Mitigation: test the concrete rules in §5 and the contrast matrix, and report exactly
  what was verified.

## Next Action

Design the module boundaries, the store's update semantics (which change rebuilds a card
and which only patches text), and how the single design reference maps onto the seven
views. Write `DESIGN.md`.

Status: Approved
