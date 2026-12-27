/**
 * Small helpers shared by the components.
 *
 * Everything here is safe to import in Node: DOM and browser APIs are only
 * touched inside functions that components call after mounting.
 */

/**
 * Escapes text for interpolation into an HTML template string.
 * Used for every value that comes from user or preset JSON.
 */
export function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function clamp(value, min, max) {
  const n = Number(value);
  if (!Number.isFinite(n)) return min;
  return Math.min(max, Math.max(min, n));
}

export function debounce(fn, wait = 150) {
  let timer = null;
  return function debounced(...args) {
    clearTimeout(timer);
    timer = setTimeout(() => fn.apply(this, args), wait);
  };
}

/** A filename-safe, readable slug. Keeps unicode letters. */
export function slugify(value) {
  return String(value ?? "latent-space")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60) || "latent-space";
}

/**
 * Copies text to the clipboard. Returns true on success.
 * Falls back to a temporary textarea when the async Clipboard API is missing
 * or denied (older Safari, non-secure origins such as a plain http server).
 */
export async function copyText(text) {
  if (typeof text !== "string" || text.length === 0) return false;

  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through to the legacy path */
  }

  try {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.top = "-1000px";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
}

/** Triggers a download of `text` as `filename`. */
export function downloadText(filename, text, type = "application/json") {
  const blob = new Blob([text], { type: `${type};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Shows a toast. The toast component listens for this event. */
export function toast(message, type = "success") {
  if (typeof document === "undefined") return;
  document.dispatchEvent(
    new CustomEvent("ldpb:toast", { detail: { message, type } }),
  );
}

/** Sends a message to the polite live region. */
export function announce(message) {
  if (typeof document === "undefined") return;
  document.dispatchEvent(
    new CustomEvent("ldpb:announce", { detail: { message } }),
  );
}



const CHECK_ICON =
  '<svg class="btn__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.3 4.3L19 7"/></svg>';
const CROSS_ICON =
  '<svg class="btn__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';

/**
 * Copy feedback on the button itself (copy-button guidance): swap the icon for
 * a check or cross, mark the button with data-copied, restore after 1.6 s.
 * Repeat clicks restart the timer instead of stacking it, and the button is
 * never disabled — copying is idempotent and disabling would drop focus.
 */
export function flashCopied(button, ok = true) {
  if (!button) return;
  const icon = button.querySelector(".btn__icon");
  if (icon && !button._copyIconHtml) button._copyIconHtml = icon.outerHTML;
  window.clearTimeout(button._copiedTimer);
  button.dataset.copied = ok ? "true" : "false";
  const current = button.querySelector(".btn__icon");
  if (current) current.outerHTML = ok ? CHECK_ICON : CROSS_ICON;
  button._copiedTimer = window.setTimeout(() => {
    delete button.dataset.copied;
    const node = button.querySelector(".btn__icon");
    if (node && button._copyIconHtml) node.outerHTML = button._copyIconHtml;
  }, 1600);
}
