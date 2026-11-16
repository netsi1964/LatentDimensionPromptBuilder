/**
 * Boot sequence.
 *
 * The example profiles are fetched before the custom elements are registered,
 * so the welcome screen can offer real names on its first paint. No profile is
 * loaded: the user chooses how to start, and the store stays empty until then.
 */
import * as i18n from "./i18n/i18n.js";
import { store } from "./store.js";
import { loadPresets } from "./data/presets.js";
import { toast } from "./utils.js";

async function boot() {
  i18n.setLocale(i18n.detectLocale());

  const year = document.querySelector("[data-current-year]");
  if (year) year.textContent = String(new Date().getFullYear());

  const { presets, fallback } = await loadPresets();
  store.setPresets(presets);

  await import("./components/LdpbSelect.js");
  await import("./components/ToastNotification.js");
  await import("./components/I18nSelector.js");
  await import("./components/SpectrumSlider.js");
  await import("./components/DimensionCard.js");
  await import("./components/ExtractionStudio.js");
  await import("./components/PromptOutputPanel.js");
  await import("./components/VariationsTable.js");
  await import("./components/GridMatrix.js");
  await import("./components/PresetLibrary.js");
  await import("./components/StyleSharing.js");
  await import("./components/LatentDimensionApp.js");

  if (fallback) toast(i18n.t("toast.presetsFallback"), "error");

  document.documentElement.dataset.appReady = "true";
}

boot().catch((error) => {
  console.error("LDPB failed to boot", error);
});
