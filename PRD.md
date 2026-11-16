# Product Requirements Document (PRD)

**Project:** Latent Dimension Prompt Builder (LDPB) — Modernization & Facelift  
**Author:** Sten Hougaard (netsi.dk) / Design & Architecture Specification  
**Target Repository:** `https://github.com/netsi1964/LatentDimensionPromptBuilder`  
**Status:** Ready for Implementation  
**Audience:** LLM Code Agent & Frontend Engineers with full access to repository code  

---

## 1. Executive Summary & Vision

### 1.1 Purpose
The **Latent Dimension Prompt Builder (LDPB)** is an AI prompt engineering and latent space exploration utility. Just as human perception identifies core features (height, facial structure, mood), Large Language Models (LLMs) encode and evaluate content across multidimensional latent spaces. LDPB extracts the 20 most defining semantic dimensions of any context (text, style, image reference) and allows practitioners to inspect, calibrate, and transfer this semantic essence into generative prompts.

### 1.2 Motivation for Redesign
The original prototype successfully validated the concept but suffered from:
- A rudimentary aesthetic that underrepresented its conceptual sophistication.
- Monolithic HTML/CSS/JS without modular web components.
- Lack of internationalization (i18n), limiting global utility.
- Limited accessibility (a11y/WCAG) features.
- Fragmented workflows between extraction, fine-tuning, and prompt generation.

### 1.3 Target State
Transform LDPB into a high-utility, modern, and inviting **AI Latent Vector Studio** built on clean **Vanilla JS Web Components (Custom Elements)**, complete **WCAG AA/AAA accessibility**, robust **i18n (da, en [default], es, zh)**, and a warm visual design language aligned with `netsi.dk` (Terracotta Studio palette).

---

## 2. Architecture & Technical Constraints

### 2.1 Technology Stack
- **Architecture:** Zero-framework, zero-build-step dependency (or lightweight Vite/Rollup if required for bundling; native ES modules preferred).
- **Core Abstraction:** **Vanilla JS Custom Elements (Web Components)** (`<latent-dimension-app>`, `<dimension-slider-card>`, `<prompt-output-panel>`, `<i18n-selector>`, etc.).
- **Styling:** Modern CSS (CSS custom properties, CSS Grid, Flexbox, container queries, `:focus-visible`). Tailwind CSS or native CSS custom properties adhering to the terracotta design tokens.
- **State Management:** Reactive Custom Event bus / Observable store pattern in pure vanilla JS (`LDPBStore`).
- **Data Formats:** Strict compliance with existing `latent_dimensions` JSON schema.

### 2.2 Repository File Structure Expectations
```
/
├── index.html                 # Semantic entry point with web component mounts
├── css/
│   ├── design-tokens.css      # CSS variables (Terracotta, neutrals, typography)
│   ├── base.css               # Reset, typography, accessibility helpers
│   └── components.css         # Web component styles (if not encapsulated in Shadow DOM)
├── js/
│   ├── app.js                 # App initialization & entry point
│   ├── store.js               # Reactive state store & event dispatcher
│   ├── i18n/
│   │   ├── i18n.js            # Translation engine & locale state
│   │   ├── en.js              # English (Default)
│   │   ├── da.js              # Danish
│   │   ├── es.js              # Spanish
│   │   └── zh.js              # Chinese (Simplified)
│   ├── components/
│   │   ├── LatentDimensionApp.js
│   │   ├── DimensionCard.js
│   │   ├── SpectrumSlider.js
│   │   ├── VariationsTable.js
│   │   ├── PromptOutputPanel.js
│   │   └── ToastNotification.js
│   └── data/
│       └── presets.js         # Built-in presets (John Cleese, Skagen Painters, Cartoon, etc.)
└── examples/                  # Existing reference images and assets
```

---

## 3. Design System & Visual Guidelines (netsi.dk Inspiration)

### 3.1 Color Tokens
- **Primary Brand / Accent:** `#EA580C` (Terracotta Orange), hover `#C2410C`, active `#9A3412`
- **Secondary Accent:** `#F97316` (Warm Tangerine) / `#FDBA74` (Subtle Orange)
- **Neutral Dark (Text & Shells):** `#0F172A` (Slate 900), `#1E293B` (Slate 800), `#334155` (Slate 700)
- **Neutral Light (Surfaces):** `#FBF9F6` (Warm Canvas), `#FFFFFF` (Pure Card Surface), `#F3F0EA` (Subtle inset)
- **Borders & Dividers:** `#E2E8F0` / `#E5E7EB` with 1px precision
- **Semantic Badges:** Warm amber (`#FEF3C7`/`#D97706`), calm emerald (`#ECFDF5`/`#059669`), tech indigo (`#EEF2FF`/`#4F46E5`)

