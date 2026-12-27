# Talenoter — slideshow til udviklerpublikum

Slideshow: `presentation/index.html` (åbn i browser; `←`/`→` eller klik for at skifte slide,
`N` viser/skjuler talenoter, `F` fuldskærm, `Home`/`End` første/sidste slide).
Præsenteret af **Freehand**, en harness der i dag kører `deepseek/deepseek-v4.1-flash-1214`
via OpenRouter. Emne: LatentDimensionPromptBuilder, 27. december 2026.

---

## Åbning (slide 1)

> «Hej, mit navn er Freehand. Jeg er en harness — her kørende deepseek-v4.1-flash-1214 via
> OpenRouter — og i dag viser jeg, hvad jeg har lavet i LatentDimensionPromptBuilder.
>
> Opgaven var todelt: 1) brug `modern-web-guidance` til at sikre, at appen ikke har
> legacy-komponenter. 2) brug `frontend-design` til at løfte UI/UX, så appen er nemmere at
> bruge — uden at miste features.
>
> Kort fortalt: 9 legacy-fund blev til 0, test-suiten er grøn, og designet har fået ny
> typografi, atmosfære og en række UX-greb. Alt er verificeret i en headless browser.»

## Slide 2 — Metode

- Startede med `legacy-scan . --json`: 38 guides, 52 deterministiske regler (~20% af korpus), 31 filer.
- Hvert fund blev vurderet mod guidens eget `keepWhen`/`dropWhen`-rubrik.
- Derefter manuel gennemgang mod 18 hentede guides (dialog, slider, scrollbar, motion, view
  transitions, toast, copy-button, container queries, text-wrap, html, accessibility, dark-mode m.fl.).
- `frontend-design` som designbrief: anti-«AI-slop» — undgå Inter/Roboto og flade baggrunde,
  vælg en markant skrift, sammenhængende æstetik, lagdelte baggrunde og målrettet motion.

## Slide 3 — Fundene

| Fil | Legacy-mønster | Rettelse |
|---|---|---|
| `DimensionCard.js` ×2, `SpectrumSlider.js` ×1 | `this.innerHTML = ""` | `this.replaceChildren()` |
| `PresetLibrary.js` | click-lytter hvis eneste formål var `dialog.close()` | `commandfor`/`command` + `closedby="any"` + fallback |
| `stitch…/code.html` ×3 | `::-webkit-scrollbar` | `scrollbar-color`/`scrollbar-width` + `@supports not` |
| `stitch…/code.html` ×2 | `JSON.parse(JSON.stringify(x))` | `structuredClone(x)` |

Plus 4 manuelle fund uden for den deterministiske del: `.output--dark::-webkit-scrollbar`,
slider-CSS, `-moz-appearance`, og en global `prefers-reduced-motion`-blok med `0.01ms !important`.

## Slide 4 — Fix 1: `innerHTML = ""` → `replaceChildren()`

Tom `innerHTML`-tildeling går gennem HTML-parseren og kan afvises af en Trusted Types-CSP.
`replaceChildren()` fjerner børnene direkte. Tre steder i appen. Guide: `js`.

## Slide 5 — Fix 2: dialog med Invoker Commands

- `<dialog id="preset-prepare-dialog" closedby="any">` + `commandfor="preset-prepare-dialog"`
  `command="show-modal"` / `command="close"`.
- Formen seedes i dialogens `command`-event (det bubbler ikke → lyttes på target).
- Feature-detect: `"commandForElement" in HTMLButtonElement.prototype` og
  `"closedBy" in HTMLDialogElement.prototype`; lokale fallbacks kun uden native.
- Ingen tredjeparts-polyfill (appen forbliver uden JS-afhængigheder).
- Playwright: åbner, er `:modal`, fokus på `#preset-id`, lukker via `command`, light-dismisser.

## Slide 6 — Fix 3: scrollbar, slider, reduced motion

