import { store } from "../store.js";
import { getLocale, LANGUAGE_NAMES, LOCALES, t } from "../i18n/i18n.js";
import { toast } from "../utils.js";
import "./LdpbSelect.js";

/**
 * Language selector. Sits in the header, outside <latent-dimension-app>, so it
 * talks to the store directly instead of receiving props.
 */
export class I18nSelector extends HTMLElement {
  connectedCallback() {
    this.render();
    this._unsubscribe = store.subscribe((change) => {
      if (change.kind === "ui" && change.reason === "locale") this.sync();
    });
  }

  disconnectedCallback() {
    this._unsubscribe?.();
  }

  render() {
    this.innerHTML = `
      <div class="i18n-selector">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M4 5h9M8.5 5v1.5c0 3-1.6 5.4-4 6.7" />
          <path d="M6 9.5c.9 2.2 2.6 3.7 4.8 4.4" />
          <path d="M13 20l4-10 4 10M14.6 17h4.8" />
        </svg>
        <ldpb-select compact placeholder="${t("header.language")}"></ldpb-select>
      </div>
    `;

    const select = this.querySelector("ldpb-select");
    select.options = LOCALES.map((locale) => ({
      value: locale,
      label: LANGUAGE_NAMES[locale],
    }));
    select.value = getLocale();
    select.label = t("header.language");

    select.addEventListener("change", () => {
      const locale = select.value;
      store.setLocale(locale);
      toast(t("toast.language", { language: LANGUAGE_NAMES[locale] }));
    });
  }

  sync() {
    const select = this.querySelector("ldpb-select");
    if (select) {
      select.value = getLocale();
      select.label = t("header.language");
    }
  }
}

if (!customElements.get("i18n-selector")) {
  customElements.define("i18n-selector", I18nSelector);
}
