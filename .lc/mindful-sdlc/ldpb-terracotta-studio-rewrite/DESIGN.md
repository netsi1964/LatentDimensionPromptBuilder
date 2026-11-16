# DESIGN — LDPB Terracotta Studio rewrite

Phase: design · Inputs: `SPEC.md` (approved)

## Purpose

Decide where state lives, what each module owns, and which change is allowed to rebuild
DOM. The hard problem is not the layout — the mock proves it — but keeping 20 sliders,
four prompt views and four languages consistent without the mock's full-`innerHTML`
re-render, which throws away focus while someone drags a slider.

## Evidence

- SPEC.md decisions 1–10, especially index-based identity (duplicate names in the real
  data) and DOM-free pure logic for testing.
- `stitch…/screen.png`: one white studio card, tab strip inside it, two-column card grid,
  importance pill top-right, slider with the active value as a floating chip.
- `stitch…/code.html`: proves markup and ARIA shape, but `render()` replaces `innerHTML`
  on every `input` event (`bindEvents` → `dimension-search` → `render()`), and presets are
  a separate 4-item copy of the data. Both are corrected here.
- `examples/dimensions.json`: 14 profiles; 19–21 dimensions; no `category`; duplicate
  names ("Nostalgic Tone" ×2).
- `PRD.md` §2.2 layout, §4 feature text, §5 a11y, §6 i18n.

## Decisions

### 1. Module map

```
index.html                     shell only: skip link, header, banner, <main>, footer,
                               announcer, <toast-notification>, module entry
css/design-tokens.css          colors, type scale, spacing, radii, shadows, focus ring
css/base.css                   reset, typography, shell layout, utilities (.sr-only, .skip-link)
css/components.css             studio card, tabs, cards, sliders, tables, outputs, presets
js/app.js                      boot: build store, load presets, register custom elements
js/store.js                    LdpbStore — single source of truth, subscriber fan-out
js/prompts.js                  pure text builders (meta, text, JSON, grid, variations, share)
js/data/normalize.js           pure profile normalisation + category derivation
js/data/presets.js             fetch examples/dimensions.json, normalise, fallback
js/i18n/i18n.js                t(), setLocale(), locale persistence, interpolation
js/i18n/en.js da.js es.js zh.js
js/utils.js                    clipboard, download, escapeHtml, debounce, format
js/components/LatentDimensionApp.js   overview bar + tablist + panel switching
js/components/ExtractionStudio.js     context, focus (+chips), meta-prompt, copy
js/components/DimensionCard.js        one dimension; also registered as
                                      <dimension-slider-card> for PRD §2.1
js/components/SpectrumSlider.js       11-stop range + active chip + min/center/max
js/components/VariationsTable.js      11 rows + target sentence + prompt copy
js/components/GridMatrix.js           3×3 dual-axis matrix + prompt
js/components/PromptOutputPanel.js    generic view: title, text, copy, optional download
js/components/PresetLibrary.js        all normalised profiles + load + prepare-example
js/components/StyleSharing.js         share message, JSON import/export
js/components/ToastNotification.js    toast stack + aria-live announcer
js/components/I18nSelector.js         language <select> bound to the store
tests/*.test.js                node:test suites for pure modules
```

No file is loaded by a build step. `index.html` uses `<script type="module" src="js/app.js">`.

### 2. Store and update semantics

One store instance; components never own dimension data. Subscribers receive
`{kind, index?, reason?}`:

| kind | cause | app reaction |
|------|-------|--------------|
| `structure` | profile load/import, filter change, category change | rebuild dimension grid + preset list |
| `value` | slider move, importance edit, "set active" from variations | patch that card, refresh all prompt views + variation rows |
| `meta` | focus text, context text, target sentence, grid axes | refresh prompts / grid only |
| `ui` | tab switch, locale switch | toggle panels; locale also rebuilds everything once |

A slider `input` event therefore updates the store and the card's own chip/aria text, and
refreshes outputs — it does **not** recreate the `<input type="range">` under the user's
finger. Cards are addressed by index, so duplicate names cannot collide.

