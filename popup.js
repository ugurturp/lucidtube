(() => {
  "use strict";

  const DEFAULTS = {
    hideShorts: true,
    hideHomeFeed: true,
    hideRecsComments: true,
    hideInVideoRecs: true,
    hideNotifications: true,
    macosGlass: true,
  };

  const DEFAULT_LF_THEME = "midnight";
  const THEME_LABEL_KEYS = {
    midnight: "themeMidnight",
    obsidian: "themeObsidian",
    graphite: "themeGraphite",
    emerald: "themeEmerald",
    ruby: "themeRuby",
  };

  const FALLBACK_MESSAGES = {
    brandIconAlt: "LucidTube icon",
    statusActiveCount: "$1 of $2 active",
    statusPaused: "Paused",
    masterToggleTitle: "Enable or pause LucidTube",
    masterToggleAria: "Enable LucidTube",
    controlsCardAria: "Focus controls",
    toggleHideShortsTitle: "Hide Shorts",
    toggleHideShortsSubtitle: "Shelves, sidebar tab & feed cards",
    toggleHideHomeFeedTitle: "Hide Home Feed",
    toggleHideHomeFeedSubtitle: "Algorithmic home page grid",
    toggleHideRecsCommentsTitle: "Hide Recs & Comments",
    toggleHideRecsCommentsSubtitle: "Right sidebar & comments",
    toggleHideInVideoRecsTitle: "Hide In-Video Suggestions",
    toggleHideInVideoRecsSubtitle: "Cards, end-screens & pause overlays",
    toggleHideNotificationsTitle: "Hide Notifications",
    toggleHideNotificationsSubtitle: "Notification bell & unread badge",
    toggleLiquidGlassTitle: "Liquid Glass Theme",
    toggleLiquidGlassSubtitle: "Frosted glass chrome & cards",
    glassTintTitle: "Glass Tint",
    glassTintGroupAria: "Liquid Glass background tint",
    themeMidnight: "Midnight",
    themeObsidian: "Obsidian (OLED)",
    themeGraphite: "Graphite",
    themeEmerald: "Emerald",
    themeRuby: "Ruby",
    tintNote: "Dark Liquid Glass presets — works in Light & Dark modes",
    greetingNameTitle: "Greeting Name",
    greetingNamePlaceholder: "Enter your name (optional)",
  };

  function getMessage(key, substitutions) {
    if (typeof chrome !== "undefined" && chrome.i18n && typeof chrome.i18n.getMessage === "function") {
      const msg = chrome.i18n.getMessage(key, substitutions);
      if (msg) return msg;
    }
    let fallback = Object.prototype.hasOwnProperty.call(FALLBACK_MESSAGES, key) ? FALLBACK_MESSAGES[key] : "";
    if (fallback && Array.isArray(substitutions)) {
      for (let i = 0; i < substitutions.length; i += 1) {
        fallback = fallback.replace(`$${i + 1}`, String(substitutions[i]));
      }
    }
    return fallback;
  }

  function hydrateI18n() {
    if (typeof chrome !== "undefined" && chrome.i18n && typeof chrome.i18n.getUILanguage === "function") {
      const uiLang = chrome.i18n.getUILanguage();
      if (uiLang) document.documentElement.lang = uiLang;
    }

    const textEls = document.querySelectorAll("[data-i18n]");
    for (let i = 0; i < textEls.length; i += 1) {
      const msg = getMessage(textEls[i].dataset.i18n);
      if (msg) textEls[i].textContent = msg;
    }

    const attrMappings = [
      ["data-i18n-title", "title"],
      ["data-i18n-aria-label", "aria-label"],
      ["data-i18n-placeholder", "placeholder"],
      ["data-i18n-alt", "alt"],
    ];

    for (let m = 0; m < attrMappings.length; m += 1) {
      const [dataAttr, targetAttr] = attrMappings[m];
      const els = document.querySelectorAll(`[${dataAttr}]`);
      for (let i = 0; i < els.length; i += 1) {
        const key = els[i].getAttribute(dataAttr);
        const msg = getMessage(key);
        if (msg) els[i].setAttribute(targetAttr, msg);
      }
    }
  }

  function normalizeLfTheme(theme) {
    return Object.prototype.hasOwnProperty.call(THEME_LABEL_KEYS, theme) ? theme : DEFAULT_LF_THEME;
  }

  document.addEventListener("DOMContentLoaded", () => {
    hydrateI18n();
    const checkboxes = Array.from(document.querySelectorAll("input[data-setting]"));
    const swatches = Array.from(document.querySelectorAll(".tint-swatch[data-theme]"));
    const masterToggle = document.getElementById("toggleMasterEnabled");
    const controlsCard = document.getElementById("controlsCard");
    const tintLabelEl = document.getElementById("tintLabel");
    const statusCountEl = document.getElementById("statusCount");
    const displayNameInput = document.getElementById("inputDisplayName");
    let masterEnabled = true;
    let lastSavedDisplayName = "";

    function updateStatusCount() {
      if (!statusCountEl) return;
      if (!masterEnabled) {
        statusCountEl.textContent = getMessage("statusPaused");
        return;
      }
      let active = 0;
      for (let i = 0; i < checkboxes.length; i += 1) {
        if (checkboxes[i].checked) active += 1;
      }
      statusCountEl.textContent = getMessage("statusActiveCount", [String(active), String(checkboxes.length)]);
    }

    function renderMaster(enabled) {
      masterEnabled = Boolean(enabled);
      if (masterToggle && masterToggle.checked !== masterEnabled) {
        masterToggle.checked = masterEnabled;
      }
      if (controlsCard) {
        controlsCard.classList.toggle("is-paused", !masterEnabled);
      }
      updateStatusCount();
    }

    function render(settings) {
      for (let i = 0; i < checkboxes.length; i += 1) {
        const input = checkboxes[i];
        const nextChecked = Boolean(settings[input.dataset.setting]);
        if (input.checked !== nextChecked) {
          input.checked = nextChecked;
        }
      }
      updateStatusCount();
    }

    function renderTint(theme) {
      const normalized = normalizeLfTheme(theme);
      document.documentElement.setAttribute("data-lf-theme", normalized);
      document.body.setAttribute("data-lf-theme", normalized);
      for (let i = 0; i < swatches.length; i += 1) {
        const btn = swatches[i];
        const isActive = btn.dataset.theme === normalized;
        btn.classList.toggle("is-active", isActive);
        btn.setAttribute("aria-checked", isActive ? "true" : "false");
      }
      if (tintLabelEl) {
        tintLabelEl.textContent = getMessage(THEME_LABEL_KEYS[normalized]);
      }
    }

    chrome.storage.local.get(
      { ...DEFAULTS, enabled: true, lfTheme: DEFAULT_LF_THEME, displayName: "" },
      (stored) => {
        if (chrome.runtime && chrome.runtime.lastError) {
          renderMaster(true);
          render(DEFAULTS);
          renderTint(DEFAULT_LF_THEME);
          return;
        }
        const normalizedTheme = normalizeLfTheme(stored.lfTheme);
        if (stored.lfTheme !== normalizedTheme) {
          chrome.storage.local.set({ lfTheme: normalizedTheme });
        }
        renderMaster(stored.enabled !== false);
        renderTint(normalizedTheme);
        render({ ...DEFAULTS, ...stored });
        if (displayNameInput) {
          const initialName = typeof stored.displayName === "string" ? stored.displayName : "";
          displayNameInput.value = initialName;
          lastSavedDisplayName = initialName;
        }
      }
    );

    if (displayNameInput) {
      const saveDisplayName = () => {
        const nextName = displayNameInput.value;
        if (nextName === lastSavedDisplayName) return;
        lastSavedDisplayName = nextName;
        chrome.storage.local.set({ displayName: nextName });
      };
      displayNameInput.addEventListener("input", saveDisplayName);
      displayNameInput.addEventListener("change", saveDisplayName);
    }

    if (masterToggle) {
      masterToggle.addEventListener("change", () => {
        const nextEnabled = masterToggle.checked;
        renderMaster(nextEnabled);
        chrome.storage.local.set({ enabled: nextEnabled });
      });
    }

    for (let i = 0; i < checkboxes.length; i += 1) {
      const input = checkboxes[i];
      input.addEventListener("change", () => {
        chrome.storage.local.set({ [input.dataset.setting]: input.checked });
        updateStatusCount();
      });
    }

    for (let i = 0; i < swatches.length; i += 1) {
      const btn = swatches[i];
      btn.addEventListener("click", () => {
        const nextTheme = normalizeLfTheme(btn.dataset.theme);
        renderTint(nextTheme);
        chrome.storage.local.set({ lfTheme: nextTheme });
      });

      btn.addEventListener("keydown", (event) => {
        if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
        event.preventDefault();
        const delta = event.key === "ArrowRight" ? 1 : -1;
        const nextBtn = swatches[(i + delta + swatches.length) % swatches.length];
        nextBtn.focus();
        nextBtn.click();
      });
    }

    chrome.storage.onChanged.addListener((changes, areaName) => {
      if (areaName !== "local") return;

      if (Object.prototype.hasOwnProperty.call(changes, "enabled")) {
        renderMaster(changes.enabled.newValue !== false);
      }

      if (Object.prototype.hasOwnProperty.call(changes, "lfTheme")) {
        renderTint(changes.lfTheme.newValue);
      }

      if (Object.prototype.hasOwnProperty.call(changes, "displayName") && displayNameInput) {
        const nextName = typeof changes.displayName.newValue === "string" ? changes.displayName.newValue : "";
        lastSavedDisplayName = nextName;
        if (displayNameInput.value !== nextName) {
          displayNameInput.value = nextName;
        }
      }

      let hasDomDiff = false;
      for (let i = 0; i < checkboxes.length; i += 1) {
        const input = checkboxes[i];
        const key = input.dataset.setting;
        if (Object.prototype.hasOwnProperty.call(changes, key)) {
          const raw = changes[key].newValue;
          const nextChecked = raw === undefined ? DEFAULTS[key] : Boolean(raw);
          if (input.checked !== nextChecked) {
            input.checked = nextChecked;
            hasDomDiff = true;
          }
        }
      }

      if (hasDomDiff) {
        updateStatusCount();
      }
    });
  });
})();
