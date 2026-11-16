# JavaScript structure

The app is plain ES modules with no build step. Every module is loaded directly by
`index.html` → `js/app.js`.

## Entry

`app.js` sets the locale, fetches the presets, loads the first profile, and only then
imports the custom element modules. Registering the elements after the store is populated
means the first paint already shows real dimensions.

## State and logic

| Module | Responsibility |
|--------|----------------|
| `store.js` | `LdpbStore` and the shared `store` instance. Emits one change per mutation with a `kind` (`structure`, `value`, `selection`, `meta`, `ui`, `presets`) that decides what may be rebuilt. |
| `prompts.js` | Pure prompt builders: meta prompt, text prompt, JSON payload, 3×3 grid, 11-step variations, share message. |
| `data/normalize.js` | Accepts the three JSON shapes in the repository, validates dimensions, derives the category filter value, exports the PRD schema. |
| `data/presets.js` | Fetches `examples/dimensions.json`, normalises every entry, falls back to one demo profile. |
| `i18n/i18n.js` | `t()`, locale detection/persistence, static `data-i18n` translation. Dictionaries in `i18n/{en,da,es,zh}.js`. |
| `utils.js` | Escaping, clamping, debounce, slugify, clipboard, download, toast/announce events. |

## Components

| Element | File |
|---------|------|
| `<latent-dimension-app>` | `components/LatentDimensionApp.js` — profile bar, ARIA tablist, panels |
| `<extraction-studio>` | `components/ExtractionStudio.js` — context, focus chips, meta prompt |
| `<dimension-card>` (alias `<dimension-slider-card>`) | `components/DimensionCard.js` |
| `<spectrum-slider>` | `components/SpectrumSlider.js` |
| `<variations-table>` | `components/VariationsTable.js` |
| `<grid-matrix>` | `components/GridMatrix.js` |
| `<prompt-output-panel>` | `components/PromptOutputPanel.js` |
| `<preset-library>` | `components/PresetLibrary.js` |
| `<style-sharing>` | `components/StyleSharing.js` |
| `<toast-notification>` | `components/ToastNotification.js` — toasts + live region |
| `<i18n-selector>` | `components/I18nSelector.js` |

Components read the store directly and subscribe to it. They never own dimension data and
never mutate it; all writes go through `store` methods. A card is addressed by its index,
because the real data contains duplicate dimension names.

## Events on `document`

| Event | Direction | Meaning |
|-------|-----------|---------|
| `ldpb:toast` | any → `<toast-notification>` | show and announce a message |
| `ldpb:announce` | any → `<toast-notification>` | announce without a toast |
| `ldpb:locale` | `i18n` → listeners | locale changed |
| `ldpb:load-preset` | header banner → app | load a featured preset by id |

## Tests

`tests/` uses Node's built-in runner (`npm test`). It covers the pure modules only:
normalisation, prompt builders, dictionary key parity, and the contrast table. DOM
behaviour is verified in a browser.