`store.dimensions` returns the live array; components treat it as read-only and mutate
only through store methods. `loadProfile` deep-copies input, so the preset list is never
polluted by user edits.

### 3. Data normalisation

`normalizeProfile(raw)` accepts, in order:

1. `{ latent_dimensions: [...] }` — canonical (PRD §7, README shares)
2. `{ dimensions: { latent_dimensions: [...] } }` — `examples/dimensions.json`
3. `[...]` — bare array

and returns `{ ok, profile, warnings, error }`. Rules: `name` and at least two non-empty
`values` are required (a dimension failing this is dropped with a warning, not silently
turned into a blank card); `value` not found in `values` falls back to the middle entry;
`importance` is clamped to 1–100; missing `explanation`/`example_value` become empty
strings. Output shape follows PRD §7: `{title, category, focus_instruction,
latent_dimensions[]}` plus optional per-dimension `category`. Fields not in the schema
(`id`, `description`) are ignored for export but kept on the preset entry for its card.

### 4. Category derivation (requester chose this)

If a dimension carries `category` from data, that wins. Otherwise `deriveCategory(name)`
runs an ordered table of whole-phrase/word tests and returns one of the five PRD
categories. Priority: `subject` → `visual` → `pacing` → `intellectual` → `tone`; fallback
`tone`. The table is data at the top of `normalize.js`, so it is reviewable in one screen
and testable. Example expectations checked in tests: "Sarcasm Intensity"→tone,
"Authority Satire"→subject, "Delivery Sharpness"→pacing, "Cleverness Quotient"→intellectual,
"Line Weight Consistency"→visual.

### 5. Prompt builders — pure functions, single output text

Each builder takes `(profile, options)` and returns a string. Views copy exactly that
string, so what is displayed is what is copied.

- **meta**: `"${focus}: ${base}"` when focus is non-empty (PRD §4.1), then the 20-dimension
  instruction list (name, explanation, value = 6th of 11, importance 1–100, example_value,
  values ordered least→most), then the context in a quoted block when provided.
- **text**: `Name: Value` joined by `", "` in current order.
- **json**: pretty-printed profile per PRD §7 with `latent_dimensions`.
- **grid**: X axis = chosen dimension, Y axis = chosen second dimension, 3 stops
  (0, middle, last) each; text prompt names all nine cells; JSON lists `base_config` and
  nine `{x,y,values}` cells.
- **variations**: the 11 values of the selected dimension in a markdown table, the
  instruction to vary only that dimension, the target text, and the fixed dimensions as
  JSON — matching the format the old app emitted so existing users' workflow is unchanged.
- **share**: README structure — heading, four numbered steps, `JSON Data:` + JSON, footer;
  link from `location.origin + pathname` when available (falls back to the GitHub Pages URL).

### 6. Variations middle column (requester chose this)

No invented prose. Each row shows the transformation directive *"Rewrite the target text
so `<dimension>` = `<value>`."* in the active language, the row is marked when it equals
the current value, and "Use this value" sets the dimension to that step. The full
11-step prompt is one copy button away.

### 7. i18n

`i18n.js` holds the active locale, reads/writes `localStorage.ldpb_lang`, sets
`document.documentElement.lang`, and exposes `t(key, params)` with `{count}` interpolation
and a visible `«key»` fallback so a missing translation is obvious rather than blank.
Dictionaries are plain nested objects with an identical key set (asserted by a test).
Dimension content, prompt bodies and JSON are *not* translated — they are user data.
On locale change the app rebuilds once and restores focus to the active tab button.

### 8. Accessibility implementation

- Tablist: buttons with `role="tab"`, `aria-selected`, `aria-controls`, roving `tabindex`;
  ArrowLeft/Right wrap, Home/End jump; panels `role="tabpanel"` + `aria-labelledby`,
  hidden via the `hidden` attribute.
- `<spectrum-slider>`: `<input type="range" min=0 max=len-1 step=1>` with
  `aria-label="<dimension> spectrum value"` and `aria-valuetext="<current value>"`,
  refreshed on input. Value chip is `aria-hidden` (the input already announces it).
