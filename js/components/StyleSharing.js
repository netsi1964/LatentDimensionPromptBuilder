import { store } from "../store.js";
import { t } from "../i18n/i18n.js";
import { buildShareMessage, currentShareUrl } from "../prompts.js";
import { copyText, escapeHtml, flashCopied, toast } from "../utils.js";

/**
 * Sharing a finished style.
 *
 * Loading JSON used to live here; it now belongs to the end of step 1, because
 * the JSON is the answer to the extraction prompt. This view has one home and
 * one job: the message you send to another person.
 */
export class StyleSharing extends HTMLElement {
  connectedCallback() {
    this.render();
    this._unsubscribe = store.subscribe((change) => {
      if (change.kind === "ui" && change.reason === "locale") {
        this.render();
        return;
      }
      if (
        change.kind === "value" ||
        change.kind === "meta" ||
        change.kind === "structure"
      ) {
        this._refresh();
      }
    });
  }

  disconnectedCallback() {
    this._unsubscribe?.();
  }

  _shareText() {
    return buildShareMessage(store.profile, { url: currentShareUrl() });
  }

  _refresh() {
    const share = this.querySelector("[data-share]");
    if (share) share.value = this._shareText();
  }

  render() {
    this.innerHTML = `
      <div class="view-head">
        <div>
          <h2 class="view-title">${escapeHtml(t("share.title"))}</h2>
          <p class="view-subtitle">${escapeHtml(t("share.subtitle"))}</p>
        </div>
      </div>

      <div class="share-block">
        <div class="share-head">
          <h3>${escapeHtml(t("share.messageLabel"))}</h3>
          <button type="button" class="btn btn--sm btn--primary" data-copy-share>
            ${copyIcon()}<span>${escapeHtml(t("share.copyMessage"))}</span>
          </button>
        </div>
        <textarea
          class="textarea share-message"
          data-share
          readonly
          rows="8"
          aria-label="${escapeHtml(t("share.messageLabel"))}"
        ></textarea>
      </div>
    `;

    this._refresh();

    this.querySelector("[data-copy-share]")?.addEventListener("click", async () => {
      const ok = await copyText(this._shareText());
      flashCopied(this.querySelector("[data-copy-share]"), ok);
      toast(
        t(ok ? "toast.copiedShare" : "toast.copyFailed"),
        ok ? "success" : "error",
      );
    });
  }
}

function copyIcon() {
  return '<svg class="btn__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M15 5.5A1.5 1.5 0 0 0 13.5 4h-8A1.5 1.5 0 0 0 4 5.5v8A1.5 1.5 0 0 0 5.5 15"/></svg>';
}

if (!customElements.get("style-sharing")) {
  customElements.define("style-sharing", StyleSharing);
}
