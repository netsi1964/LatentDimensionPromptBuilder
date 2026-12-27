import { store } from "../store.js";
import { getLocale, t } from "../i18n/i18n.js";
import { presetCategoryText, presetText } from "../data/preset-text.js";
import { toExportProfile } from "../data/normalize.js";
import { copyText, escapeHtml, toast } from "../utils.js";
import "./LdpbSelect.js";

/**
 * The preset library, plus the "prepare example JSON" helper the author uses
 * to add a new profile to examples/dimensions.json.
 */
export class PresetLibrary extends HTMLElement {
  connectedCallback() {
    this.render();
    this._unsubscribe = store.subscribe((change) => {
      if (
        change.kind === "presets" ||
        (change.kind === "structure" && change.reason !== "filter") ||
        (change.kind === "ui" && change.reason === "locale")
      ) {
        this.render();
      }
    });
  }

  disconnectedCallback() {
    this._unsubscribe?.();
  }

  render() {
    const presets = store.state.presets;

    this.innerHTML = `
      <div class="view-head">
        <div>
          <h2 class="view-title">${escapeHtml(t("presets.title"))}</h2>
          <p class="view-subtitle">${escapeHtml(t("presets.subtitle"))}</p>
        </div>
        <div class="view-actions">
          <button type="button" class="btn" data-prepare commandfor="preset-prepare-dialog" command="show-modal">${escapeHtml(t("presets.prepare"))}</button>
        </div>
      </div>

      ${
        presets.length === 0
          ? `<p class="empty-state">${escapeHtml(t("presets.loading"))}</p>`
          : `<div class="preset-grid">${presets.map((preset) => this._card(preset)).join("")}</div>`
      }

      <dialog class="modal" data-dialog id="preset-prepare-dialog" closedby="any" aria-labelledby="prepare-title">
        <div class="modal__head">
          <div>
            <h2 class="modal__title" id="prepare-title">${escapeHtml(t("presets.prepareTitle"))}</h2>
            <p class="field__hint">${escapeHtml(t("presets.prepareHint"))}</p>
          </div>
          <button type="button" class="btn btn--icon" data-close commandfor="preset-prepare-dialog" command="close" aria-label="${escapeHtml(t("common.close"))}">✕</button>
        </div>
        <div class="modal__body">
          <div class="modal__grid">
            <div class="field">
              <label class="field__label" for="preset-id">${escapeHtml(t("presets.id"))}</label>
              <input class="input" id="preset-id" type="text" autocomplete="off" />
              <p class="field__hint">${escapeHtml(t("presets.idHint"))}</p>
            </div>
            <div class="field">
              <label class="field__label" for="preset-title">${escapeHtml(t("presets.titleField"))}</label>
              <input class="input" id="preset-title" type="text" autocomplete="off" />
            </div>
          </div>
          <div class="field">
            <label class="field__label" for="preset-description">${escapeHtml(t("presets.description"))}</label>
            <textarea class="textarea" id="preset-description" rows="3"></textarea>
          </div>
          <div class="modal__grid">
            <div class="field">
              <label class="field__label" for="preset-category">${escapeHtml(t("presets.category"))}</label>
              <input class="input" id="preset-category" type="text" autocomplete="off" />
            </div>
            <div class="field">
              <label class="field__label" for="preset-dimension">${escapeHtml(t("presets.selectedDimension"))}</label>
              <ldpb-select id="preset-dimension" label="${escapeHtml(t("presets.selectedDimension"))}"></ldpb-select>
            </div>
          </div>
          <p class="error-text" data-error role="alert"></p>
        </div>
        <div class="modal__actions">
          <button type="button" class="btn" data-cancel commandfor="preset-prepare-dialog" command="close">${escapeHtml(t("presets.cancel"))}</button>
          <button type="button" class="btn btn--primary" data-generate>${escapeHtml(t("presets.generate"))}</button>
        </div>
      </dialog>
    `;

    this.querySelectorAll("[data-load]").forEach((button) => {
      button.addEventListener("click", () => {
        const preset = store.state.presets.find(
          (item) => item.id === button.dataset.load,
        );
        if (!preset) {
          toast(t("toast.presetFailed"), "error");
          return;
        }
        store.loadProfile(preset.profile, {
          presetId: preset.id,
          selectedIndex: preset.selectedIndex,
          reason: "profile",
        });
        toast(
          t("toast.presetLoaded", {
            title: presetText(preset, "title", getLocale()),
          }),
        );
        // Show the result: the adjust view is where the profile becomes usable.
        store.setActiveTab("adjust");
      });
    });

    const dimensionSelect = this.querySelector("#preset-dimension");
    if (dimensionSelect) {
      dimensionSelect.options = [
        { value: "", label: t("presets.none") },
        ...store.profile.latent_dimensions.map((dimension, index) => ({
          value: String(index),
          label: dimension.name,
        })),
      ];
      dimensionSelect.value = String(store.state.selectedIndex);
    }

    this._bindDialog();
  }