- Importance: `<label for>` + number input, `min/max`, invalid input reverts on blur.
- Skip link is the first child of `<body>`; `main` has `id="main-content" tabindex="-1"`.
- One `aria-live="polite"` announcer plus `role="status"` toasts; errors use
  `role="alert"` for the JSON import message.
- Contrast: body text `#1E293B` on `#FBF9F6` (14.5:1), muted `#475569` (7.0:1), white on
  `#C2410C` buttons (5.2:1), white on `#0F766E` teal (5.5:1), borders `#E2E8F0` on white
  are decorative (cards also use shadow) while interactive borders use `#CBD5E1` and focus
  rings `#EA580C` (3.3:1 against canvas). Focus ring is 2px + 2px offset everywhere.

### 9. Visual language

Tokens copied from `stitch…/DESIGN.md`: canvas `#FBF9F6`, card `#FFFFFF`, subtle
`#F5F3EF`, border `#E2E8F0`, slate chrome `#0F172A`, text `#1E293B`, primary deep
`#C2410C`, primary bright `#EA580C`, teal `#0D9488`/deep `#0F766E`. Type: Plus Jakarta
Sans for headings (700/800), Inter for UI, JetBrains Mono for prompts and JSON, loaded
from Google Fonts with `display=swap` and a system fallback stack so the app still works
offline. Radii 8px cards / 16px panels / pills. Elevation: 1px border + the DESIGN.md
shadows. The orange banner strip and dark header come from `screen.png`.

### 10. Alternatives considered

| Alternative | Why not |
|-------------|---------|
| Keep the stitch mock and patch it | Re-render on every keystroke, 4 fake presets, no i18n wiring on real data, no tests. Patching costs more than replacing. |
| One `<latent-dimension-app>` with Shadow DOM | Style isolation is attractive, but Google-font and token inheritance across 9 shadow roots adds complexity for no user-visible gain; global CSS with a `.studio` scope is simpler and easier to audit. |
| Framework (React/Vue) | Contradicts PRD §2.1 and adds a build step for a 9-view app. |
| Name-keyed state | Duplicate names in the real data. Rejected after reading `dimensions.json`. |
| Single merged "output" textarea | PRD §4.4 requires separate tabs/views with separate copy actions; merged output also makes the JSON download ambiguous. |
| Deriving categories at render time | Would re-run on every keystroke and could disagree between views. Derived once at normalisation and stored on the dimension. |

## Risks

- **Rebuild boundaries**: one wrong `kind` (e.g. filter change emitting `value`) leaves
  stale cards. Mitigation: the store emits exactly one kind per mutation, and the app's
  handler is a small explicit switch; tested in the browser by filtering then dragging.
- **Category table accuracy**: keyword derivation is approximate; a dimension can land in
  a defensible but not ideal pill. Mitigation: data-supplied category wins; table is
  reviewable; test asserts the six example mappings and no empty categories.
- **Translation quality**: first-pass da/es/zh. Mitigation: short UI strings, key-parity
  test, and an explicit note in `RELEASE.md`.
- **Fonts offline**: fallback stack prevents layout breakage; noted in README.
- **Long presets**: 21 dimensions × 2 columns is a long page. Mitigation: sticky filter
  row inside the adjust view and search; no pagination (keeps state simple).

## Decision to Share

**Recommended:** the variations table shows a *rewrite instruction* per step plus a copy
button for the full prompt. **Alternative:** show a template sentence with the spectrum
value interpolated. The first keeps every claim in the UI true — you can copy the prompt,
run it, and get real text; the second looks more finished in a screenshot but invites the
reader to believe the app generated the sentence. Example from this change: with
"Sarcasm Intensity" and the BBC pigeon text, row 7 reads *"Rewrite the target text so
Sarcasm Intensity = 'Cutting'."* rather than a fabricated "Cutting" sentence. The
requester chose the instruction form (2026-11-15), and also chose keyword-derived
categories over an empty filter or a manual category editor.

## Next Action

Write `PLAN.md`: ordered increments with the check that proves each one, then implement
the shell, store and pure modules before any component markup.

Status: Approved
