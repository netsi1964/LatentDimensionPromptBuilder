/**
 * <ldpb-select> — a styled, accessible dropdown.
 *
 * Why a custom element: the native chevron cannot be moved away from the border
 * with padding, and the list needs the same visual language as the rest of the
 * studio. This element keeps the ARIA combobox pattern, keyboard support and
 * the Popover API (top layer, Escape, light dismiss) instead of drawing its own
 * floating layer.
 *
 * Usage (light DOM, so the design tokens and fonts apply):
 *   const select = document.createElement("ldpb-select");
 *   select.setAttribute("label", "Dimension");
 *   select.options = [{ value: "0", label: "Colour" }];
 *   select.value = "0";
 *   select.addEventListener("change", () => console.log(select.value));
 */
let nextId = 0;

export class LdpbSelect extends HTMLElement {
  static get observedAttributes() {
    return ["value", "label", "placeholder", "compact", "disabled"];
  }

  constructor() {
    super();
    this._options = [];
    this._value = "";
    this._activeIndex = -1;
    this._openFallback = false;
    this._wasOpenAtPointerDown = false;
    this._uid = `ldpb-select-${(nextId += 1)}`;
    this._onDocumentPointer = this._onDocumentPointer.bind(this);
    this._reposition = this._reposition.bind(this);
    this._onListToggle = this._onListToggle.bind(this);
  }

  connectedCallback() {
    if (this._rendered) return;
    this._rendered = true;
    this._render();
    this._bind();
    this._sync();
  }

  disconnectedCallback() {
    document.removeEventListener("pointerdown", this._onDocumentPointer, true);
    window.removeEventListener("resize", this._reposition);
    window.removeEventListener("scroll", this._reposition, true);
    this._list?.removeEventListener("toggle", this._onListToggle);
  }

  attributeChangedCallback(name, oldValue, newValue) {
    if (!this._rendered || oldValue === newValue) return;
    if (name === "value") {
      this._value = newValue ?? "";
      this._sync();
    }
    if (name === "label") this._syncLabel();
    if (name === "disabled") this._syncDisabled();
    if (name === "compact") this._list?.toggleAttribute("data-compact", this.hasAttribute("compact"));
  }

  get value() {
    return this._value;
  }

  set value(value) {
    this._value = String(value ?? "");
    if (this._rendered) this._sync();
  }

  get options() {
    return this._options.slice();
  }

  set options(list) {
    this._options = Array.isArray(list)
      ? list.map((option) => ({
          value: String(option.value ?? ""),
          label: String(option.label ?? option.value ?? ""),
        }))
      : [];
    if (!this._rendered) return;
    this._renderOptions();
    this._sync();
  }

  get label() {
    return this.getAttribute("label") || "";
  }

  set label(value) {
    this.setAttribute("label", String(value ?? ""));
  }

  get disabled() {
    return this.hasAttribute("disabled");
  }

  set disabled(value) {
    this.toggleAttribute("disabled", Boolean(value));
  }

  focus(options) {
    this._control?.focus(options);
  }

  _render() {
    this.innerHTML = `
      <button
        type="button"
        class="ldpb-select__control"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded="false"
        aria-controls="${this._uid}-list"
      >
        <span class="ldpb-select__value"></span>
        <svg class="ldpb-select__chevron" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M2.5 4.5 6 8l3.5-3.5" />
        </svg>
      </button>
      <ul class="ldpb-select__list" id="${this._uid}-list" role="listbox" popover="auto"></ul>
    `;

    this._control = this.querySelector(".ldpb-select__control");
    this._list = this.querySelector(".ldpb-select__list");
    this._valueNode = this.querySelector(".ldpb-select__value");
    this._list.toggleAttribute("data-compact", this.hasAttribute("compact"));
    this._renderOptions();
  }

  _renderOptions() {
    if (!this._list) return;
    this._list.replaceChildren();

    this._options.forEach((option, index) => {
      const item = document.createElement("li");
      item.className = "ldpb-select__option";
      item.id = `${this._uid}-option-${index}`;
      item.setAttribute("role", "option");
      item.dataset.value = option.value;

      const text = document.createElement("span");
      text.className = "ldpb-select__option-label";
      text.textContent = option.label;

      const check = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      check.setAttribute("class", "ldpb-select__check");
      check.setAttribute("viewBox", "0 0 12 12");
      check.setAttribute("aria-hidden", "true");
      const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
      path.setAttribute("d", "M2 6.2 4.7 9 10 3.4");
      path.setAttribute("fill", "none");
      path.setAttribute("stroke", "currentColor");
      path.setAttribute("stroke-width", "1.8");
      path.setAttribute("stroke-linecap", "round");
      path.setAttribute("stroke-linejoin", "round");
      check.append(path);

      item.append(text, check);
      this._list.append(item);
    });
  }