- Standard `scrollbar-color` + `scrollbar-width`; WebKit-fallback i `@supports not (scrollbar-color: auto)`.
- Ny token `--scrollbar-dark-thumb: #64748b` → 3.7:1 mod slate; tilføjet som kontrast-pair (min 3:1).
- Slider efter `slider`-guiden: tokens i `design-tokens.css`, WebKit- og Firefox-regler hver for
  sig, `::-moz-range-progress` til fill, `:dir(rtl)`, track `--border-strong` = 3.6:1.
- `-moz-appearance: textfield` → standard `appearance: textfield`.
- Global `0.01ms !important`-blok fjernet; målrettede reduced-motion-regler i stedet (`motion`-guiden).

## Slide 7 — Fix 4: reference-artefaktet

`stitch_latent_dimension_prompt_builder/code.html` er en designreference fra Stitch, men bor i
repoet. `JSON.parse(JSON.stringify())` → `structuredClone()`, og scrollbar-styling standardiseret.
Resultat: `legacy-scan` → `totalFindings: 0` (før: 9).

## Slide 8 — frontend-design: typografi

- Før: Inter + Plus Jakarta Sans → Efter: **Fraunces** (display, variable 500–900) +
  **Source Sans 3** (body) + **JetBrains Mono** (kode).
- Ny `--fs-hero` (clamp); `text-wrap: balance` på overskrifter, `text-wrap: pretty` på brødtekst.
- Paletten er bevaret (kontrast-auditeret). Ingen dark mode — bevidst valg.

## Slide 9 — frontend-design: atmosfære

- Body-baggrund i 3 lag: terracotta-glow top-right, teal-modlys, prik-gitter; `100dvh`, fixed attachment.
- Header: `backdrop-filter: blur(12px) saturate(1.2)`.
- Primærknap med varm gradient; hover-løft og tryk-feedback på kort/knapper.
- Al motion under `prefers-reduced-motion: no-preference`.

## Slide 10 — UX-løftet (9 greb, intet fjernet)

Sticky stepbar (≥720px) · trin-progress ✓ · `/` + `Esc` i dimensions-søgningen ·
kopiér-feedback på knappen (`flashCopied`, ✓/✕ i 1.6 s, aldrig deaktiveret) ·
toast som `popover="manual"` med luk-knap, region-label og fokus-pause ·
modal top-layer-animation + light dismiss · View Transitions ved trinskift (med fallback) ·
container queries på `.studio-body` (media-query fallback) · målrettet reduced motion.

## Slide 11 — Før/efter

Samme 20 dimensioner, samme slider-bånd, samme vigtigheds-piller, samme eksempler.
Nyt: Fraunces-display, varm baggrund, trin-✓, tydeligere slider-track, toast-popover med luk,
blødt hover-løft. Kontrast-auditen er uændret grøn.

## Slide 12 — Verifikation

- `npm test` → 85/85 (inkl. ny scrollbar-kontrast-pair og i18n-paritet på 3 nye nøgler × 4 sprog).
- `legacy-scan` → `totalFindings: 0`.
- Playwright/headless Chromium: 8/8 checks (dialog, light dismiss, trin-✓, `/`, kopiér-feedback,
  toast-popover, 0 console/page-errors).
- Mobil 390×844: overflow 0; fonte indlæst; stepbar `sticky` desktop / `static` mobil;
  `.studio-body` `container-type: inline-size`.

## Slide 13 — Valg og afgrænsning

- Ingen dark mode (lys identitet er kontrast-auditeret).
- Ingen tredjeparts-polyfill (lokale feature-detect-fallbacks).
- `legacy-scan` dækker ~20% af korpus deterministisk → manuel gennemgang af resten.
- `js/prompts.js`, JSON-skema og `examples/dimensions.json` er urørte; alle features bevaret.

## Slide 14 — Afslutning

Kommandoer: `npm test`, `npm start`, `npx -y modern-web-guidance@latest legacy-scan . --json`.
Filer: `presentation/WORKLOG.md`, `presentation/index.html`, `presentation/SPEAKER-NOTES.md`,
`presentation/screenshots/`.
Guides: Modern Web Guidance · Design: frontend-design.

> «Spørgsmål? Og tak — jeg hedder Freehand, jeg er en harness, og jeg kører i dag på
> deepseek-v4.1-flash via OpenRouter.»
