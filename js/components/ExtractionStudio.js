import { store } from "../store.js";
import { t } from "../i18n/i18n.js";
import { buildMetaPrompt } from "../prompts.js";
import { copyText, escapeHtml, flashCopied, toast } from "../utils.js";

const FOCUS_CHIPS = [
  {
    key: "extract.chipHumor",
    value:
      "Focus on the subtle wit, sharp irony, and dry British mockery of authority",
  },
  {
    key: "extract.chipArt",
    value:
      "Focus on the lighting, golden-hour glow, brushwork and paint texture",
  },
  {
    key: "extract.chipVector",
    value: "Focus on bold outlines, flat colour fills and cartoon exaggeration",
  },
  {
    key: "extract.chipCinema",
    value:
      "Focus on cinematography, colour grading, volumetric light and depth of field",
  },
];

const ERROR_KEYS = {
  empty: "import.errorEmpty",
  syntax: "import.errorSyntax",
  shape: "import.errorShape",
  dimensions: "import.errorDimensions",
};

/**
 * Step 1: one linear column.
 *
 *   1 your material → 2 optional focus → 3 the prompt you copy → 4 the JSON
 *   answer you paste back
 *
 * The order is the order of the work, so the prompt sits *after* the material
 * it is built from, and the JSON import — the answer to that prompt — is the
 * last thing on the page rather than a separate tab in step 4.
 *
 * There is no extract button: the studio cannot call a model, so it produces
 * the exact prompt the user runs themselves. Copying is the action.
 */
export class ExtractionStudio extends HTMLElement {
  connectedCallback() {
    this.render();
    this._unsubscribe = store.subscribe((change) => this._onChange(change));
  }

  disconnectedCallback() {
    this._unsubscribe?.();
  }

  _onChange(change) {
    if (change.kind === "structure" && change.reason !== "filter") {
      this.render();
      return;
    }
    if (change.kind === "ui" && change.reason === "locale") {
      this.render();
      return;
    }
    if (change.kind === "meta" && (change.reason === "focus" || change.reason === "context")) {
      this._updatePrompt();
      if (change.reason === "focus") {
        const input = this.querySelector("#focus-input");
        if (input && document.activeElement !== input) {
          input.value = store.profile.focus_instruction;
        }
      }
    }
  }

  _updatePrompt() {
    const code = this.querySelector("[data-meta-prompt]");
    if (code) {
      code.textContent = buildMetaPrompt({
        ...store.profile,
        contextText: store.state.contextText,
      });
    }
  }

  _error(result) {
    const node = this.querySelector("[data-error]");
    if (!node) return;
    if (!result) {
      node.textContent = "";
      return;
    }
    const key = ERROR_KEYS[result.code] || "import.errorShape";
    node.textContent = t(key, { message: result.message || "" });
  }

  /**
   * "What happened?" after a load: the title and the number of dimensions that
   * are now ready, plus the one obvious next action. The summary lives in the
   * store because a profile load re-renders the whole shell and this element
   * is replaced with a fresh instance.
   */
  _renderStatus() {
    const status = this.querySelector("[data-status]");
    if (!status) return;

    const loaded = store.state.lastImport;
    if (!loaded) {
      status.hidden = true;
      return;
    }

    status.hidden = false;
    const title = status.querySelector("[data-status-title]");
    const body = status.querySelector("[data-status-body]");
    if (title) {
      title.textContent = t("import.doneTitle", {
        title: loaded.title || t("profile.unnamed"),
      });
    }
    if (body) body.textContent = t("import.doneBody", { count: loaded.count });
  }

