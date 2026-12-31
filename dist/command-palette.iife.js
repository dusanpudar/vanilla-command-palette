(function (global) {
  "use strict";
  /**
   * Escape HTML special characters so untrusted strings render safely inside <mark> wrappers.
   *
   * @param {string} value
   * @returns {string}
   */
  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }
  
  /**
   * Compute a fuzzy match score and matched character indices for a query against text.
   * Returns null if the query is not a subsequence of text (when keywords don't match either).
   *
   * @param {string} query
   * @param {string} text
   * @param {string[]} [keywords]
   * @returns {{ score: number, indices: number[] } | null}
   */
  function fuzzyScore(query, text, keywords = []) {
    const q = String(query ?? "").trim().toLowerCase();
    const label = String(text ?? "");
    const lower = label.toLowerCase();
  
    if (!q) {
      return { score: 0, indices: [] };
    }
  
    let qi = 0;
    let score = 0;
    let consecutive = 0;
    const indices = [];
  
    for (let i = 0; i < lower.length && qi < q.length; i++) {
      if (lower[i] === q[qi]) {
        indices.push(i);
        consecutive += 1;
        // Reward consecutive characters and word-boundary matches
        const isBoundary = i === 0 || /[\s\-_/:.]/.test(lower[i - 1]);
        score += 10 + consecutive * 4 + (isBoundary ? 8 : 0);
        qi += 1;
      } else {
        consecutive = 0;
      }
    }
  
    if (qi === q.length) {
      // Prefer tighter / shorter label matches
      if (lower.startsWith(q)) score += 25;
      score -= Math.floor((label.length - q.length) * 0.25);
      return { score, indices };
    }
  
    // Fall back to keyword matching without label highlight indices
    const kwList = Array.isArray(keywords) ? keywords : [];
    for (const kw of kwList) {
      const kwLower = String(kw ?? "").toLowerCase();
      if (kwLower.includes(q)) {
        return { score: 12, indices: [] };
      }
    }
  
    return null;
  }
  
  /**
   * Wrap matched character indices in <mark> tags while escaping all HTML.
   *
   * @param {string} text
   * @param {number[]} indices
   * @returns {string}
   */
  function highlightMatch(text, indices) {
    const str = String(text ?? "");
    if (!indices || indices.length === 0) {
      return escapeHtml(str);
    }
  
    const matched = new Set(indices);
    let out = "";
    let inMark = false;
  
    for (let i = 0; i < str.length; i++) {
      const isHit = matched.has(i);
      if (isHit && !inMark) {
        out += "<mark>";
        inMark = true;
      } else if (!isHit && inMark) {
        out += "</mark>";
        inMark = false;
      }
      out += escapeHtml(str[i]);
    }
  
    if (inMark) out += "</mark>";
    return out;
  }
  
  /**
   * Filter, score, and return commands matching a search query.
   * Preserves input order when query is empty, otherwise sorts descending by match score.
   *
   * @param {Array<{ id?: string, title: string, subtitle?: string, group?: string, keywords?: string[] }>} commands
   * @param {string} query
   * @returns {Array<{ command: object, score: number, titleIndices: number[] }>}
   */
  function filterCommands(commands, query) {
    const list = (Array.isArray(commands) ? commands : []).filter(
      (c) => c && typeof c === "object"
    );
    const q = String(query ?? "").trim();
  
    if (!q) {
      return list.map((command) => ({
        command,
        score: 0,
        titleIndices: [],
      }));
    }
  
    const results = [];
    for (const command of list) {
      const titleMatch = fuzzyScore(q, command.title, command.keywords);
      if (titleMatch) {
        results.push({
          command,
          score: titleMatch.score,
          titleIndices: titleMatch.indices,
        });
        continue;
      }
  
      if (command.subtitle) {
        const subMatch = fuzzyScore(q, command.subtitle);
        if (subMatch) {
          results.push({
            command,
            score: Math.max(1, subMatch.score - 12),
            titleIndices: [],
          });
        }
      }
    }
  
    results.sort((a, b) => b.score - a.score);
    return results;
  }
  
  /**
   * Wrap-around keyboard navigation index helper.
   *
   * @param {number} current
   * @param {number} delta
   * @param {number} total
   * @returns {number}
   */
  function nextIndex(current, delta, total) {
    if (total <= 0) return -1;
    return (((current + delta) % total) + total) % total;
  }
  
  const ICONS = {
    search:
      '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><circle cx="7" cy="7" r="4.75" stroke="currentColor" stroke-width="1.5"/><path d="M10.75 10.75L14 14" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
    arrow:
      '<svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3.5 8h9m0 0L9 4.5M12.5 8L9 11.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    link:
      '<svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M5.5 10.5l5-5M7 5.5h3.5V9" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><rect x="2" y="2" width="12" height="12" rx="3" stroke="currentColor" stroke-width="1.3"/></svg>',
    file:
      '<svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M4.5 2h4.75L12.5 5.25V13a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1Z" stroke="currentColor" stroke-width="1.4"/><path d="M9 2v3.5h3.5" stroke="currentColor" stroke-width="1.4"/></svg>',
    code:
      '<svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M5.5 4.5L2 8l3.5 3.5M10.5 4.5L14 8l-3.5 3.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    mail:
      '<svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true"><rect x="2" y="3.25" width="12" height="9.5" rx="1.75" stroke="currentColor" stroke-width="1.4"/><path d="M2.5 4.5L8 8.75l5.5-4.25" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>',
    copy:
      '<svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true"><rect x="5.5" y="5.5" width="8" height="8" rx="1.5" stroke="currentColor" stroke-width="1.4"/><path d="M10.5 3.5V3A1.5 1.5 0 0 0 9 1.5H3A1.5 1.5 0 0 0 1.5 3v6A1.5 1.5 0 0 0 3 10.5h.5" stroke="currentColor" stroke-width="1.4"/></svg>',
    palette:
      '<svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true"><circle cx="8" cy="8" r="5.75" stroke="currentColor" stroke-width="1.4"/><circle cx="6" cy="6.5" r="1" fill="currentColor"/><circle cx="10" cy="6.5" r="1" fill="currentColor"/><circle cx="7.5" cy="10.25" r="1" fill="currentColor"/></svg>',
    terminal:
      '<svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true"><rect x="1.75" y="2.5" width="12.5" height="11" rx="2" stroke="currentColor" stroke-width="1.4"/><path d="M4.5 6l2.5 2-2.5 2M8.5 10h3" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  };
  
  let instanceCounter = 0;
  
  function resolveIcon(icon) {
    if (!icon) return ICONS.arrow;
    if (icon in ICONS) return ICONS[icon];
    if (String(icon).trim().startsWith("<svg")) return icon;
    return `<span class="vcp-icon-text" aria-hidden="true">${escapeHtml(icon)}</span>`;
  }
  
  function renderShortcut(shortcut) {
    if (!shortcut) return "";
    const keys = Array.isArray(shortcut) ? shortcut : String(shortcut).split("+");
    return `<span class="vcp-kbd-group" aria-hidden="true">${keys
      .map((k) => `<kbd class="vcp-kbd">${escapeHtml(k.trim())}</kbd>`)
      .join("")}</span>`;
  }
  
  class CommandPalette {
    /**
     * @param {{
     *   commands?: Array<{ id?: string, title: string, subtitle?: string, group?: string, icon?: string, shortcut?: string | string[], keywords?: string[], action?: Function, href?: string, external?: boolean }>,
     *   placeholder?: string,
     *   emptyMessage?: string,
     *   theme?: "dark" | "light" | "midnight",
     *   hotkey?: boolean,
     *   closeOnSelect?: boolean,
     *   onOpen?: Function,
     *   onClose?: Function,
     *   onSelect?: Function,
     * }} [options]
     */
    constructor(options = {}) {
      instanceCounter += 1;
      this.uid = `vcp-${instanceCounter}`;
      this.commands = Array.isArray(options.commands) ? [...options.commands] : [];
      this.placeholder = options.placeholder || "Type a command or search...";
      this.emptyMessage = options.emptyMessage || "No matching commands found.";
      this.theme = options.theme || "dark";
      this.hotkey = options.hotkey !== false;
      this.closeOnSelect = options.closeOnSelect !== false;
      this.onOpen = typeof options.onOpen === "function" ? options.onOpen : null;
      this.onClose = typeof options.onClose === "function" ? options.onClose : null;
      this.onSelect = typeof options.onSelect === "function" ? options.onSelect : null;
  
      this.isOpen = false;
      this.activeIndex = 0;
      this.matches = [];
      this.lastFocused = null;
      this.mounted = false;
  
      this._onKeyDown = this._handleGlobalKeyDown.bind(this);
      this._onInput = this._handleInput.bind(this);
      this._onInputKeyDown = this._handleInputKeyDown.bind(this);
      this._onBackdropClick = this._handleBackdropClick.bind(this);
      this._onListClick = this._handleListClick.bind(this);
      this._onListMouseMove = this._handleListMouseMove.bind(this);
  
      this._mount();
    }
  
    _mount() {
      if (this.mounted || typeof document === "undefined") return;
  
      this.root = document.createElement("div");
      this.root.className = "vcp-backdrop";
      this.root.dataset.vcpTheme = this.theme;
      this.root.hidden = true;
      this.root.setAttribute("role", "presentation");
  
      const listId = `${this.uid}-listbox`;
      const inputId = `${this.uid}-input`;
  
      this.root.innerHTML = `
        <div class="vcp-dialog" role="dialog" aria-modal="true" aria-label="Command palette">
          <div class="vcp-header">
            <span class="vcp-search-icon">${ICONS.search}</span>
            <input
              id="${inputId}"
              class="vcp-input"
              type="text"
              role="combobox"
              autocomplete="off"
              autocapitalize="off"
              spellcheck="false"
              aria-expanded="true"
              aria-autocomplete="list"
              aria-controls="${listId}"
              placeholder="${escapeHtml(this.placeholder)}"
            />
            <button type="button" class="vcp-esc-btn" aria-label="Close command palette">
              <kbd class="vcp-kbd">Esc</kbd>
            </button>
          </div>
          <div id="${listId}" class="vcp-list" role="listbox" aria-label="Commands"></div>
          <div class="vcp-footer">
            <div class="vcp-hints">
              <span><kbd class="vcp-kbd">&uarr;</kbd><kbd class="vcp-kbd">&darr;</kbd> navigate</span>
              <span><kbd class="vcp-kbd">&crarr;</kbd> select</span>
              <span><kbd class="vcp-kbd">Esc</kbd> close</span>
            </div>
            <span class="vcp-count"></span>
          </div>
        </div>
      `;
  
      this.dialog = this.root.querySelector(".vcp-dialog");
      this.input = this.root.querySelector(".vcp-input");
      this.list = this.root.querySelector(".vcp-list");
      this.countEl = this.root.querySelector(".vcp-count");
      this.escBtn = this.root.querySelector(".vcp-esc-btn");
  
      this.root.addEventListener("mousedown", this._onBackdropClick);
      this.escBtn.addEventListener("click", () => this.close());
      this.input.addEventListener("input", this._onInput);
      this.input.addEventListener("keydown", this._onInputKeyDown);
      this.list.addEventListener("click", this._onListClick);
      this.list.addEventListener("mousemove", this._onListMouseMove);
  
      if (this.hotkey) {
        document.addEventListener("keydown", this._onKeyDown);
      }
  
      document.body.appendChild(this.root);
      this.mounted = true;
      this._renderList();
    }
  
    /**
     * Update available commands at runtime.
     *
     * @param {Array<object>} commands
     */
    setCommands(commands) {
      this.commands = Array.isArray(commands) ? [...commands] : [];
      this.activeIndex = 0;
      this._renderList();
    }
  
    /**
     * Switch visual theme ("dark" | "light" | "midnight").
     *
     * @param {"dark" | "light" | "midnight"} theme
     */
    setTheme(theme) {
      this.theme = theme || "dark";
      if (this.root) {
        this.root.dataset.vcpTheme = this.theme;
      }
    }
  
    open() {
      if (!this.mounted || this.isOpen) return;
      this.lastFocused = document.activeElement;
      this.isOpen = true;
      this.input.value = "";
      this.activeIndex = 0;
      this._renderList();
  
      this.root.hidden = false;
      requestAnimationFrame(() => {
        this.root.classList.add("is-open");
        this.input.focus();
      });
  
      if (this.onOpen) this.onOpen();
    }
  
    close() {
      if (!this.mounted || !this.isOpen) return;
      this.isOpen = false;
      this.root.classList.remove("is-open");
      this.root.hidden = true;
  
      const target = this.lastFocused;
      this.lastFocused = null;
      if (target && typeof target.focus === "function") {
        // Defer focus restore past the triggering Enter key cycle so a focused button cannot re-open
        requestAnimationFrame(() => {
          if (!this.isOpen) target.focus();
        });
      }
      if (this.onClose) this.onClose();
    }
  
    toggle() {
      if (this.isOpen) this.close();
      else this.open();
    }
  
    destroy() {
      if (!this.mounted) return;
      if (this.hotkey) {
        document.removeEventListener("keydown", this._onKeyDown);
      }
      this.root.remove();
      this.mounted = false;
      this.isOpen = false;
    }
  
    _handleGlobalKeyDown(e) {
      const key = typeof e?.key === "string" ? e.key.toLowerCase() : "";
      if ((e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey && key === "k") {
        e.preventDefault();
        this.toggle();
      } else if (this.isOpen && key === "escape") {
        e.preventDefault();
        this.close();
      }
    }
  
    _handleBackdropClick(e) {
      if (e.target === this.root) {
        this.close();
      }
    }
  
    _handleInput() {
      this.activeIndex = 0;
      this._renderList();
    }
  
    _handleInputKeyDown(e) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        this._moveActive(1);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        this._moveActive(-1);
      } else if (e.key === "Home") {
        e.preventDefault();
        this._setActive(0);
      } else if (e.key === "End") {
        e.preventDefault();
        this._setActive(this.matches.length - 1);
      } else if (e.key === "Enter") {
        e.preventDefault();
        this._runIndex(this.activeIndex);
      } else if (e.key === "Escape") {
        e.preventDefault();
        this.close();
      } else if (e.key === "Tab") {
        // Keep Tab focus inside the modal
        e.preventDefault();
        if (document.activeElement === this.input) this.escBtn.focus();
        else this.input.focus();
      }
    }
  
    _handleListClick(e) {
      const item = e.target.closest("[data-vcp-index]");
      if (!item) return;
      const idx = Number.parseInt(item.dataset.vcpIndex, 10);
      this._runIndex(idx);
    }
  
    _handleListMouseMove(e) {
      const item = e.target.closest("[data-vcp-index]");
      if (!item) return;
      const idx = Number.parseInt(item.dataset.vcpIndex, 10);
      if (idx !== this.activeIndex) {
        this._setActive(idx, false);
      }
    }
  
    _moveActive(delta) {
      if (this.matches.length === 0) return;
      const next = nextIndex(this.activeIndex, delta, this.matches.length);
      this._setActive(next, true);
    }
  
    _setActive(idx, shouldScroll = true) {
      if (idx < 0 || idx >= this.matches.length) return;
      this.activeIndex = idx;
      const items = this.list.querySelectorAll("[data-vcp-index]");
      items.forEach((el) => {
        const active = Number.parseInt(el.dataset.vcpIndex, 10) === idx;
        el.classList.toggle("is-active", active);
        el.setAttribute("aria-selected", active ? "true" : "false");
        if (active) {
          this.input.setAttribute("aria-activedescendant", el.id);
          if (shouldScroll && typeof el.scrollIntoView === "function") {
            el.scrollIntoView({ block: "nearest" });
          }
        }
      });
    }
  
    _runIndex(idx) {
      const match = this.matches[idx];
      if (!match) return;
      const cmd = match.command;
  
      if (this.closeOnSelect) {
        this.close();
      }
  
      if (typeof cmd.action === "function") {
        cmd.action(cmd);
      } else if (cmd.href) {
        if (cmd.external) {
          window.open(cmd.href, "_blank", "noopener,noreferrer");
        } else {
          window.location.href = cmd.href;
        }
      }
  
      if (this.onSelect) {
        this.onSelect(cmd);
      }
    }
  
    _renderList() {
      const query = this.input ? this.input.value : "";
      this.matches = filterCommands(this.commands, query);
      if (this.activeIndex >= this.matches.length) {
        this.activeIndex = Math.max(0, this.matches.length - 1);
      }
  
      this.countEl.textContent = `${this.matches.length} ${this.matches.length === 1 ? "result" : "results"}`;
  
      if (this.matches.length === 0) {
        this.input.removeAttribute("aria-activedescendant");
        this.list.innerHTML = `<div class="vcp-empty">${escapeHtml(this.emptyMessage)}</div>`;
        return;
      }
  
      const showGroups = !query.trim();
      let lastGroup = null;
      let html = "";
  
      this.matches.forEach((match, idx) => {
        const cmd = match.command;
        const groupName = cmd.group || "Commands";
        if (showGroups && groupName !== lastGroup) {
          html += `<div class="vcp-group">${escapeHtml(groupName)}</div>`;
          lastGroup = groupName;
        }
  
        const optionId = `${this.uid}-opt-${idx}`;
        const isActive = idx === this.activeIndex;
        const titleHtml = highlightMatch(cmd.title, match.titleIndices);
        const subtitleHtml = cmd.subtitle
          ? `<span class="vcp-item-sub">${escapeHtml(cmd.subtitle)}</span>`
          : "";
  
        html += `
          <button
            type="button"
            id="${optionId}"
            class="vcp-item${isActive ? " is-active" : ""}"
            role="option"
            aria-selected="${isActive ? "true" : "false"}"
            data-vcp-index="${idx}"
          >
            <span class="vcp-item-icon">${resolveIcon(cmd.icon)}</span>
            <span class="vcp-item-text">
              <span class="vcp-item-title">${titleHtml}</span>
              ${subtitleHtml}
            </span>
            ${renderShortcut(cmd.shortcut)}
          </button>
        `;
      });
  
      this.list.innerHTML = html;
      const activeOption = this.list.querySelector(".vcp-item.is-active");
      if (activeOption) {
        this.input.setAttribute("aria-activedescendant", activeOption.id);
      }
    }
  }
  
  function createCommandPalette(options) {
    return new CommandPalette(options);
  }
  
  global.CommandPalette = CommandPalette;
  global.createCommandPalette = createCommandPalette;
})(typeof window !== "undefined" ? window : globalThis);
