import { store } from "../store.js";
import { getLocale, t } from "../i18n/i18n.js";
import { presetCategoryText, presetText } from "../data/preset-text.js";
import {
  LIBRARY_VIEW,
  STEPS,
  WELCOME_VIEW,
  adjacentStep,
  stepForView,
  viewsForStep,
} from "../data/steps.js";
import { announce, escapeHtml } from "../utils.js";

const ARROW_NEXT =
  '<svg class="btn__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
const ARROW_PREV =
  '<svg class="btn__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>';

const ICONS = {
  extract:
    '<path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/><circle cx="12" cy="12" r="3.2"/>',
  adjust:
    '<path d="M4 8h10M18 8h2M4 16h4M12 16h8"/><circle cx="16" cy="8" r="2"/><circle cx="10" cy="16" r="2"/>',
  variations: '<path d="M4 6h16M4 12h16M4 18h16" />',
  grid: '<rect x="3.5" y="3.5" width="7" height="7" rx="1"/><rect x="13.5" y="3.5" width="7" height="7" rx="1"/><rect x="3.5" y="13.5" width="7" height="7" rx="1"/><rect x="13.5" y="13.5" width="7" height="7" rx="1"/>',
  text: '<path d="M5 7h14M5 12h10M5 17h7"/>',
  json: '<path d="M9 4.5c-2 0-2.5 1-2.5 3v2c0 1.5-.7 2.5-2 3 1.3.5 2 1.5 2 3v3c0 2 .5 3 2.5 3M15 4.5c2 0 2.5 1 2.5 3v2c0 1.5.7 2.5 2 3-1.3.5-2 1.5-2 3v3c0 2-.5 3-2.5 3"/>',
  share:
    '<circle cx="17" cy="6" r="2.5"/><circle cx="7" cy="12" r="2.5"/><circle cx="17" cy="18" r="2.5"/><path d="M9.2 10.8l5.6-3.2M9.2 13.2l5.6 3.2"/>',
};

const STUDIO_ICON =
  '<svg class="btn__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="2.5"/><path d="M12 3v3.2M12 17.8V21M3 12h3.2M17.8 12H21M5.6 5.6l2.3 2.3M16.1 16.1l2.3 2.3M18.4 5.6l-2.3 2.3M7.9 16.1l-2.3 2.3"/></svg>';

const SWITCH_ICON =
  '<svg class="btn__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7.5a2 2 0 0 1 2-2h4l2 2.5h6a2 2 0 0 1 2 2v1"/><path d="M20 9.5H3l2 8a2 2 0 0 0 2 1.5h10a2 2 0 0 0 2-1.6z"/></svg>';

/** How many dimensions the adjust view shows before "Show all". */
const PRIMARY_DIMENSION_COUNT = 5;

function icon(name) {
  return `<svg class="tab__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ""}</svg>`;
}

/**
 * App shell: the profile bar, the four-step bar, the welcome screen and the
 * nine views.
 *
 * It owns only the things that are not a view of their own: rebuilding the
 * dimension grid when the set of cards changes, and switching views. Every
 * view subscribes to the store for its own content.
 */
export class LatentDimensionApp extends HTMLElement {
  connectedCallback() {
    this._wasEmpty = false;
    // Remember the last view used inside each step, so jumping between step
    // buttons returns to where the user was rather than to the first view.
    this._lastView = Object.fromEntries(STEPS.map((step) => [step.id, step.views[0]]));
    // The longer step explanation starts collapsed; the user's choice is kept
    // while moving between steps. The one-line subtitle is always visible.
    this._infoOpen = false;
    this.render();
    this._unsubscribe = store.subscribe((change) => this._onChange(change));
    this._onKeydown = (event) => this._handleShortcut(event);
    document.addEventListener("keydown", this._onKeydown);
  }

  disconnectedCallback() {
    this._unsubscribe?.();
    document.removeEventListener("keydown", this._onKeydown);
  }