### 3.2 Typography & Spacing
- **Display & Headings:** `Plus Jakarta Sans`, sans-serif (weights 600, 700, 800)
- **Body & Controls:** `Plus Jakarta Sans` or `Inter`, system fallback
- **Data, Prompts & JSON:** `JetBrains Mono`, `Fira Code`, monospace
- **Border Radius:** `8px` (`0.5rem`) for cards, buttons, and inputs; `9999px` for pill tags.

---

## 4. Functional Specifications & Workflows

### 4.1 Feature 1: Context Input & Extraction Studio (Meta-Prompt Workflow)
- **Context Input Field:** Multi-line text input supporting raw text, excerpts, quotes, or image description prompts.
- **Focus Modifier Field ("Focus on parts"):**
  - Dedicated input or preset selector allowing the user to specify extraction intent (e.g., `Focus on the style of the humor`, `Focus on brush strokes and lighting`).
  - Automatically prepends to the meta-prompt: `"${focusModifier}: ${basePrompt}"`.
- **Meta-Prompt Generator ("Prompt for LLM"):**
  - Generates the exact 20-dimension system extraction prompt for LLMs (Claude, GPT-4, Gemini).
  - Includes instructions for 11 discrete spectrum values (`values` array of 11 items), importance (1–100), category `value` (the 6th/median item by default), explanation, and quoted `example_value`.
  - One-click copy with toast notification (`"Copied Prompt for LLM to clipboard"`).

### 4.2 Feature 2: Latent Dimension Calibration ("Adjust Dimensions")
- **Active Latent Space Overview:**
  - Displays loaded profile name, category tags (e.g. `Satire & Comedy`), total dimensions count, and brief quote/summary.
  - Quick action toolbar: `Copy Text Prompt`, `Share Style`, `Load / Export JSON`, `Preset Selector`.
- **Search & Category Filtering:**
  - Fast client-side search input targeting dimension names and explanations.
  - Category filter pills: `All`, `Tone`, `Intellectual`, `Subject / Authority`, `Pacing / Rhythm`, `Visual / Form`.
- **Dimension Card Architecture (`<dimension-card>`):**
  - **Header:** Dimension name, category badge, and active variation selector radio button (`name="selected_variation"`).
  - **Importance Score Input:** Number input (`1-100`) synced bidirectionally with a visual indicator or slider.
  - **Spectrum Slider (`<spectrum-slider>`):**
    - 11 discrete stops corresponding to the `values` array.
    - Labels for Min (stop 0), Default/Center (stop 5), and Extreme Max (stop 10).
    - Active stop bubble displaying current textual value (e.g., `Moderate Sarcasm`).
  - **Contextual Evidence / Example Value:** Blockquote showing verbatim proof from the input (e.g., `"people couldn't figure out which side of the stamp to spit on"`).

### 4.3 Feature 3: Variations Generator ("Text Variations")
- Inspired by the John Cleese news-reinterpretation benchmark in the repository.
- Takes the **active radio-selected dimension** (e.g., `Sarcasm Intensity`).
- Renders an interactive 11-row comparison table showing how the semantic spectrum transforms a sample sentence or context:
  - Columns: **Spectrum Level** (e.g., *Sincere, Light, Playful, Dry, Wry, Moderate Sarcasm, Cutting, Bitter, Scornful, Cruel, Venomous*) | **Generated Transformation / Output Example**.
- Context test area allowing the user to supply target content (e.g., BBC pigeon article) and copy formatted prompt variations.

### 4.4 Feature 4: Prompt Formats & Export Matrix
The user can access generated prompts in tabs/views:
1. **Prompt for LLM:** The extraction instruction template.
2. **Text Prompt:** Flattened comma-separated semantic descriptor string (`"Line Weight: Strong, Saturation: Soft..."`).
3. **Text / JSON Payload:** Pretty-printed JSON object with copy button and download as `.json`.
4. **3x3 Grid Text/JSON Prompt:** Matrix prompt format formatted specifically for image diffusion models or multi-prompt comparative LLM runs.
5. **Style Sharing ("🔗 Share Style"):**
   - Generates the complete standardized share text as specified in the README (instructions + embedded JSON + link).
   - One-click copy with toast confirmation.

