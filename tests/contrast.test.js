import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const tokenCss = readFileSync(
  new URL("../css/design-tokens.css", import.meta.url),
  "utf8",
);

const tokens = Object.fromEntries(
  [...tokenCss.matchAll(/--([\w-]+):\s*(#[0-9a-fA-F]{6})\s*;/g)].map((match) => [
    match[1],
    match[2],
  ]),
);

const declaredTokens = new Set(
  [...tokenCss.matchAll(/--([\w-]+)\s*:/g)].map((match) => match[1]),
);

function channels(hex) {
  const value = hex.replace("#", "");
  return [0, 2, 4].map((offset) => parseInt(value.slice(offset, offset + 2), 16) / 255);
}

function luminance(hex) {
  const [r, g, b] = channels(hex).map((channel) =>
    channel <= 0.04045
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(foreground, background) {
  const a = luminance(foreground);
  const b = luminance(background);
  const lighter = Math.max(a, b);
  const darker = Math.min(a, b);
  return (lighter + 0.05) / (darker + 0.05);
}

function pair(name, foreground, background, minimum) {
  return { name, foreground, background, minimum };
}

/**
 * Text pairs must reach 4.5:1 (WCAG 1.4.3 AA), non-text UI pairs 3:1 (1.4.11).
 * Every background below is a surface that the paired text actually sits on.
 */
const PAIRS = [
  pair("body text on canvas", "text", "canvas", 4.5),
  pair("body text on card", "text", "surface", 4.5),
  pair("body text on subtle", "text", "surface-subtle", 4.5),
  pair("strong text on card", "text-strong", "surface", 4.5),
  pair("muted text on canvas", "text-muted", "canvas", 4.5),
  pair("muted text on card", "text-muted", "surface", 4.5),
  pair("muted text on subtle", "text-muted", "surface-subtle", 4.5),
  pair("muted text on inset", "text-muted", "surface-inset", 4.5),
  pair("link on card", "primary", "surface", 4.5),
  pair("link on canvas", "primary", "canvas", 4.5),
  pair("button text on primary", "on-solid", "primary", 4.5),
  pair("button text on primary hover", "on-solid", "primary-hover", 4.5),
  pair("button text on teal", "on-solid", "teal-strong", 4.5),
  pair("button text on teal deep", "on-solid", "teal-deep", 4.5),
  pair("light text on slate", "text-inverse", "surface-slate", 4.5),
  pair("scrollbar thumb on slate", "scrollbar-dark-thumb", "surface-slate", 3),
  pair("light muted text on slate", "text-inverse-muted", "surface-slate", 4.5),
  pair("output text on slate", "output-dark-text", "surface-slate", 4.5),
  pair("footer legal on slate", "text-on-soft", "surface-slate", 4.5),
  pair("primary ink on soft orange", "primary-ink", "primary-soft", 4.5),
  pair("primary ink on card", "primary-ink", "surface", 4.5),
  pair("teal ink on teal soft", "teal-ink", "teal-soft", 4.5),
  pair("amber ink on amber soft", "amber-ink", "amber-soft", 4.5),
  pair("danger ink on danger soft", "danger-ink", "danger-soft", 4.5),
  pair("white on toast error", "on-solid", "danger-deep", 4.5),
  pair("error dot on toast error", "danger-soft-text", "danger-deep", 4.5),
  pair("banner label on banner start", "banner-soft-text", "primary", 4.5),
  pair("banner label on banner middle", "banner-soft-text", "banner-mid", 4.5),
  pair("banner label on banner end", "banner-soft-text", "banner-end", 4.5),
  pair("selection text", "selection-ink", "selection-bg", 4.5),

  pair("focus ring on canvas", "focus-ring", "canvas", 3),
  pair("focus ring on card", "focus-ring", "surface", 3),
  pair("focus ring on orange soft", "focus-ring", "primary-soft", 3),
  pair("focus ring on slate", "focus-ring-on-dark", "surface-slate", 3),
  pair("control border on card", "border-strong", "surface", 3),
  pair("control border on canvas", "border-strong", "canvas", 3),
  pair("control border on subtle", "border-strong", "surface-subtle", 3),
  pair("slider fill on card", "primary-bright", "surface", 3),
  pair("slider fill on canvas", "primary-bright", "canvas", 3),
];

test("every colour token referenced in CSS is declared once", () => {
  for (const file of ["../css/base.css", "../css/components.css"]) {
    const css = readFileSync(new URL(file, import.meta.url), "utf8");
    const used = new Set(
      [...css.matchAll(/var\(--([\w-]+)/g)].map((match) => match[1]),
    );
    for (const name of used) {
      if (name === "pct") continue; // set inline by the slider
      assert.ok(declaredTokens.has(name), `${file} uses undeclared --${name}`);
    }
  }
});

test("the design tokens keep WCAG AA contrast", () => {
  const failures = [];

  for (const { name, foreground, background, minimum } of PAIRS) {
    assert.ok(tokens[foreground], `missing token --${foreground}`);
    assert.ok(tokens[background], `missing token --${background}`);
    const ratio = contrast(tokens[foreground], tokens[background]);
    if (ratio < minimum) {
      failures.push(
        `${name}: ${tokens[foreground]} on ${tokens[background]} = ${ratio.toFixed(2)} < ${minimum}`,
      );
    }
  }

  assert.deepEqual(failures, [], failures.join("\n"));
});

test("the primary button colour is darker than the decorative orange", () => {
  // White text on #EA580C is 3.56:1; the button fill therefore uses #C2410C.
  assert.ok(
    contrast(tokens["on-solid"], tokens.primary) >= 4.5,
    "primary button must carry readable white text",
  );
  assert.ok(
    contrast(tokens["on-solid"], tokens["primary-bright"]) < 4.5,
    "documenting why primary-bright is not used behind small text",
  );
});
