import { store } from "../store.js";
import { t } from "../i18n/i18n.js";
import { buildVariationsPrompt } from "../prompts.js";
import { copyText, escapeHtml, flashCopied, toast } from "../utils.js";

/**
 * The 11-step spectrum of the dimension chosen for variations.
 *
 * The middle column is a directive, not invented prose: the app does not call
 * a model. Each row can be made active, and the full prompt is copied from the
 * button at the top.
 */
export class VariationsTable extends HTMLElement {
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
    if (change.kind === "selection") {
      this.render();
      return;
    }
    if (change.kind === "value" && change.index === store.state.selectedIndex) {
      this.render();
      return;
    }
    if (change.kind === "ui" && change.reason === "locale") {
      this.render();
      return;
    }
    if (change.kind === "meta" && change.reason === "target") {
      this._updatePrompt();
    }
  }

  _promptText() {
    return buildVariationsPrompt(store.profile, {
      selectedIndex: store.state.selectedIndex,
      targetText: store.state.testSentence,
    });
  }

  _updatePrompt() {
    const code = this.querySelector("[data-variations-prompt]");
    if (code) code.textContent = this._promptText();
  }

  render() {
    const dimension = store.selectedDimension;
    const hasDimension = Boolean(dimension);

    this.innerHTML = `
      <div class="view-head">
        <div>
          <h2 class="view-title">${escapeHtml(t("variations.title"))}</h2>
          <p class="view-subtitle">${escapeHtml(t("variations.subtitle"))}</p>
        </div>
        <div class="view-actions">
          <button type="button" class="btn btn--primary" data-copy>
            ${copyIcon()}<span>${escapeHtml(t("variations.copy"))}</span>
          </button>
        </div>
      </div>

      ${
        hasDimension
          ? `
        <div class="variation-summary">
          <div>
            <span class="eyebrow">${escapeHtml(t("variations.selected"))}</span>
            <h3 class="variation-name">${escapeHtml(dimension.name)}</h3>
            <p class="panel-subtitle">${escapeHtml(dimension.explanation)}</p>
          </div>
          <span class="pill pill--orange">${escapeHtml(t("variations.current"))}: ${escapeHtml(dimension.value)}</span>
        </div>

        <div class="target-panel">
          <label class="field__label" for="target-text">${escapeHtml(t("variations.targetLabel"))}</label>
          <textarea
            class="textarea"
            id="target-text"
            rows="3"
            placeholder="${escapeHtml(t("variations.targetPlaceholder"))}"
          >${escapeHtml(store.state.testSentence)}</textarea>
          <p class="field__hint">${escapeHtml(t("variations.note"))}</p>
        </div>

        <div class="table-wrap" role="region" tabindex="0" aria-label="${escapeHtml(t("variations.title"))}">
          <table class="data-table">
            <caption class="sr-only">${escapeHtml(t("variations.title"))}</caption>
            <thead>
              <tr>
                <th scope="col">${escapeHtml(t("variations.step"))}</th>
                <th scope="col">${escapeHtml(t("variations.level"))}</th>
                <th scope="col">${escapeHtml(t("variations.transformation"))}</th>
                <th scope="col"><span class="sr-only">${escapeHtml(t("variations.use"))}</span></th>
              </tr>
            </thead>
            <tbody>
              ${dimension.values
                .map((value, index) => {
                  const current = value === dimension.value;
                  return `
                    <tr class="${current ? "is-current" : ""}">
                      <td class="cell-step">#${index + 1}</td>
                      <td class="cell-level">
                        ${escapeHtml(value)}
                        ${current ? `<span class="current-tag">${escapeHtml(t("variations.current"))}</span>` : ""}
                      </td>
                      <td class="cell-directive">${escapeHtml(
                        t("variations.directive", {
                          dimension: dimension.name,
                          value,
                        }),
                      )}</td>
                      <td class="cell-action">
                        <button
                          type="button"
                          class="btn btn--sm"
                          data-set-value="${index}"
                          aria-label="${escapeHtml(`${t("variations.use")}: ${value}`)}"
                        >${escapeHtml(t("variations.use"))}</button>
                      </td>
                    </tr>
                  `;
                })
                .join("")}
            </tbody>
          </table>
        </div>

        <details class="details">
          <summary>${escapeHtml(t("variations.promptLabel"))}</summary>
          <pre class="output output--dark" tabindex="0"><code data-variations-prompt></code></pre>
        </details>
      `
          : `<p class="empty-state">${escapeHtml(t("variations.selectFirst"))}</p>`
      }
    `;

    this._updatePrompt();

    this.querySelector("[data-copy]")?.addEventListener("click", async () => {
      const ok = await copyText(this._promptText());
      flashCopied(this.querySelector("[data-copy]"), ok);
      toast(
        t(ok ? "toast.copiedVariations" : "toast.copyFailed"),
        ok ? "success" : "error",
      );
    });

    this.querySelectorAll("[data-set-value]").forEach((button) => {
      button.addEventListener("click", () => {
        const index = Number(button.dataset.setValue);
        const value = store.selectedDimension?.values[index];
        store.setDimensionValue(store.state.selectedIndex, index);
        if (value) {
          toast(
            t("toast.valueSet", {
              name: store.selectedDimension?.name ?? "",
              value,
            }),
          );
        }
      });
    });

    this.querySelector("#target-text")?.addEventListener("input", (event) => {
      store.setTestSentence(event.target.value);
    });
  }
}

function copyIcon() {
  return '<svg class="btn__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M15 5.5A1.5 1.5 0 0 0 13.5 4h-8A1.5 1.5 0 0 0 4 5.5v8A1.5 1.5 0 0 0 5.5 15"/></svg>';
}

if (!customElements.get("variations-table")) {
  customElements.define("variations-table", VariationsTable);
}
