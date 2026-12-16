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
  const THEME_LABELS = {
    midnight: "Midnight",
    obsidian: "Obsidian (OLED)",
    graphite: "Graphite",
    emerald: "Emerald",
    ruby: "Ruby",
  };

  function normalizeLfTheme(theme) {
    return Object.prototype.hasOwnProperty.call(THEME_LABELS, theme) ? theme : DEFAULT_LF_THEME;
  }

  document.addEventListener("DOMContentLoaded", () => {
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
        statusCountEl.textContent = "Paused";
        return;
      }
      let active = 0;
      for (let i = 0; i < checkboxes.length; i += 1) {
        if (checkboxes[i].checked) active += 1;
      }
      statusCountEl.textContent = `${active} of ${checkboxes.length} active`;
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
        tintLabelEl.textContent = THEME_LABELS[normalized];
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