  _card(preset) {
    const active = preset.id === store.state.currentPresetId;
    const count = preset.profile.latent_dimensions.length;
    const locale = getLocale();
    const title = presetText(preset, "title", locale);
    const description = presetText(preset, "description", locale);
    return `
      <article class="preset-card${active ? " is-active" : ""}">
        <div class="preset-body">
          <div class="preset-head">
            <span class="pill pill--orange">${escapeHtml(presetCategoryText(preset.category, locale))}</span>
            <span class="preset-meta">${escapeHtml(t("presets.dimensions", { count }))}</span>
          </div>
          <h3 class="preset-title">${escapeHtml(title)}</h3>
          ${description ? `<p class="preset-desc">${escapeHtml(description)}</p>` : ""}
          ${
            preset.focus_instruction
              ? `<p class="preset-focus">${escapeHtml(preset.focus_instruction)}</p>`
              : ""
          }
        </div>
        <div class="preset-head">
          <span class="preset-meta">${active ? escapeHtml(t("presets.active")) : ""}</span>
          <button type="button" class="btn btn--sm btn--teal" data-load="${escapeHtml(preset.id)}">
            ${escapeHtml(t("presets.load"))}
          </button>
        </div>
      </article>
    `;
  }

  _bindDialog() {
    const dialog = this.querySelector("[data-dialog]");
    if (!dialog) return;

    const error = this.querySelector("[data-error]");
    const showError = (key) => {
      error.textContent = t(key);
    };

    // Seed the form every time the dialog opens. With the declarative invoker
    // (`command="show-modal"`) there is no click handler to do it in, and the
    // `command` event does not bubble — so it is heard on the dialog target.
    const seed = () => {
      const stamp = Date.now();
      this.querySelector("#preset-id").value = `custom-example-${stamp}`;
      this.querySelector("#preset-title").value = "My Custom Style";
      this.querySelector("#preset-description").value =
        "A custom style configuration created with the Latent Dimension Prompt Builder.";
      this.querySelector("#preset-category").value = "Custom";
      this.querySelector("#preset-dimension").value = String(
        store.state.selectedIndex,
      );
      error.textContent = "";
    };

    dialog.addEventListener("command", (event) => {
      if (event.command === "show-modal") seed();
    });

    dialog.addEventListener("toggle", (event) => {
      if (event.newState !== "open" || !("commandForElement" in HTMLButtonElement.prototype)) return;
      this.querySelector("#preset-id")?.focus();
    });

    // Fallbacks, only where the native feature is missing, so a click never
    // opens or closes twice.
    if (!("commandForElement" in HTMLButtonElement.prototype)) {
      const open = () => {
        seed();
        dialog.showModal();
        this.querySelector("#preset-id").focus();
      };
      const close = () => dialog.close();
      this.querySelector("[data-prepare]")?.addEventListener("click", open);
      this.querySelector("[data-close]")?.addEventListener("click", close);
      this.querySelector("[data-cancel]")?.addEventListener("click", close);
    }

    // Light dismiss (click on the backdrop) where `closedby` is unsupported.
    if (!("closedBy" in HTMLDialogElement.prototype)) {
      dialog.addEventListener("click", (event) => {
        if (event.target !== dialog) return;
        const rect = dialog.getBoundingClientRect();
        const inside =
          rect.top <= event.clientY &&
          event.clientY <= rect.top + rect.height &&
          rect.left <= event.clientX &&
          event.clientX <= rect.left + rect.width;
        if (!inside) dialog.close();
      });
    }

    this.querySelector("[data-generate]")?.addEventListener("click", async () => {
      if (store.dimensions.length === 0) {
        showError("presets.noProfile");
        return;
      }

      const id = this.querySelector("#preset-id").value.trim();
      const title = this.querySelector("#preset-title").value.trim();
      const description = this.querySelector("#preset-description").value.trim();
      const category = this.querySelector("#preset-category").value.trim();
      const dimensionIndex = this.querySelector("#preset-dimension").value;
      const selectedDimension =
        dimensionIndex === ""
          ? null
          : store.profile.latent_dimensions[Number(dimensionIndex)]?.name ?? null;

      if (!/^[a-z0-9-]+$/.test(id)) {
        showError("presets.invalidId");
        return;
      }
      if (!title || !description || !category) {
        showError("presets.missingFields");
        return;
      }

      const payload = {
        id,
        title,
        description,
        category,
        selectedDimension,
        dimensions: {
          latent_dimensions: toExportProfile(store.profile).latent_dimensions,
        },
      };

      const ok = await copyText(JSON.stringify(payload, null, 2));
      if (ok) {
        toast(t("toast.copiedExample"));
        dialog.close();
      } else {
        showError("toast.copyFailed");
      }
    });
  }
}

if (!customElements.get("preset-library")) {
  customElements.define("preset-library", PresetLibrary);
}