  _bind() {
    this._control.addEventListener("pointerdown", () => {
      // An auto popover light-dismisses on pointerdown, so by the time the click
      // fires the list is already closed. Remember that the pointer went down
      // while it was open, otherwise the click would reopen it immediately and
      // the control could never close the list.
      this._wasOpenAtPointerDown = this._isOpen();
    });

    this._control.addEventListener("click", () => {
      if (this.disabled) return;
      const wasOpen = this._wasOpenAtPointerDown;
      this._wasOpenAtPointerDown = false;
      if (wasOpen && !this._isOpen()) return;
      if (this._isOpen()) this._close();
      else this._open();
    });

    this._control.addEventListener("keydown", (event) => this._onKeydown(event));

    this._list.addEventListener("click", (event) => {
      const option = event.target.closest('[role="option"]');
      if (!option) return;
      this._selectByElement(option);
    });

    this._list.addEventListener("pointermove", (event) => {
      const option = event.target.closest('[role="option"]');
      if (!option) return;
      this._setActive(this._indexOfElement(option));
    });

    this._list.addEventListener("toggle", this._onListToggle);
    window.addEventListener("resize", this._reposition);
    window.addEventListener("scroll", this._reposition, true);
    document.addEventListener("pointerdown", this._onDocumentPointer, true);
  }

  _onListToggle(event) {
    const open = event.newState === "open";
    this._setOpenState(open);
    if (open) this._reposition();
  }

  _setOpenState(open) {
    this.toggleAttribute("data-open", open);
    this._control.setAttribute("aria-expanded", String(open));
    if (!open) {
      this._control.removeAttribute("aria-activedescendant");
      this._setActive(-1);
    }
  }

  _onDocumentPointer(event) {
    if (!this._isOpen()) return;
    if (this.contains(event.target)) return;
    this._close();
  }