  /** `/` jumps to the dimension search; typing in a field is never hijacked. */
  _handleShortcut(event) {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.key !== "/" || store.state.activeTab !== "adjust") return;
    const target = event.target;
    const typing =
      target instanceof HTMLElement &&
      (target.matches("input, textarea, select") || target.isContentEditable);
    if (typing) return;
    const search = this.querySelector("#dimension-search");
    if (!search) return;
    event.preventDefault();
    search.focus();
    search.select?.();
  }

  /**
   * Same-document view transition for step switches where the platform
   * supports it. Static update when the user prefers reduced motion or the API
   * is missing, so the app never depends on it.
   */
  _runViewTransition(update) {
    const reduced =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (typeof document.startViewTransition !== "function" || reduced) {
      update();
      return;
    }
    try {
      document.startViewTransition(() => update());
    } catch {
      update();
    }
  }

  _onChange(change) {
    if (change.kind === "structure") {
      if (change.reason === "filter") {
        this._renderDimensions();
        this._syncFilterUi();
      } else {
        // A new profile rebuilt every card. If focus was inside this element it
        // is about to be destroyed, so move it to the active tab; a user acting
        // from elsewhere keeps focus where it is.
        const hadFocus = this.contains(document.activeElement);
        this.render({ focusTab: hadFocus });
        if (change.reason === "import") {
          // The import button is gone with the old DOM; hand the keyboard user
          // the one action that follows a successful load.
          this.querySelector("[data-go-adjust]")?.focus({ preventScroll: true });
        }
      }
      return;
    }
    if (change.kind === "ui") {
      if (change.reason === "tab") this._runViewTransition(() => this._activateTab());
      if (change.reason === "locale") {
        // Re-rendering is required to translate the shell, but only pull focus
        // to the tablist when the focused control lived inside the app. A user
        // changing language in the header must keep focus on the selector.
        this.render({ focusTab: this.contains(document.activeElement) });
      }
    }
  }

  _loadPresetById(id) {
    const preset = store.state.presets.find((item) => item.id === id);
    if (!preset) return;
    store.loadProfile(preset.profile, {
      presetId: preset.id,
      selectedIndex: preset.selectedIndex,
      reason: "profile",
    });
    store.setActiveTab("adjust");
  }

  render({ focusTab = false } = {}) {
    const activeStep = stepForView(store.state.activeTab);
    const viewSignature = activeStep ? activeStep.views.join(" ") : "";
    const introSignature = activeStep?.id ?? store.state.activeTab;

    this.innerHTML = `
      <div class="studio">
        ${this._profileMarkup()}

        <section class="studio-card" aria-label="${escapeHtml(t("tabs.label"))}">
          ${this._stepbarMarkup()}
          <div class="stepabout" data-step-about data-signature="${introSignature}">${this._introMarkup()}</div>
          <div class="viewbar" data-viewbar data-signature="${viewSignature}">${this._viewTabsMarkup()}</div>
          <div class="studio-body">
            ${this._panels()}
          </div>
          <div class="studio-footer" data-step-footer>${this._footerMarkup()}</div>
        </section>
      </div>
    `;

    this._bind();
    this._renderDimensions();
    this._syncFilterUi();
    this._activateTab();

    if (focusTab) {
      this.querySelector(`#tab-${store.state.activeTab}`)?.focus({ preventScroll: true });
    }
  }

  /**
   * The profile bar says what is loaded and offers one action: switch profile.
   * With nothing loaded it names the state instead of pretending a profile
   * exists, so the user is not met by an unexplained preset.
   */
  _profileMarkup() {
    const profile = store.profile;
    const has = store.hasProfile;
    const currentPreset = store.state.presets.find(
      (preset) => preset.id === store.state.currentPresetId,
    );
    const title = has
      ? currentPreset
        ? presetText(currentPreset, "title", getLocale())
        : profile.title || t("profile.unnamed")
      : t("profile.noneTitle");
    const meta = has ? profile.focus_instruction || t("profile.focusNone") : t("profile.noneHint");
    const count = profile.latent_dimensions.length;

    return `
      <section class="profile-bar${has ? "" : " is-empty"}" aria-labelledby="profile-heading">
        <div class="profile-id">
          <span class="profile-icon" aria-hidden="true">${STUDIO_ICON}</span>
          <div>
            <div class="profile-title-row">
              <span class="eyebrow">${escapeHtml(t(has ? "profile.loaded" : "profile.none"))}</span>
              <h2 class="profile-title" id="profile-heading">${escapeHtml(title)}</h2>
              ${
                has
                  ? `<span class="pill pill--slate">${escapeHtml(
                      presetCategoryText(profile.category, getLocale()),
                    )}</span>`
                  : ""
              }
            </div>
            <p class="profile-meta">
              ${
                has
                  ? `<span>${escapeHtml(t("profile.dimensions", { count }))}</span>
                     <span aria-hidden="true">•</span>`
                  : ""
              }
              <em>${escapeHtml(meta)}</em>
            </p>
          </div>
        </div>
        <div class="profile-actions">
          <button type="button" class="btn btn--sm" data-action="switch-profile">
            ${SWITCH_ICON}<span>${escapeHtml(t(has ? "profile.switch" : "profile.choose"))}</span>
          </button>
        </div>
      </section>
    `;
  }

  /**
   * The four numbered steps. The example library is no longer a fifth item in
   * this row: it is a choice on the welcome screen and a panel behind "Switch
   * profile".
   */
  _stepbarMarkup() {
    const activeStep = stepForView(store.state.activeTab);

    return `
      <nav class="stepbar" aria-label="${escapeHtml(t("steps.label"))}">
        <ol class="stepbar__list">
          ${STEPS.map(
            (step, index) => `
            <li>
              <button
                type="button"
                class="step"
                data-step="${step.id}"
                ${activeStep?.id === step.id ? 'aria-current="step"' : ""}
              >
                <span class="step__num" aria-hidden="true">${index + 1}</span>
                <span class="step__label">${escapeHtml(t(`steps.${step.id}`))}</span>
                <span class="sr-only" data-step-done hidden></span>
              </button>
            </li>`,
          ).join("")}
        </ol>
      </nav>
    `;
  }

  /**
   * A short, always-visible subtitle for the current step, plus an optional
   * longer explanation. The subtitle answers "where am I?" without a click;
   * the disclosure keeps the detail available for a first-time user.
   */
  _introMarkup() {
    if (store.state.activeTab === WELCOME_VIEW) return "";

    const step = stepForView(store.state.activeTab);
    // The library is a standalone view; its texts live under "library".
    const key = step ? step.id : "library";
    const open = this._infoOpen;

    return `
      <p class="stepabout__subtitle">${escapeHtml(t(`steps.subtitle.${key}`))}</p>
      <button
        type="button"
        class="stepabout__toggle"
        data-info-toggle
        aria-expanded="${open}"
        aria-controls="step-about-panel"
      >
        <svg class="stepabout__icon" viewBox="0 0 16 16" aria-hidden="true">
          <circle cx="8" cy="8" r="6.6" fill="none" stroke="currentColor" stroke-width="1.4" />
          <path d="M8 7.1v4.2" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" />
          <circle cx="8" cy="4.7" r="0.95" fill="currentColor" />
        </svg>
        <span>${escapeHtml(t("steps.more"))}</span>
        <svg class="stepabout__chevron" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M2.5 4.5 6 8l3.5-3.5" />
        </svg>
      </button>
      <div class="stepabout__panel" id="step-about-panel" ${open ? "" : "hidden"}>
        <p>${escapeHtml(t(`steps.about.${key}`))}</p>
      </div>
    `;
  }

  /**
   * Secondary tabs, rendered only when the active step holds more than one
   * view (Try and Use). A single-view step needs no extra navigation.
   */
  _viewTabsMarkup() {
    const step = stepForView(store.state.activeTab);
    if (!step || step.views.length < 2) return "";

    return `
      <div class="tablist" role="tablist" aria-label="${escapeHtml(t("steps.subviews"))}">
        ${step.views.map((id) => this._tabMarkup(id)).join("")}
      </div>
    `;
  }

  /**
   * Navigation only: the step's one-line subtitle and the step names already
   * say where you are, so the footer does not repeat them.
   */
  _footerMarkup() {
    const view = store.state.activeTab;
    if (view === WELCOME_VIEW) return "";

    const step = stepForView(view);

    if (!step) {
      return `
        <div class="stepfooter">
          <div class="stepfooter__nav">
            <button type="button" class="btn btn--primary btn--sm" data-step-next="adjust">
              <span>${escapeHtml(t("steps.libraryNext"))}</span>${ARROW_NEXT}
            </button>
          </div>
        </div>
      `;
    }

    const previousId = adjacentStep(step.id, -1);
    const nextId = adjacentStep(step.id, 1);
    const blocked = step.id === "start" && !store.hasProfile;

    return `
      <div class="stepfooter">
        <div class="stepfooter__nav">
          ${
            previousId
              ? `<button type="button" class="btn btn--ghost btn--sm" data-step-prev="${previousId}">
                   ${ARROW_PREV}<span>${escapeHtml(
                     t("steps.previousStep", { step: t(`steps.${previousId}`) }),
                   )}</span>
                 </button>`
              : ""
          }
          ${
            nextId
              ? `<button
                   type="button"
                   class="btn btn--primary btn--sm"
                   data-step-next="${nextId}"
                   ${blocked ? 'disabled aria-describedby="step-next-hint"' : ""}
                 >
                   <span>${escapeHtml(
                     t("steps.nextStep", { step: t(`steps.${nextId}`) }),
                   )}</span>${ARROW_NEXT}
                 </button>
                 ${blocked ? `<span class="sr-only" id="step-next-hint">${escapeHtml(t("steps.nextNeedsProfile"))}</span>` : ""}`
              : `<button type="button" class="btn btn--ghost btn--sm" data-step-next="start">
                   <span>${escapeHtml(t("steps.restart"))}</span>${ARROW_NEXT}
                 </button>`
          }
        </div>
      </div>
    `;
  }

  _tabMarkup(id) {
    const selected = store.state.activeTab === id;
    return `
      <button
        type="button"
        role="tab"
        id="tab-${id}"
        data-tab="${id}"
        aria-selected="${selected}"
        aria-controls="panel-${id}"
        tabindex="${selected ? "0" : "-1"}"
        class="tab"
      >
        ${icon(id)}
        <span>${escapeHtml(t(`tabs.${id}`))}</span>
      </button>
    `;
  }

  /** The front door: three ways in, named after the three user goals. */
  _welcomeMarkup() {
    const presets = store.state.presets.slice(0, 3);
    const loop = ["loop1", "loop2", "loop3"];

    return `
      <div class="welcome">
        <div class="welcome__head">
          <h2 class="welcome__title">${escapeHtml(t("welcome.title"))}</h2>
          <p class="welcome__lead">${escapeHtml(t("welcome.lead"))}</p>
        </div>

        <ol class="welcome__loop" aria-label="${escapeHtml(t("welcome.loopLabel"))}">
          ${loop
            .map(
              (key, index) => `
              <li class="welcome__loop-item">
                <span class="welcome__loop-num" aria-hidden="true">${index + 1}</span>
                <span>${escapeHtml(t(`welcome.${key}`))}</span>
              </li>`,
            )
            .join("")}
        </ol>

        <div class="welcome__choices">
          <article class="welcome-card">
            <h3 class="welcome-card__title">${escapeHtml(t("welcome.examplesTitle"))}</h3>
            <p class="welcome-card__hint">${escapeHtml(t("welcome.examplesHint"))}</p>
            <div class="welcome-card__examples">
              ${presets
                .map(
                  (preset) => `
                  <button type="button" class="chip" data-preset="${escapeHtml(preset.id)}">
                    ${escapeHtml(presetText(preset, "title", getLocale()))}
                  </button>`,
                )
                .join("")}
            </div>
            <button type="button" class="btn btn--ghost btn--sm" data-action="browse-examples">
              ${escapeHtml(t("welcome.browse"))}
            </button>
          </article>

          <article class="welcome-card">
            <h3 class="welcome-card__title">${escapeHtml(t("welcome.ownTitle"))}</h3>
            <p class="welcome-card__hint">${escapeHtml(t("welcome.ownHint"))}</p>
            <button type="button" class="btn btn--primary btn--sm" data-action="start-own">
              ${escapeHtml(t("welcome.ownAction"))}${ARROW_NEXT}
            </button>
          </article>

          <article class="welcome-card">
            <h3 class="welcome-card__title">${escapeHtml(t("welcome.jsonTitle"))}</h3>
            <p class="welcome-card__hint">${escapeHtml(t("welcome.jsonHint"))}</p>
            <button type="button" class="btn btn--sm" data-action="paste-json">
              ${escapeHtml(t("welcome.jsonAction"))}
            </button>
          </article>
        </div>
      </div>
    `;
  }

  _panels() {
    const categories = ["all", "tone", "intellectual", "subject", "pacing", "visual"];

    return `
      <section class="panel" id="panel-welcome" aria-label="${escapeHtml(t("welcome.title"))}">
        ${this._welcomeMarkup()}
      </section>

      <section role="tabpanel" id="panel-extract" aria-label="${escapeHtml(t("tabs.extract"))}" class="panel" tabindex="0" hidden>
        <extraction-studio></extraction-studio>
      </section>

      <section role="tabpanel" id="panel-adjust" aria-label="${escapeHtml(t("tabs.adjust"))}" class="panel" tabindex="0" hidden>
        <div class="panel-head">
          <div>
            <h2 class="panel-title">${escapeHtml(t("adjust.title"))}</h2>
            <p class="panel-subtitle panel-subtitle--hint">${escapeHtml(t("adjust.variationHint"))}</p>
          </div>
        </div>

        <div class="filterbar">
          <div class="filter-group">
            <span class="filter-label" id="filter-label">${escapeHtml(t("adjust.filterLabel"))}</span>
            <div class="filter-pills" role="group" aria-labelledby="filter-label">
              ${categories
                .map(
                  (category) => `
                    <button type="button" class="filter-pill" data-category="${category}" aria-pressed="false">
                      ${escapeHtml(t(category === "all" ? "adjust.all" : `categories.${category}`))}
                    </button>`,
                )
                .join("")}
            </div>
          </div>

          <div class="search">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
              <circle cx="11" cy="11" r="6.5" />
              <path d="M16 16l4.5 4.5" />
            </svg>
            <label class="sr-only" for="dimension-search">${escapeHtml(t("adjust.searchLabel"))}</label>
            <input
              class="input"
              id="dimension-search"
              type="search"
              autocomplete="off"
              aria-keyshortcuts="/"
              placeholder="${escapeHtml(t("adjust.searchPlaceholder"))}"
              value="${escapeHtml(store.state.searchQuery)}"
            />
          </div>
        </div>

        <div class="dimension-grid" data-dimension-grid></div>
        <p class="empty-state" data-empty hidden>${escapeHtml(t("adjust.empty"))}</p>

        <div class="grid-more" data-grid-more hidden>
          <button type="button" class="btn btn--ghost btn--sm" data-show-all aria-expanded="false"></button>
        </div>
      </section>

      <section role="tabpanel" id="panel-variations" aria-labelledby="tab-variations" class="panel" tabindex="0" hidden>
        <variations-table></variations-table>
      </section>

      <section role="tabpanel" id="panel-grid" aria-labelledby="tab-grid" class="panel" tabindex="0" hidden>
        <grid-matrix></grid-matrix>
      </section>

      <section role="tabpanel" id="panel-text" aria-labelledby="tab-text" class="panel" tabindex="0" hidden>
        <prompt-output-panel view="text"></prompt-output-panel>
      </section>

      <section role="tabpanel" id="panel-json" aria-labelledby="tab-json" class="panel" tabindex="0" hidden>
        <prompt-output-panel view="json" download></prompt-output-panel>
      </section>

      <section role="tabpanel" id="panel-presets" aria-label="${escapeHtml(t("tabs.presets"))}" class="panel" tabindex="0" hidden>
        <preset-library></preset-library>
      </section>

      <section role="tabpanel" id="panel-share" aria-labelledby="tab-share" class="panel" tabindex="0" hidden>
        <style-sharing></style-sharing>
      </section>
    `;
  }

  _activateTab() {
    const active = store.state.activeTab;
    const step = stepForView(active);
    const stepId = step?.id ?? null;

    // Remember the view inside its step, so a step button is a return point.
    if (step) this._lastView[step.id] = active;

    // Capture before the view strip is rebuilt: the focused node may be
    // detached by the innerHTML replacement below.
    const focusedTab = document.activeElement?.closest?.('[role="tab"]');

    const currentIndex = step ? STEPS.findIndex((item) => item.id === step.id) : -1;
    this.querySelectorAll("[data-step]").forEach((button) => {
      const isCurrent = button.dataset.step === stepId;
      const index = STEPS.findIndex((item) => item.id === button.dataset.step);
      // Past steps, and step 1 once a profile exists, read as done.
      const done =
        !isCurrent &&
        (index < currentIndex || (button.dataset.step === "start" && store.hasProfile));

      if (isCurrent) button.setAttribute("aria-current", "step");
      else button.removeAttribute("aria-current");
      button.toggleAttribute("data-done", done);

      const num = button.querySelector(".step__num");
      if (num) num.textContent = done ? "✓" : String(index + 1);
      const hint = button.querySelector("[data-step-done]");
      if (hint) {
        hint.hidden = !done;
        hint.textContent = done ? ` (${t("steps.done")})` : "";
      }
    });

    // The subtitle belongs to the step, so refresh it when the step changes
    // while keeping the user's open/collapsed choice.
    const about = this.querySelector("[data-step-about]");
    if (about) {
      const signature = stepId ?? active;
      if (about.dataset.signature !== signature) {
        about.innerHTML = this._introMarkup();
        about.dataset.signature = signature;
      }
    }

    // The view strip differs per step. Rebuild only when the step changed;
    // rebuilding on every activation would drop keyboard focus.
    const viewbar = this.querySelector("[data-viewbar]");
    if (viewbar) {
      const signature = step ? step.views.join(" ") : "";
      if (viewbar.dataset.signature !== signature) {
        viewbar.innerHTML = this._viewTabsMarkup();
        viewbar.dataset.signature = signature;
      }
    }

    this.querySelectorAll('[role="tab"]').forEach((tab) => {
      const selected = tab.dataset.tab === active;
      tab.setAttribute("aria-selected", String(selected));
      tab.tabIndex = selected ? 0 : -1;
      tab.classList.toggle("is-active", selected);
    });

    this.querySelectorAll(".panel").forEach((panel) => {
      panel.hidden = panel.id !== `panel-${active}`;
    });

    const footer = this.querySelector("[data-step-footer]");
    if (footer) footer.innerHTML = this._footerMarkup();

    if (focusedTab && focusedTab.dataset.tab !== active) {
      this.querySelector(`#tab-${active}`)?.focus({ preventScroll: true });
    }

    // On narrow screens the view strip scrolls horizontally; keep the active
    // tab visible without moving the page itself.
    const strip = this.querySelector("[data-viewbar]");
    const activeTab = this.querySelector(`#tab-${active}`);
    if (strip && activeTab && strip.scrollWidth > strip.clientWidth) {
      const left = activeTab.offsetLeft;
      const right = left + activeTab.offsetWidth;
      if (left < strip.scrollLeft) strip.scrollLeft = left - 8;
      if (right > strip.scrollLeft + strip.clientWidth) {
        strip.scrollLeft = right - strip.clientWidth + 8;
      }
    }
  }

  /** Move to a step, remembering which view inside it the user last used. */
  _goToStep(stepId, { focus = false } = {}) {
    const views = viewsForStep(stepId);
    if (views.length === 0) return;

    const remembered = this._lastView[stepId];
    store.setActiveTab(views.includes(remembered) ? remembered : views[0]);

    if (focus) {
      this.querySelector(`[data-step="${stepId}"]`)?.focus({ preventScroll: true });
    }
  }

  _renderDimensions() {
    const grid = this.querySelector("[data-dimension-grid]");
    if (!grid) return;

    const ranked = store.rankedDimensions();
    const filtering =
      store.state.searchQuery.trim() !== "" || store.state.categoryFilter !== "all";
    const showAll = store.state.showAllDimensions || filtering;

    // Most important first; the long tail waits behind one explicit action.
    const items = showAll ? ranked : ranked.slice(0, PRIMARY_DIMENSION_COUNT);

    grid.replaceChildren();
    for (const { index } of items) {
      const card = document.createElement("dimension-card");
      card.dataset.index = String(index);
      grid.append(card);
    }

    const empty = this.querySelector("[data-empty]");
    if (empty) {
      // Free step navigation means Adjust can be opened before a profile
      // exists; say that instead of blaming a search that never ran.
      empty.textContent = t(store.hasProfile ? "adjust.empty" : "adjust.emptyNone");
      empty.hidden = ranked.length > 0;
    }

    const more = this.querySelector("[data-grid-more]");
    const button = more?.querySelector("[data-show-all]");
    if (more && button) {
      // A search or filter already shows every match, so the toggle rests.
      more.hidden = filtering || ranked.length <= PRIMARY_DIMENSION_COUNT;
      button.hidden = filtering;
      button.textContent = store.state.showAllDimensions
        ? t("adjust.showLess")
        : t("adjust.showAll", { count: ranked.length });
      button.setAttribute("aria-expanded", String(store.state.showAllDimensions));
    }

    // Announce the transition to an empty result once, so a screen-reader user
    // knows the search did something even though no card appeared. With no
    // profile loaded at all there is nothing to announce.
    const isEmpty = store.hasProfile && ranked.length === 0;
    if (isEmpty && !this._wasEmpty) announce(t("adjust.empty"));
    this._wasEmpty = isEmpty;
  }

  _syncFilterUi() {
    this.querySelectorAll("[data-category]").forEach((pill) => {
      const selected = pill.dataset.category === store.state.categoryFilter;
      pill.setAttribute("aria-pressed", String(selected));
    });

    const search = this.querySelector("#dimension-search");
    if (search && document.activeElement !== search) {
      search.value = store.state.searchQuery;
    }
  }

  _bind() {
    const stepbar = this.querySelector(".stepbar");

    stepbar?.addEventListener("click", (event) => {
      const stepButton = event.target.closest("[data-step]");
      if (stepButton) this._goToStep(stepButton.dataset.step);
    });

    // Arrow keys move focus between the step buttons; the focused button is
    // activated with Enter or Space through the click handler above.
    stepbar?.addEventListener("keydown", (event) => {
      if (!["ArrowRight", "ArrowLeft", "Home", "End"].includes(event.key)) return;
      const buttons = [...stepbar.querySelectorAll(".step")];
      const current = buttons.indexOf(event.target.closest(".step"));
      if (current < 0) return;

      event.preventDefault();
      let next = current;
      if (event.key === "Home") next = 0;
      else if (event.key === "End") next = buttons.length - 1;
      else {
        const offset = event.key === "ArrowRight" ? 1 : -1;
        next = (current + offset + buttons.length) % buttons.length;
      }
      buttons[next].focus();
    });

    // Delegated, because the view strip is replaced when the step changes.
    const viewbar = this.querySelector("[data-viewbar]");
    viewbar?.addEventListener("click", (event) => {
      const tab = event.target.closest('[role="tab"]');
      if (tab) store.setActiveTab(tab.dataset.tab);
    });

    viewbar?.addEventListener("keydown", (event) => {
      const tabs = [...viewbar.querySelectorAll('[role="tab"]')];
      const current = tabs.indexOf(event.target.closest('[role="tab"]'));
      if (current < 0) return;

      let next = null;
      if (event.key === "ArrowRight") next = (current + 1) % tabs.length;
      if (event.key === "ArrowLeft") next = (current - 1 + tabs.length) % tabs.length;
      if (event.key === "Home") next = 0;
      if (event.key === "End") next = tabs.length - 1;
      if (next === null) return;

      event.preventDefault();
      const nextTab = tabs[next];
      store.setActiveTab(nextTab.dataset.tab);
      nextTab.focus();
    });

    // The (i) disclosure: flip the panel without re-rendering, so the focused
    // toggle button keeps its place.
    this.querySelector("[data-step-about]")?.addEventListener("click", (event) => {
      if (!event.target.closest("[data-info-toggle]")) return;
      this._infoOpen = !this._infoOpen;

      const host = this.querySelector("[data-step-about]");
      host
        ?.querySelector("[data-info-toggle]")
        ?.setAttribute("aria-expanded", String(this._infoOpen));
      const panel = host?.querySelector(".stepabout__panel");
      if (panel) panel.hidden = !this._infoOpen;
    });

    this.querySelector("[data-step-footer]")?.addEventListener("click", (event) => {
      const nextButton = event.target.closest("[data-step-next]");
      if (nextButton && !nextButton.disabled) {
        this._goToStep(nextButton.dataset.stepNext, { focus: true });
        return;
      }
      const previousButton = event.target.closest("[data-step-prev]");
      if (previousButton) {
        this._goToStep(previousButton.dataset.stepPrev, { focus: true });
      }
    });

    this.querySelectorAll("[data-category]").forEach((pill) => {
      pill.addEventListener("click", () =>
        store.setCategoryFilter(pill.dataset.category),
      );
    });

    this.querySelector("#dimension-search")?.addEventListener("input", (event) => {
      store.setSearchQuery(event.target.value);
    });

    this.querySelector("#dimension-search")?.addEventListener("keydown", (event) => {
      if (event.key !== "Escape" || event.target.value === "") return;
      event.preventDefault();
      event.target.value = "";
      store.setSearchQuery("");
    });

    this.querySelector("[data-show-all]")?.addEventListener("click", () => {
      store.setShowAllDimensions(!store.state.showAllDimensions);
    });

    // One action in the profile bar: switch profile, which opens the library.
    this.querySelector(".profile-bar")?.addEventListener("click", (event) => {
      if (event.target.closest('[data-action="switch-profile"]')) {
        store.setActiveTab(LIBRARY_VIEW);
      }
    });

    this.querySelector(".welcome")?.addEventListener("click", (event) => {
      const presetButton = event.target.closest("[data-preset]");
      if (presetButton) {
        this._loadPresetById(presetButton.dataset.preset);
        return;
      }

      const action = event.target.closest("[data-action]")?.dataset.action;
      if (action === "browse-examples") {
        store.setActiveTab(LIBRARY_VIEW);
        return;
      }
      if (action === "start-own") {
        store.setActiveTab("extract");
        return;
      }
      if (action === "paste-json") {
        store.setActiveTab("extract");
        const field = this.querySelector("[data-json-import]");
        field?.focus({ preventScroll: true });
        field?.scrollIntoView({ block: "center" });
      }
    });
  }
}

if (!customElements.get("latent-dimension-app")) {
  customElements.define("latent-dimension-app", LatentDimensionApp);
}
