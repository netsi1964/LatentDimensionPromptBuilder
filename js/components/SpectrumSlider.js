import { store } from "../store.js";
import { t } from "../i18n/i18n.js";
import { escapeHtml } from "../utils.js";

/**
 * The 11-stop spectrum for one dimension.
 *
 * The range input carries the accessible name and aria-valuetext, so a screen
 * reader hears "Sarcasm Intensity spectrum value, Moderate Sarcasm". The value
 * chip is aria-hidden because the input already announces that text.
 */
export class SpectrumSlider extends HTMLElement {
  setDimension(dimension, index) {
    this._dimension = dimension;
    this._index = index;
    this.render();
  }

  sync(dimension) {
    if (!dimension) return;
    this._dimension = dimension;
    if (!this._input) {
      this.render();
      return;
    }

    const values = dimension.values;
    const activeIndex = Math.max(0, values.indexOf(dimension.value));

    this._input.max = String(values.length - 1);
    this._input.value = String(activeIndex);
    this._input.setAttribute("aria-valuetext", dimension.value);
    this._input.setAttribute(
      "aria-label",
      t("adjust.spectrumLabel", { name: dimension.name }),
    );

    const chip = this.querySelector("[data-chip]");
    if (chip) chip.textContent = dimension.value;

    const start = this.querySelector("[data-edge-start]");
    const end = this.querySelector("[data-edge-end]");
    const startDuplicate = values[0] === dimension.value;
    const endDuplicate = values[values.length - 1] === dimension.value;
    if (start) {
      start.textContent = values[0];
      start.hidden = startDuplicate;
    }
    if (end) {
      end.textContent = values[values.length - 1];
      end.hidden = endDuplicate;
    }

    const head = this.querySelector(".spectrum-head");
    if (head) head.classList.toggle("is-solo", startDuplicate && endDuplicate);

    const middle = this.querySelector("[data-scale-center]");
    if (middle) {
      middle.textContent = `${Math.floor((values.length - 1) / 2)} · ${t("adjust.center")}`;
    }

    this._paint(activeIndex, values.length);
  }

  _paint(index, length) {
    if (!this._input) return;
    const percent = length > 1 ? (index / (length - 1)) * 100 : 0;
    this._input.style.setProperty("--pct", `${percent}%`);
  }

  render() {
    const dimension = this._dimension;
    if (!dimension) {
      this.replaceChildren();
      return;
    }

    const values = dimension.values;
    const lastIndex = values.length - 1;
    const middleIndex = Math.floor(lastIndex / 2);
    const activeIndex = Math.max(0, values.indexOf(dimension.value));
    // A collapsed spectrum may repeat the current value at an edge; print it
    // once, in the middle chip, so the card never reads "Flat 2D / Flat 2D".
    const startDuplicate = values[0] === dimension.value;
    const endDuplicate = values[lastIndex] === dimension.value;

    this.innerHTML = `
      <div class="spectrum">
        <div class="spectrum-head${startDuplicate && endDuplicate ? " is-solo" : ""}">
          <span class="spectrum-edge" data-edge-start ${startDuplicate ? "hidden" : ""}>${escapeHtml(values[0])}</span>
          <span class="spectrum-chip" data-chip aria-hidden="true">${escapeHtml(dimension.value)}</span>
          <span class="spectrum-edge spectrum-edge--end" data-edge-end ${endDuplicate ? "hidden" : ""}>${escapeHtml(values[lastIndex])}</span>
        </div>
        <input
          type="range"
          class="spectrum-range"
          min="0"
          max="${lastIndex}"
          step="1"
          value="${activeIndex}"
          aria-label="${escapeHtml(t("adjust.spectrumLabel", { name: dimension.name }))}"
          aria-valuetext="${escapeHtml(dimension.value)}"
        />
        <div class="spectrum-scale" aria-hidden="true">
          <span>0 · ${escapeHtml(t("adjust.min"))}</span>
          <span data-scale-center>${middleIndex} · ${escapeHtml(t("adjust.center"))}</span>
          <span>${lastIndex} · ${escapeHtml(t("adjust.max"))}</span>
        </div>
      </div>
    `;

    this._input = this.querySelector("input");
    this._paint(activeIndex, values.length);

    this._input.addEventListener("input", () => {
      store.setDimensionValue(this._index, Number(this._input.value));
      this.sync(store.dimensions[this._index]);
    });
  }
}

if (!customElements.get("spectrum-slider")) {
  customElements.define("spectrum-slider", SpectrumSlider);
}