  _onKeydown(event) {
    if (this.disabled) return;

    const open = this._isOpen();
    if (event.key === "Enter" || event.key === " " || event.key === "Spacebar") {
      event.preventDefault();
      if (!open) this._open();
      else if (this._activeIndex >= 0) this._selectByIndex(this._activeIndex);
      else this._close();
      return;
    }

    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) {
        this._open();
        return;
      }
      const direction = event.key === "ArrowDown" ? 1 : -1;
      this._moveActive(direction);
      return;
    }

    if (event.key === "Home" || event.key === "End") {
      if (!open) return;
      event.preventDefault();
      this._setActive(event.key === "Home" ? 0 : this._options.length - 1);
      return;
    }

    if (event.key === "Escape") {
      if (!open) return;
      event.preventDefault();
      this._close();
      return;
    }

    if (event.key === "Tab") {
      if (open) this._close();
      return;
    }

    // Typeahead: jump to the first option that starts with the typed letter.
    if (event.key.length === 1 && !event.metaKey && !event.ctrlKey && !event.altKey) {
      const letter = event.key.toLowerCase();
      const start = open ? this._activeIndex + 1 : 0;
      for (let offset = 0; offset < this._options.length; offset += 1) {
        const index = (start + offset) % this._options.length;
        if (this._options[index].label.toLowerCase().startsWith(letter)) {
          if (!open) this._open();
          this._setActive(index);
          return;
        }
      }
    }
  }

  _moveActive(direction) {
    if (this._options.length === 0) return;
    const start = this._activeIndex < 0 ? (direction === 1 ? -1 : 0) : this._activeIndex;
    let next = start + direction;
    if (next < 0) next = this._options.length - 1;
    if (next >= this._options.length) next = 0;
    this._setActive(next);
  }

  _setActive(index) {
    this._activeIndex = index;
    for (const option of this._list.querySelectorAll('[role="option"]')) {
      const active = Number(option.id.split("-").pop()) === index;
      option.toggleAttribute("data-active", active);
    }
    if (index >= 0) {
      this._control.setAttribute("aria-activedescendant", `${this._uid}-option-${index}`);
      const option = this._list.querySelector(`#${this._uid}-option-${index}`);
      option?.scrollIntoView({ block: "nearest" });
    } else {
      this._control.removeAttribute("aria-activedescendant");
    }
  }

  _indexOfElement(element) {
    return Number(element.id.split("-").pop());
  }

  _selectByElement(element) {
    this._selectByIndex(this._indexOfElement(element));
  }

  _selectByIndex(index) {
    const option = this._options[index];
    if (!option) return;
    this._value = option.value;
    this._sync();
    this._close();
    this._control.focus();
    this.dispatchEvent(
      new CustomEvent("change", { bubbles: true, detail: { value: option.value } }),
    );
  }

  _open() {
    if (this._isOpen() || this.disabled) return;
    if (typeof this._list.showPopover === "function") {
      this._list.showPopover();
    } else {
      // Very old browsers: fall back to a positioned list without top layer.
      // The popover "toggle" event never fires here, so the open styling and
      // ARIA state are set by hand.
      this._openFallback = true;
      this._list.hidden = false;
      this.setAttribute("data-open", "");
      this._control.setAttribute("aria-expanded", "true");
      this._reposition();
    }
    const selected = this._options.findIndex((option) => option.value === this._value);
    this._setActive(selected);
  }

  _close() {
    if (typeof this._list.hidePopover === "function") {
      if (this._isOpen()) this._list.hidePopover();
    } else {
      // The fallback path has no toggle event, so reset the open state and the
      // aria/visual flags by hand. Leaving the flag set made _isOpen() report
      // true forever and every later click closed instead of opening.
      this._openFallback = false;
      this._list.hidden = true;
      this.removeAttribute("data-open");
      this._control.setAttribute("aria-expanded", "false");
      this._control.removeAttribute("aria-activedescendant");
      this._setActive(-1);
    }
  }

  _isOpen() {
    // A popover is display:none while closed and its `hidden` attribute is
    // false either way, so `hidden` cannot be used as the open test. Track the
    // fallback path explicitly and use :popover-open where the API exists.
    if (this._list?.matches?.(":popover-open")) return true;
    return this._openFallback === true;
  }

  _reposition() {
    if (!this._isOpen()) return;
    const rect = this._control.getBoundingClientRect();
    const list = this._list;
    const viewportGap = 8;
    list.style.left = `${Math.max(viewportGap, rect.left)}px`;
    list.style.width = `${Math.max(rect.width, this.hasAttribute("compact") ? 144 : rect.width)}px`;

    const needed = Math.min(240, this._options.length * 38 + 12);
    const below = window.innerHeight - rect.bottom - viewportGap;
    if (below < needed && rect.top > below) {
      list.style.top = "auto";
      list.style.bottom = `${window.innerHeight - rect.top + 6}px`;
    } else {
      list.style.bottom = "auto";
      list.style.top = `${rect.bottom + 6}px`;
    }
  }

  _sync() {
    if (!this._rendered) return;

    if (this._options.length > 0 && !this._options.some((option) => option.value === this._value)) {
      this._value = this._options[0].value;
    }

    const selected = this._options.find((option) => option.value === this._value);
    const placeholder = this.getAttribute("placeholder") || "";
    this._valueNode.textContent = selected ? selected.label : placeholder;
    this._valueNode.toggleAttribute("data-placeholder", !selected);

    for (const option of this._list.querySelectorAll('[role="option"]')) {
      option.setAttribute(
        "aria-selected",
        String(option.dataset.value === this._value),
      );
    }

    this._syncLabel();
    this._syncDisabled();
  }

  _syncLabel() {
    if (!this._rendered) return;
    const label = this.label;
    if (label) {
      this._control.setAttribute("aria-label", label);
      this._list.setAttribute("aria-label", label);
    } else {
      this._control.removeAttribute("aria-label");
      this._list.removeAttribute("aria-label");
    }
  }

  _syncDisabled() {
    if (!this._rendered) return;
    this._control.disabled = this.disabled;
    if (this.disabled) this._close();
  }
}

if (!customElements.get("ldpb-select")) {
  customElements.define("ldpb-select", LdpbSelect);
}