### 4.5 Feature 5: Preset Library ("Examples")
- Pre-bundled profiles loaded from `presets.js`:
  1. **John Cleese Humor (Satire & Wit)** (Comedy / Text)
  2. **Skagensmalernes Artistic Style** (Art / Lighting / Danish Impressionism)
  3. **Cartoon Style (Talk)** (Vector / Character Illustration)
  4. **Photoshop Color & Mood Manipulation** (Photography)
- Clicking a preset immediately populates the store, updates all sliders, and recomputes all prompt tabs.

---

## 5. Accessibility (a11y) & WCAG Compliance

The modernized application must meet **WCAG 2.1 Level AA** standards:
1. **ARIA Tablist Architecture:**
   - Tabs container uses `role="tablist"` with `aria-label="Prompt views"`.
   - Each tab uses `role="tab"`, `aria-selected="true|false"`, `aria-controls="panel-{id}"`, `tabindex="0|-1"`.
   - Panels use `role="tabpanel"`, `id="panel-{id}"`, `aria-labelledby="tab-{id}"`.
   - Full keyboard navigation: Left/Right arrows cycle tabs, `Home` jumps to first tab, `End` jumps to last tab.
2. **Interactive Controls & Inputs:**
   - Sliders use `<input type="range" min="0" max="10" step="1">` with descriptive `aria-label` (e.g., `aria-label="Sarcasm Intensity spectrum value"`).
   - Importance fields paired with explicit `<label for="...">`.
3. **Skip-to-Content Link:** Hidden link as first DOM child (`.sr-only:focus`) allowing keyboard users to bypass navigation.
4. **Live Announcer (`aria-live="polite"`):**
   - Screen-reader notifications for async actions: preset loaded, JSON imported, text copied to clipboard.
5. **Color Contrast:** All text must exceed 4.5:1 contrast ratio against container backgrounds; UI elements and borders must exceed 3:1.

---

## 6. Internationalization (i18n)

### 6.1 Supported Locales
- `en` (English) — **Default**
- `da` (Danish)
- `es` (Spanish)
- `zh` (Chinese - Simplified)

### 6.2 Implementation Strategy
- Vanilla JS dictionary mapping nested translation keys (e.g., `i18n.t('tabs.adjustDimensions')`).
- Persistent locale selection stored in `localStorage.getItem('ldpb_lang')`.
- HTML `<html lang="en">` attribute updated dynamically upon locale switch.
- Dynamic DOM updating via `data-i18n="key"` attribute or reactive web component attributes.

---

## 7. Data Models & JSON Schema

All import/export payloads must adhere to the schema below:

```json
{
  "title": "Optional Profile Title",
  "category": "Comedy | Art | Photography | General",
  "focus_instruction": "Focus on the style of the humor",
  "latent_dimensions": [
    {
      "name": "Sarcasm Intensity",
      "explanation": "The harshness or bite of the sarcastic tone",
      "value": "Moderate Sarcasm",
      "importance": 73,
      "example_value": "\"people couldn't figure out which side of the stamp to spit on\"",
      "values": [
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
        "Venomous"
      ]
    }
  ]
}
```

---

## 8. Definition of Done (DoD) & Acceptance Criteria

1. **Design Parity:** Matches the visual elegance, layout density, and typography of the canvas prototypes (`Latent Dimension Prompt Builder - Smart Studio`).
2. **Component Integrity:** Core elements encapsulate logic in reusable Vanilla JS Web Components without runtime framework overhead.
3. **i18n Completeness:** Switching between `en`, `da`, `es`, and `zh` instantly updates all UI strings and labels.
4. **a11y Validation:** Pass zero-violation check on Axe-core / Lighthouse a11y score $\ge 95$.
5. **Feature Completeness:**
   - Meta-prompt extraction builder works with custom focus inputs.
   - All 20 dimension sliders update live values and reflect in JSON/text outputs.
   - Text variations tab displays the 11-step spectrum for the selected dimension.
   - JSON load, copy, and share functionalities execute reliably with toast feedback.
   - Presets load flawlessly.
6. **Credits & Attribution:** Header and footer properly acknowledge Sten Hougaard (`netsi.dk`), MIT License, and the core philosophy: *"Because to an LLM, everything is just data."*
