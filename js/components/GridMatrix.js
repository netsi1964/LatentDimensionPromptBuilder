import { store } from "../store.js";
import { t } from "../i18n/i18n.js";
import { buildGridPrompt, spectrumStops } from "../prompts.js";
import { copyText, escapeHtml, flashCopied, toast } from "../utils.js";
import "./LdpbSelect.js";

/**
 * 3×3 dual-axis matrix. X and Y each use the minimum, middle and maximum of
 * their spectrum, which is the smallest grid that shows the whole range.
 */
export class GridMatrix extends HTMLElement {
  connectedCallback() {
    this.render();
    this._unsubscribe = store.subscribe((change) => this._onChange(change));
  }

  disconnectedCallback() {
    this._unsubscribe?.();
  }

  _onChange(change) {
    if (
      (change.kind === "structure" && change.reason !== "filter") ||
      (change.kind === "ui" && change.reason === "locale") ||
      (change.kind === "meta" && change.reason === "grid")
    ) {
      this.render();
      return;
    }
    if (change.kind === "value") {
      this._refreshCells();
      this._updatePrompt();
    }
  }

  _dimensions() {
    const dimensions = store.profile.latent_dimensions;
    const x = dimensions[store.state.gridX] || dimensions[0];
    const y = dimensions[store.state.gridY] || x;
    return { x, y };
  }

  _cellsMarkup() {
    const { x, y } = this._dimensions();
    if (!x) return "";

    const stopsX = spectrumStops(x.values);
    const stopsY = spectrumStops(y.values);
    const cells = [];

    for (let row = 0; row < 3; row += 1) {
      for (let column = 0; column < 3; column += 1) {
        const valueX = x.values[stopsX[column]];
        const valueY = y.values[stopsY[row]];
        cells.push(`
          <div class="matrix-cell" aria-label="${escapeHtml(
            `${t("grid.cell", { row: row + 1, col: column + 1 })}: ${x.name} ${valueX}; ${y.name} ${valueY}`,
          )}">
            <span class="matrix-cell__pos">r${row + 1}c${column + 1}</span>
            <span class="matrix-cell__row">
              <span class="matrix-cell__key">X</span>
              <span class="matrix-cell__val">${escapeHtml(valueX)}</span>
            </span>
            <span class="matrix-cell__row">
              <span class="matrix-cell__key">Y</span>
              <span class="matrix-cell__val">${escapeHtml(valueY)}</span>
            </span>
          </div>
        `);
      }
    }
    return cells.join("");
  }

  _refreshCells() {
    const matrix = this.querySelector("[data-matrix]");
    if (matrix) matrix.innerHTML = this._cellsMarkup();
  }

  _updatePrompt() {
    const code = this.querySelector("[data-grid-prompt]");
    if (!code) return;
    code.textContent = buildGridPrompt(store.profile, {
      xIndex: store.state.gridX,
      yIndex: store.state.gridY,
    });
  }

  render() {
    const { x } = this._dimensions();

    if (!x) {
      this.innerHTML = `<p class="empty-state">${escapeHtml(t("variations.selectFirst"))}</p>`;
      return;
    }

    this.innerHTML = `
      <div class="view-head">
        <div>
          <h2 class="view-title">${escapeHtml(t("grid.title"))}</h2>
          <p class="view-subtitle">${escapeHtml(t("grid.subtitle"))}</p>
        </div>
        <div class="view-actions">
          <button type="button" class="btn btn--primary" data-copy>
            ${copyIcon()}<span>${escapeHtml(t("grid.copy"))}</span>
          </button>
        </div>
      </div>

      <div class="grid-controls">
        <div class="field">
          <span class="field__label">${escapeHtml(t("grid.axisX"))}</span>
          <ldpb-select id="grid-axis-x" label="${escapeHtml(t("grid.axisX"))}"></ldpb-select>
        </div>
        <div class="field">
          <span class="field__label">${escapeHtml(t("grid.axisY"))}</span>
          <ldpb-select id="grid-axis-y" label="${escapeHtml(t("grid.axisY"))}"></ldpb-select>
        </div>
      </div>

      <div class="matrix" data-matrix>${this._cellsMarkup()}</div>

      <div class="field">
        <span class="field__label">${escapeHtml(t("grid.promptLabel"))}</span>
        <pre class="output output--dark" tabindex="0"><code data-grid-prompt></code></pre>
      </div>
    `;

    this._updatePrompt();

    const dimensions = store.profile.latent_dimensions;
    const options = dimensions.map((dimension, index) => ({
      value: String(index),
      label: dimension.name,
    }));

    for (const [id, selected] of [
      ["grid-axis-x", store.state.gridX],
      ["grid-axis-y", store.state.gridY],
    ]) {
      const select = this.querySelector(`#${id}`);
      if (!select) continue;
      select.options = options;
      select.value = String(selected);
    }

    this.querySelector("#grid-axis-x")?.addEventListener("change", (event) => {
      store.setGridAxes(Number(event.target.value), store.state.gridY);
    });
    this.querySelector("#grid-axis-y")?.addEventListener("change", (event) => {
      store.setGridAxes(store.state.gridX, Number(event.target.value));
    });

    this.querySelector("[data-copy]")?.addEventListener("click", async () => {
      const text = buildGridPrompt(store.profile, {
        xIndex: store.state.gridX,
        yIndex: store.state.gridY,
      });
      const ok = await copyText(text);
      flashCopied(this.querySelector("[data-copy]"), ok);
      toast(t(ok ? "toast.copiedGrid" : "toast.copyFailed"), ok ? "success" : "error");
    });
  }
}

function copyIcon() {
  return '<svg class="btn__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M15 5.5A1.5 1.5 0 0 0 13.5 4h-8A1.5 1.5 0 0 0 4 5.5v8A1.5 1.5 0 0 0 5.5 15"/></svg>';
}

if (!customElements.get("grid-matrix")) {
  customElements.define("grid-matrix", GridMatrix);
}
