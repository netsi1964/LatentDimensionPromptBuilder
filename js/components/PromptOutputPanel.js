import { store } from "../store.js";
import { t } from "../i18n/i18n.js";
import { buildJsonPayload, buildTextPrompt } from "../prompts.js";
import { copyText, downloadText, escapeHtml, flashCopied, slugify, toast } from "../utils.js";

const BUILDERS = {
  text: () => buildTextPrompt(store.profile),
  json: () => buildJsonPayload(store.profile),
};

/**
 * One read-only output view with a copy action (and, for JSON, a download).
 * The displayed text and the copied text are the same string.
 */
export class PromptOutputPanel extends HTMLElement {
  connectedCallback() {
    this._view = this.getAttribute("view") || "text";
    this._text = "";
    this.render();
    this._unsubscribe = store.subscribe((change) => {
      if (
        change.kind === "value" ||
        change.kind === "meta" ||
        change.kind === "selection" ||
        change.kind === "structure" ||
        (change.kind === "ui" && change.reason === "locale")
      ) {
        if (change.kind === "structure" && change.reason === "filter") return;
        this.update();
      }
    });
  }

  disconnectedCallback() {
    this._unsubscribe?.();
  }

  build() {
    return BUILDERS[this._view] ? BUILDERS[this._view]() : "";
  }

  render() {
    const title = t(`views.${this._view}.title`);
    const subtitle = t(`views.${this._view}.subtitle`);
    const canDownload = this.hasAttribute("download");

    this.innerHTML = `
      <div class="view-head">
        <div>
          <h2 class="view-title">${escapeHtml(title)}</h2>
          <p class="view-subtitle">${escapeHtml(subtitle)}</p>
        </div>
        <div class="view-actions">
          <button type="button" class="btn btn--primary" data-copy>
            ${copyIcon()}<span>${escapeHtml(t("common.copy"))}</span>
          </button>
          ${
            canDownload
              ? `<button type="button" class="btn" data-download>${downloadIcon()}<span>${escapeHtml(t("common.download"))}</span></button>`
              : ""
          }
        </div>
      </div>
      <pre class="output ${this._view === "text" ? "output--light" : "output--dark"}" tabindex="0"><code data-output></code></pre>
    `;

    this.update();

    this.querySelector("[data-copy]")?.addEventListener("click", async () => {
      const ok = await copyText(this._text);
      flashCopied(this.querySelector("[data-copy]"), ok);
      const key = this._view === "json" ? "toast.copiedJson" : "toast.copiedText";
      toast(t(ok ? key : "toast.copyFailed"), ok ? "success" : "error");
    });

    this.querySelector("[data-download]")?.addEventListener("click", () => {
      const name = `${slugify(store.profile.title || t("common.fileName"))}.json`;
      downloadText(name, buildJsonPayload(store.profile));
      toast(t("toast.downloaded"));
    });
  }

  update() {
    const next = this.build();
    if (next === this._text) return;
    this._text = next;
    const code = this.querySelector("[data-output]");
    if (code) code.textContent = next;
  }
}

function copyIcon() {
  return '<svg class="btn__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M15 5.5A1.5 1.5 0 0 0 13.5 4h-8A1.5 1.5 0 0 0 4 5.5v8A1.5 1.5 0 0 0 5.5 15"/></svg>';
}

function downloadIcon() {
  return '<svg class="btn__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v10M8 10.5l4 4 4-4M5 19h14"/></svg>';
}

if (!customElements.get("prompt-output-panel")) {
  customElements.define("prompt-output-panel", PromptOutputPanel);
}
