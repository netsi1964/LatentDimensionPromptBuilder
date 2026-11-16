/**
 * Toast stack plus the polite live region.
 *
 * Toasts are visual only; this component also announces them, so a screen
 * reader hears a copy confirmation once, not twice.
 */
export class ToastNotification extends HTMLElement {
  connectedCallback() {
    this.innerHTML = `
      <div class="toast-stack" data-stack></div>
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
  }

  disconnectedCallback() {
    document.removeEventListener("ldpb:toast", this._onToast);
    document.removeEventListener("ldpb:announce", this._onAnnounce);
  }

  show(message, type = "success") {
    if (!message) return;
    const stack = this.querySelector("[data-stack]");
    if (!stack) return;

    const toast = document.createElement("div");
    toast.className = "toast";
    toast.dataset.type = type;

    const dot = document.createElement("span");
    dot.className = "toast__dot";
    dot.setAttribute("aria-hidden", "true");

    const text = document.createElement("span");
    text.textContent = message;

    toast.append(dot, text);
    stack.append(toast);

    while (stack.children.length > 4) stack.firstElementChild.remove();

    window.setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transform = "translateY(0.35rem)";
      window.setTimeout(() => toast.remove(), 200);
    }, 3400);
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

if (!customElements.get("toast-notification")) {
  customElements.define("toast-notification", ToastNotification);
}
