# REVIEW — LDPB Terracotta Studio rewrite

Phase: reflect · Inputs: `TEST.md` (approved), the code, and an independent read
of the PRD's requirements.

## Purpose

Look at the result as a reviewer rather than as the author: is it correct where
it is not tested, safe with untrusted JSON, accessible beyond the attributes I
remembered to add, and possible to maintain without the design conversation in
your head?

## Evidence

Methods used:

- Re-read `PRD.md` §4–§8 against the shipped DOM and prompt strings, requirement
  by requirement.
- Read every component for XSS paths: 16 `innerHTML` templates, each `${…}` in
  them checked for `escapeHtml` or a numeric/constant value.
- Grepped for `eval`, `new Function`, `console.log`, `TODO`, external requests and
  unresolved test-count claims.
- Ran the 64 Node tests and the 32-assertion browser protocol again after fixes.
- Measured the slider target size and the rendered track.
- Checked the shipped data through the normaliser (all 14 profiles, 280
  dimensions).

Findings that were actionable were recorded as defects, fixed in craft, and
re-verified:

| ID | Lens | Finding | State |
|----|------|---------|-------|
| MIND-001 | Correctness | `t()` used a string replacement with `replaceAll`, so `$&`/`$1` in a user value corrupted the message. | Fixed + test |
| MIND-002 | Correctness / UX | Keyword priority mislabelled shipped dimensions ("Character Stylization" → Subject, "Mood Contrast" → Visual). | Fixed + tests |
| MIND-003 | Accessibility | The spectrum slider's element box was 8 px tall; the visual thumb was 20 px but the pointer target was the box. | Fixed + browser check |
| MIND-004 | Acceptance criteria | SPEC criterion 6 requires an empty filter result to be *announced*; it was only shown. | Fixed + browser check |

## Decisions

### Correctness

- Prompt builders are pure and covered; the focus prefix is exactly
  `"<focus>: <base prompt>"` as PRD §4.1 requires.
- The store emits one change per mutation; an index identifies a dimension, which
  the duplicate "Nostalgic Tone" cards prove necessary.
- Import accepts three shapes and rejects unknown ones with a specific message;
  a successful import cannot leave the old cards on screen.
- Normalisation never mutates the source objects and never invents spectrum
  values.

### Security and privacy

- No user content leaves the browser. There is no fetch of user data, no
  analytics, no cookie, no upload. `localStorage` holds only `ldpb_lang`.
- Untrusted JSON is escaped at every interpolation; category values are
  whitelisted to five tokens; numeric fields are clamped; no `eval`, no
  `new Function`.
- External links use `rel="noopener noreferrer"`.
- The only third-party request is Google Fonts (see observations).

### Accessibility

Verified: skip link first in the DOM; one `aria-live="polite"` region; tablist
with roving tabindex, `aria-selected`, `aria-controls`, `aria-labelledby`, and
Arrow/Home/End keys; sliders with accessible names and `aria-valuetext`;
importance inputs with labels; errors with `role="alert"`; an empty search or
filter result announced through the live region; native `<dialog>` focus
handling; 24 px slider target; 4.5:1 text and 3:1 control-boundary contrast,
asserted from the tokens the UI uses; reduced-motion support.

Not verified here: real screen readers, Firefox/Safari, Lighthouse/Axe scores.

### Maintainability

- One responsibility per module; the store is the only writer of profile data;
  prompt strings come from one file, so a displayed prompt and a copied prompt
  cannot drift.
- Comments exist only where a constraint is non-obvious (duplicate names, change
  kinds, `$` replacement, contrast choices, target size).
- README, `js/README.md` and the artifacts describe the current structure; the
  old Tailwind CDN, `netsi-tab` components and `window.sample` bridge are gone.

### Non-blocking observations

1. **Tab strip wraps to two rows** at 1440 px in Danish. All nine tabs are
   visible and reachable; the alternative was a horizontally cut-off strip as in
   the mock. Accepted.
2. **Small SVG helpers are duplicated** in five components (`copyIcon`,
   `downloadIcon`). Ten lines each; extracting a shared module now would add an
   indirection without changing behaviour. Revisit when a third icon is needed.
3. **Two unused exports remain**: `debounce` in `js/utils.js` and `dictionary`
   in `js/i18n/i18n.js`. (`announce` is now used by the empty-result fix.) They
   are small, documented API surface; removing them is a tidy-up for the next
   change rather than a defect. *If the project prefers zero dead code, this is
   the first thing to delete.*
4. **Google Fonts is an external request.** It reveals the visitor's IP to
   Google and requires network access for the intended typeface. The fallback
   stack keeps the app usable offline. Self-hosting the three families is the
   next step if privacy is a priority.
5. **The variation radio is ~17 px** but is spaced far from other targets, which
   satisfies the WCAG 2.2 target-size spacing exception. The importance field is
   similar.
6. **One shipped dimension has 10 values** ("Cultural Specificity"). The slider
   adapts; padding it to 11 would fabricate data.
7. **Browser verification is a written protocol, not a repo script.** Documented
   in `TEST.md` so it can be repeated; automating it would require a browser
   dependency the project deliberately avoids.
8. **Translations are first-pass.** Key and placeholder parity is tested;
   native-speaker review is not.
9. **No CSP or security headers** because the app is static and hosted on GitHub
   Pages. There is no server to set them.

## Risks

- The two-row tab strip is the most visible deviation from the mock's single
  row; it is a deliberate accessibility trade-off.
- Category derivation remains a heuristic for names outside the table; names
  fall back to "Tone" and data-supplied categories always win.
- Without a browser in CI, a future CSS regression could pass `npm test`. The
  contrast test and the documented protocol limit, but do not remove, that gap.

## Next Action

Release: state what was achieved, what was verified, what was not, and the few
things worth remembering when the app is next changed.

Status: Approved