  render() {
    const profile = store.profile;

    this.innerHTML = `
      <ol class="extract-flow">
        <li class="flow-step">
          <span class="flow-step__num" aria-hidden="true">1</span>
          <div class="flow-step__body">
            <label class="field__label" for="context-input">${escapeHtml(t("extract.contextLabel"))}</label>
            <p class="field__hint">${escapeHtml(t("extract.contextHint"))}</p>
            <textarea
              class="textarea"
              id="context-input"
              rows="7"
              placeholder="${escapeHtml(t("extract.contextPlaceholder"))}"
            >${escapeHtml(store.state.contextText)}</textarea>
          </div>
        </li>

        <li class="flow-step">
          <span class="flow-step__num" aria-hidden="true">2</span>
          <div class="flow-step__body">
            <label class="field__label" for="focus-input">${escapeHtml(t("extract.focusLabel"))}</label>
            <input
              class="input"
              id="focus-input"
              type="text"
              autocomplete="off"
              placeholder="${escapeHtml(t("extract.focusHint"))}"
              value="${escapeHtml(profile.focus_instruction)}"
            />
            <div class="chip-row">
              <span class="field__hint">${escapeHtml(t("extract.focusChipLabel"))}</span>
              ${FOCUS_CHIPS.map(
                (chip) =>
                  `<button type="button" class="chip" data-focus="${escapeHtml(chip.value)}">${escapeHtml(t(chip.key))}</button>`,
              ).join("")}
            </div>
          </div>
        </li>

        <li class="flow-step flow-step--prompt">
          <span class="flow-step__num" aria-hidden="true">3</span>
          <div class="flow-step__body">
            <span class="field__label">${escapeHtml(t("extract.promptLabel"))}</span>
            <p class="field__hint">${escapeHtml(t("extract.promptHint"))}</p>
            <pre class="output output--dark" tabindex="0"><code data-meta-prompt></code></pre>
            <div class="flow-actions">
              <button type="button" class="btn btn--primary" data-copy-prompt>
                ${copyIcon()}<span>${escapeHtml(t("extract.copy"))}</span>
              </button>
            </div>
          </div>
        </li>

        <li class="flow-step flow-step--import">
          <span class="flow-step__num" aria-hidden="true">4</span>
          <div class="flow-step__body">
            <label class="field__label" for="json-import">${escapeHtml(t("extract.resultLabel"))}</label>
            <p class="field__hint">${escapeHtml(t("extract.resultHint"))}</p>
            <textarea
              class="textarea json-editor"
              id="json-import"
              data-json-import
              rows="10"
              spellcheck="false"
              placeholder="${escapeHtml(t("extract.resultPlaceholder"))}"
            >${escapeHtml(store.state.jsonDraft)}</textarea>
            <p class="error-text" data-error role="alert"></p>
            <div class="flow-actions">
              <button type="button" class="btn btn--primary" data-load-json>
                ${escapeHtml(t("extract.load"))}
              </button>
            </div>
            <div class="load-status" data-status hidden role="status">
              <div>
                <p class="load-status__title" data-status-title></p>
                <p class="load-status__body" data-status-body></p>
              </div>
              <button type="button" class="btn btn--sm" data-go-adjust>
                ${escapeHtml(t("import.goAdjust"))}${arrowIcon()}
              </button>
            </div>
          </div>
        </li>
      </ol>
    `;

    this._updatePrompt();
    this._renderStatus();
    this._error(null);

    this.querySelector("[data-copy-prompt]")?.addEventListener("click", async () => {
      const text = buildMetaPrompt({
        ...store.profile,
        contextText: store.state.contextText,
      });
      const ok = await copyText(text);
      flashCopied(this.querySelector("[data-copy-prompt]"), ok);
      toast(t(ok ? "toast.copiedPrompt" : "toast.copyFailed"), ok ? "success" : "error");
    });

    this.querySelector("#focus-input")?.addEventListener("input", (event) => {
      store.setFocus(event.target.value);
    });

    this.querySelectorAll("[data-focus]").forEach((chip) => {
      chip.addEventListener("click", () => {
        const value = chip.dataset.focus;
        const input = this.querySelector("#focus-input");
        if (input) input.value = value;
        store.setFocus(value);
      });
    });

    this.querySelector("#context-input")?.addEventListener("input", (event) => {
      store.setContext(event.target.value);
    });

    this.querySelector("[data-json-import]")?.addEventListener("input", (event) => {
      store.setJsonDraft(event.target.value);
      this._error(null);
    });

    this.querySelector("[data-load-json]")?.addEventListener("click", () => {
      this._import();
    });

    this.querySelector("[data-go-adjust]")?.addEventListener("click", () => {
      store.setActiveTab("adjust");
    });
  }

  _import() {
    const field = this.querySelector("[data-json-import]");
    const draft = field?.value ?? "";
    store.setJsonDraft(draft);

    const result = store.importJson(draft);

    if (!result.ok) {
      this._error(result);
      return;
    }

    // The store emitted structure during the import, so the shell — and this
    // element — were re-rendered; the new instance already shows the summary
    // from store.state.lastImport inside a role="status" region, which is
    // announced. Only the optional warning needs a toast from here.
    const skipped = (result.warnings || []).filter(
      (warning) =>
        warning.code === "incomplete-dimension" || warning.code === "invalid-dimension",
    ).length;
    if (skipped > 0) {
      toast(t("toast.jsonSkipped", { count: skipped }), "error");
    }
  }
}

function copyIcon() {
  return '<svg class="btn__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M15 5.5A1.5 1.5 0 0 0 13.5 4h-8A1.5 1.5 0 0 0 4 5.5v8A1.5 1.5 0 0 0 5.5 15"/></svg>';
}

function arrowIcon() {
  return '<svg class="btn__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
}

if (!customElements.get("extraction-studio")) {
  customElements.define("extraction-studio", ExtractionStudio);
}
