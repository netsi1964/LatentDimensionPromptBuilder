import { store } from "../store.js";
import { t } from "../i18n/i18n.js";

let nextToastId = 0;

/**
 * Toast stack plus the polite live region.
 *
 * Each toast is a `popover="manual"` so it lives in the top layer instead of
 * fighting page z-index; it stays until its timer runs out or the user closes
 * it. The timer pauses while focus is inside the toast. Toasts are visual and
 * announced once through the live region, so a screen reader hears a copy
 * confirmation once, not twice.
 */
export class ToastNotification extends HTMLElement {
  connectedCallback() {
    this.innerHTML = `
      <div class="toast-stack" data-stack role="region" aria-label="${escapeAttr(t("toast.region"))}"></div>
      <div class="sr-only" role="status" aria-live="polite" aria-atomic="true" data-announcer></div>
    `;
    this._onToast = (event) => {
      const { message, type = "success" } = event.detail || {};
      this.show(message, type);
      this.announce(message);
    };
    this._onAnnounce = (event) => this.announce(event.detail?.message);
    document.addEventListener("ldpb:toast", this._onToast);
    document.addEventListener("ldpb:announce", this._onAnnounce);
    this._unsubscribe = store.subscribe((change) => {
      if (change.kind === "ui" && change.reason === "locale") {
        this.querySelector("[data-stack]")?.setAttribute(
          "aria-label",
          t("toast.region"),
        );
      }
    });
  }

  disconnectedCallback() {
    document.removeEventListener("ldpb:toast", this._onToast);
    document.removeEventListener("ldpb:announce", this._onAnnounce);
    this._unsubscribe?.();
  }

  show(message, type = "success") {
    if (!message) return;
    const stack = this.querySelector("[data-stack]");
    if (!stack) return;

    const id = `toast-${(nextToastId += 1)}`;
    const toast = document.createElement("div");
    toast.className = "toast";
    toast.id = id;
    toast.dataset.type = type;
    toast.setAttribute("popover", "manual");
    toast.style.setProperty("--toast-slot", String(stack.children.length));

    const dot = document.createElement("span");
    dot.className = "toast__dot";
    dot.setAttribute("aria-hidden", "true");

    const text = document.createElement("span");
    text.className = "toast__text";
    text.textContent = message;

    const close = document.createElement("button");
    close.type = "button";
    close.className = "toast__close";
    close.setAttribute("popovertarget", id);
    close.setAttribute("popovertargetaction", "hide");
    close.setAttribute("aria-label", t("common.dismiss"));
    close.textContent = "✕";

    toast.append(dot, text, close);
    stack.append(toast);

    const supportsPopover = typeof toast.showPopover === "function";
    if (supportsPopover) {
      try {
        toast.showPopover();
      } catch {
        /* ignore: an already-open popover is not an error here */
      }
      // Hiding the popover (timer or close button) fires `toggle`; clean up.
      toast.addEventListener("toggle", (event) => {
        if (event.newState === "closed") toast.remove();
      });
    }

    while (stack.children.length > 4) stack.firstElementChild.remove();

    let timer = null;
    const dismiss = () => {
      if (supportsPopover && toast.matches(":popover-open")) {
        toast.hidePopover();
        return;
      }
      toast.style.opacity = "0";
      toast.style.transform = "translateY(0.35rem)";
      window.setTimeout(() => toast.remove(), 200);
    };
    const schedule = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        // Do not pull a toast out from under a keyboard user.
        if (toast.contains(document.activeElement)) return;
        dismiss();
      }, 3400);
    };

    toast.addEventListener("focusin", () => window.clearTimeout(timer));
    toast.addEventListener("focusout", () => schedule());
    schedule();
  }

  announce(message) {
    if (!message) return;
    const region = this.querySelector("[data-announcer]");
    if (!region) return;
    // Clearing first makes an identical message announce again.
    region.textContent = "";
    window.setTimeout(() => {
      region.textContent = message;
    }, 30);
  }
}

function escapeAttr(value) {
  return String(value ?? "").replaceAll("&", "&amp;").replaceAll('"', "&quot;");
}

if (!customElements.get("toast-notification")) {
  customElements.define("toast-notification", ToastNotification);
}
