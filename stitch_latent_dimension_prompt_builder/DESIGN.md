---
name: Terracotta Studio
colors:
  surface: '#fbf9f6'
  surface-dim: '#dbdad7'
  surface-bright: '#fbf9f6'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f5f3f0'
  surface-container: '#efeeeb'
  surface-container-high: '#eae8e5'
  surface-container-highest: '#e4e2df'
  on-surface: '#1b1c1a'
  on-surface-variant: '#5a4138'
  inverse-surface: '#30312f'
  inverse-on-surface: '#f2f0ed'
  outline: '#8e7166'
  outline-variant: '#e2bfb2'
  surface-tint: '#a73a00'
  primary: '#a33900'
  on-primary: '#ffffff'
  primary-container: '#cc4900'
  on-primary-container: '#fffbff'
  inverse-primary: '#ffb599'
  secondary: '#006a61'
  on-secondary: '#ffffff'
  secondary-container: '#86f2e4'
  on-secondary-container: '#006f66'
  tertiary: '#545c72'
  on-tertiary: '#ffffff'
  tertiary-container: '#6c748b'
  on-tertiary-container: '#fefcff'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#ffdbce'
  primary-fixed-dim: '#ffb599'
  on-primary-fixed: '#370e00'
  on-primary-fixed-variant: '#7f2b00'
  secondary-fixed: '#89f5e7'
  secondary-fixed-dim: '#6bd8cb'
  on-secondary-fixed: '#00201d'
  on-secondary-fixed-variant: '#005049'
  tertiary-fixed: '#dae2fd'
  tertiary-fixed-dim: '#bec6e0'
  on-tertiary-fixed: '#131b2e'
  on-tertiary-fixed-variant: '#3f465c'
  background: '#fbf9f6'
  on-background: '#1b1c1a'
  surface-variant: '#e4e2df'
  terracotta-bright: '#F97316'
  terracotta-deep: '#C2410C'
  teal-vibrant: '#14B8A6'
  slate-surface: '#1E293B'
  surface-subtle: '#F1EFEA'
  border-subtle: '#E2E8F0'
typography:
  display:
    fontFamily: Plus Jakarta Sans
    fontSize: 48px
    fontWeight: '800'
    lineHeight: 56px
    letterSpacing: -0.03em
  display-mobile:
    fontFamily: Plus Jakarta Sans
    fontSize: 32px
    fontWeight: '800'
    lineHeight: 40px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 32px
    fontWeight: '700'
    lineHeight: 40px
    letterSpacing: -0.02em
  headline-lg-mobile:
    fontFamily: Plus Jakarta Sans
    fontSize: 24px
    fontWeight: '700'
    lineHeight: 32px
    letterSpacing: -0.01em
  headline-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
    letterSpacing: -0.01em
  headline-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 18px
    fontWeight: '600'
    lineHeight: 26px
  body-lg:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  body-sm:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '400'
    lineHeight: 16px
  label-lg:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '600'
    lineHeight: 20px
    letterSpacing: 0.01em
  label-md:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '600'
    lineHeight: 16px
    letterSpacing: 0.02em
  label-sm:
    fontFamily: Inter
    fontSize: 11px
    fontWeight: '700'
    lineHeight: 14px
    letterSpacing: 0.04em
  code:
    fontFamily: monospace
    fontSize: 13px
    fontWeight: '500'
    lineHeight: 18px
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  gutter: 1rem
  gutter-desktop: 1.5rem
  margin: 1rem
  margin-desktop: 2rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 1rem
  space-lg: 1.5rem
  space-xl: 2.5rem
---

## Brand & Style

This design system expresses a high-productivity, creative synthesis environment tailored for modern web builders, prompt architects, and engineers. Melding the pragmatic clarity of developer tooling with the warmth and creative energy of generative design, the visual language establishes confidence, speed, and creative flow.

The aesthetic direction is **Corporate / Modern infused with Tactile Precision**:
- Surfaces remain ultra-crisp, leveraging warm alabaster and bone foundations rather than sterile clinical whites.
- Visual cadence balances utilitarian high-density layouts (controls, toolbars, token badges) with expansive canvas space for exploration.
- Energetic terracotta primary accents convey deliberate action, execution, and warmth, grounded by obsidian slate navigation frames and precise emerald/teal status cues.

## Colors

The palette establishes distinct functional zones:

- **Primary (`#EA580C`)**: Reserved for key interactions, focal generation triggers, active selections, and brand signatures. Use the deeper shade (`#C2410C`) for active states and hover contexts requiring stringent WCAG AAA contrast ratios.
- **Secondary (`#0D9488` / `#14B8A6`)**: Deployed for variable tokens, dynamic parameter indicators, success confirmations, and prompt syntax highlighting.
- **Tertiary & Framing (`#0F172A` / `#1E293B`)**: Serves as the structural anchor for top-level navigation headers, terminal-style inspector panels, and dark-mode docked toolbars.
- **Neutrals (`#FAF8F5`, `#F1EFEA`, `#FFFFFF`)**: A multi-tiered, warm off-white architecture that softens visual fatigue during extended tool usage while maintaining high contrast against foreground elements.
- **Borders (`#E2E8F0`)**: Crisp, low-contrast boundaries designed to structure dense control matrices without visual clutter.

## Typography

