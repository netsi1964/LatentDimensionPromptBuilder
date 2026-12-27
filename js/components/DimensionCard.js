import { store } from "../store.js";
import { t } from "../i18n/i18n.js";
import { isRawImageExample } from "../data/normalize.js";
import { escapeHtml } from "../utils.js";
import { SpectrumSlider } from "./SpectrumSlider.js";

function heatFor(importance) {
  if (importance > 85) return "hot";
  if (importance > 70) return "warm";
  return "mild";
}

/**
 * The verbatim example from the source, or a neutral note when the value is
 * drawing data. An SVG path printed as a quote looks like a bug and tells the
 * user nothing, so it never reaches the page (PRD-UX-flow F4).
 */
function exampleMarkup(dimension) {
  if (!dimension.example_value) return "";
  const kind =
    dimension.example_kind ??
    (isRawImageExample(dimension.example_value) ? "image" : "text");

  if (kind === "image") {
    return `<blockquote class="dim-example dim-example--note">${escapeHtml(
      t("adjust.noTextQuote"),
    )}</blockquote>`;
  }
  if (kind !== "text") return "";

  return `<blockquote class="dim-example" title="${escapeHtml(
    t("adjust.example"),
  )}">${escapeHtml(dimension.example_value)}</blockquote>`;
}

/**
 * One dimension: variation radio, importance, explanation, spectrum slider and
 * the verbatim example from the source.
 *
 * The card subscribes to the store itself. A `value` change for its own index
 * patches the existing DOM, so dragging the slider never replaces the input
 * element and keyboard focus stays where the user put it.
 */
export class DimensionCard extends HTMLElement {
  connectedCallback() {
    this._index = Number(this.dataset.index ?? 0);
    this.render();
    this._unsubscribe = store.subscribe((change) => this._onChange(change));
  }

  disconnectedCallback() {
    this._unsubscribe?.();
  }

  get dimension() {
    return store.dimensions[this._index] || null;
  }

  _onChange(change) {
    if (change.kind === "value" && change.index === this._index) {
      this.sync();
      return;
    }
    if (change.kind === "selection") {
      this.sync();
      return;
    }
    if (
      change.kind === "structure" ||
      (change.kind === "ui" && change.reason === "locale")
    ) {
      this.render();
    }
  }

  render() {
    const dimension = this.dimension;
    if (!dimension) {
      this.replaceChildren();
      return;
    }

    const isSelected = store.state.selectedIndex === this._index;
    const category = dimension.category || "tone";

    this.innerHTML = `
      <article class="dim-card${isSelected ? " is-selected" : ""}">
        <header class="dim-head">
          <div class="dim-title">
            <input
              class="dim-radio"
              type="radio"
              name="selected_dimension"
              id="dim-radio-${this._index}"
              value="${this._index}"
              ${isSelected ? "checked" : ""}
              aria-label="${escapeHtml(t("adjust.variationLabel", { name: dimension.name }))}"
              title="${escapeHtml(t("adjust.variationHint"))}"
            />
            <div>
              <label class="dim-name" for="dim-radio-${this._index}">${escapeHtml(dimension.name)}</label>
              <span class="dim-badges">
                <span class="dim-active" data-active ${isSelected ? "" : "hidden"}>${escapeHtml(t("adjust.active"))}</span>
                <span class="badge--cat">${escapeHtml(t(`categories.${category}`))}</span>
              </span>
            </div>
          </div>

          <div class="importance" data-importance data-heat="${heatFor(dimension.importance)}">
            <label for="dim-importance-${this._index}">${escapeHtml(t("adjust.importance"))}</label>
            <input
              class="importance-input"
              id="dim-importance-${this._index}"
              type="number"
              inputmode="numeric"
              min="1"
              max="100"
              step="1"
              value="${dimension.importance}"
              aria-label="${escapeHtml(t("adjust.importanceLabel", { name: dimension.name }))}"
            />
            <span aria-hidden="true">/100</span>
          </div>
        </header>

        <p class="dim-explanation">${escapeHtml(dimension.explanation)}</p>

        <div class="dim-importance-bar" aria-hidden="true">
          <span data-importance-bar style="width: ${dimension.importance}%"></span>
        </div>

        <spectrum-slider></spectrum-slider>

        ${exampleMarkup(dimension)}
      </article>
    `;

    const slider = this.querySelector("spectrum-slider");
    if (slider instanceof SpectrumSlider) {
      slider.setDimension(dimension, this._index);
    }

    this.querySelector(".dim-radio").addEventListener("change", () => {
      store.selectDimension(this._index);
    });

    const importanceInput = this.querySelector(".importance-input");
    importanceInput.addEventListener("change", () => {
      const raw = Number(importanceInput.value);
      if (!Number.isFinite(raw)) {
        this.sync();
        return;
      }
      store.setDimensionImportance(this._index, raw);
      this.sync();
    });
  }

  sync() {
    const dimension = this.dimension;
    if (!dimension) {
      this.replaceChildren();
      return;
    }

    const isSelected = store.state.selectedIndex === this._index;
    const card = this.querySelector(".dim-card");
    card?.classList.toggle("is-selected", isSelected);

    const radio = this.querySelector(".dim-radio");
    if (radio) {
      radio.checked = isSelected;
      radio.setAttribute(
        "aria-label",
        t("adjust.variationLabel", { name: dimension.name }),
      );
    }

    const active = this.querySelector("[data-active]");
    if (active) {
      active.hidden = !isSelected;
      active.textContent = t("adjust.active");
    }

    const category = this.querySelector(".badge--cat");
    if (category) {
      category.textContent = t(`categories.${dimension.category || "tone"}`);
    }

    const importanceWrap = this.querySelector("[data-importance]");
    if (importanceWrap) {
      importanceWrap.dataset.heat = heatFor(dimension.importance);
      const input = importanceWrap.querySelector(".importance-input");
      if (input && document.activeElement !== input) {
        input.value = String(dimension.importance);
      }
    }

    const bar = this.querySelector("[data-importance-bar]");
    if (bar) bar.style.width = `${dimension.importance}%`;

    const slider = this.querySelector("spectrum-slider");
    if (slider instanceof SpectrumSlider) slider.sync(dimension);
  }
}

if (!customElements.get("dimension-card")) {
  customElements.define("dimension-card", DimensionCard);
}

// PRD §2.1 names this element <dimension-slider-card>; §4.2 names it
// <dimension-card>. One implementation, both tags.
if (!customElements.get("dimension-slider-card")) {
  customElements.define("dimension-slider-card", class extends DimensionCard {});
}