The typography couples the modern, geometric energy of **Plus Jakarta Sans** for structural headers with the utilitarian, highly legible rhythm of **Inter** for UI surfaces, body copy, and dense data labels.

- Use **Plus Jakarta Sans** for page titles, modal headings, and feature cards to inject brand character and modern balance.
- Use **Inter** across all interactive elements, inspector fields, parameter adjustments, and prompt textareas.
- Set uppercase styling strictly to `label-sm` for badge tags, status pips, and category separators with explicit letter-spacing tracking.

## Layout & Spacing

The layout model utilizes a hybrid **fluid-panel grid** optimized for high-density tool interfaces:

- **Desktop (1024px+)**: A 12-column master canvas with responsive split-panes. Tool configurations and prompt builders use asymmetrical 4:8 or 3:6:3 column layouts. Gutters sit at `gutter-desktop` (24px) with outer canvas margin `margin-desktop` (32px).
- **Tablet (768px - 1023px)**: A 6-column reflow structure where inspectors collapse into sliding trays or tabbed sections.
- **Mobile (&lt;768px)**: A single-column vertical flow with full-width stacked cards, fixed bottom action bars, and sticky quick-access tool controls. Outer margin locks to `margin` (16px).
- Spacing follows a base 4px/8px modular cadence. Dense component interiors (chips, inputs) stay bounded by `space-xs` and `space-sm`, while section dividers leverage `space-lg` and `space-xl`.

## Elevation & Depth

Visual hierarchy uses a refined combination of **low-contrast outlines** and **ambient diffuse shadows**:

- **Ground (Canvas)**: `#FAF8F5` base plane. Zero elevation.
- **Level 1 (Cards & Workbenches)**: Solid `#FFFFFF` background bound by a 1px border of `#E2E8F0`. Layered with a featherweight shadow: `0 1px 3px 0 rgba(15, 23, 42, 0.04), 0 1px 2px -1px rgba(15, 23, 42, 0.02)`.
- **Level 2 (Hover States, Floating Toolbars & Dropdowns)**: Elevated with `0 4px 6px -1px rgba(15, 23, 42, 0.07), 0 2px 4px -2px rgba(15, 23, 42, 0.05)`, edged with a refined `#CBD5E1` border.
- **Level 3 (Modals, Overlays & Dragged Elements)**: Dramatic depth achieved via `0 20px 25px -5px rgba(15, 23, 42, 0.1), 0 8px 10px -6px rgba(15, 23, 42, 0.04)`.
- **Dark Chrome Bar**: Distinctive `#0F172A` global header featuring an internal subtle bottom border `#1E293B`, creating structural authority across the top boundary.

## Shapes

The design system adopts a balanced **Rounded (`2`)** geometric profile:

- Standard cards, interactive controls, inputs, and modular workbench panels use `rounded` (0.5rem / 8px).
- Larger modal containers, prompt generation viewports, and canvas containers scale up to `rounded-lg` (1rem / 16px).
- Status tags, categorical badges, quick-add tokens, and pill buttons explicitly break convention to use fully rounded pill geometries (`9999px`) to immediately communicate clickability and taxonomy.

## Components

### Buttons
- **Primary**: Solid `#EA580C` fill, `#FFFFFF` text, bold weight. Hover to `#C2410C`. Shadow: subtle ambient orange drop shadow `0 2px 4px rgba(234, 88, 12, 0.2)`. Focus: 2px offset with 2px ring in `#EA580C`.
- **Secondary / Ghost**: White or transparent background with 1px `#E2E8F0` border. Text `#0F172A`. Hover transitions to `#F1EFEA` background with crisp slate text.
- **Teal Action / Alternate**: Solid `#0D9488` with `#FFFFFF` text for test generation, prompt tokens, or variable injection.

### Chips & Badges
- Pill-shaped (`rounded-full`), `space-xs` vertical padding, `space-sm` horizontal padding.
- **Parameter Badges**: Pale teal background (`rgba(13, 148, 136, 0.1)`), `#0D9488` text, and subtle inner ring.
- **Terracotta Tags**: Pale terracotta background (`rgba(234, 88, 12, 0.1)`), `#C2410C` text.
- Removable chips feature an integrated cross icon with an accessible hit target.

### Cards & Workbenches
- Solid `#FFFFFF` fill resting upon `#FAF8F5` canvas.
- Crisp 1px `#E2E8F0` border, `rounded` corners.
- Segmented internal headers separated with a 1px `#F1EFEA` border. Internal padding: `space-md` to `space-lg`.

### Input Fields & Prompt Editors
- Text inputs and code areas feature `#FFFFFF` background, 1px `#E2E8F0` border, and text in `#0F172A`.
- Placeholder text in `#94A3B8`.
- Focus state: Border transitions to `#EA580C` with a 2px diffuse ring of `rgba(234, 88, 12, 0.15)`. No default browser outlines.

### Checkboxes & Radio Buttons
- 18px square (`rounded` 4px) or circle for radios.
- Inactive: `#FFFFFF` fill with 1.5px `#CBD5E1` border.
- Active: Solid `#EA580C` fill displaying a sharp `#FFFFFF` checkmark/indicator. Focus rings maintain high-contrast accessibility.

### Toolbars & Floating Dock
- Docked workspace toolbars feature either deep slate `#0F172A` styling with white high-contrast icons, or glass-frosted `#FFFFFF` with 1px `#E2E8F0` borders for lightweight contextual edits.