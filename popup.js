(() => {
  "use strict";

  const DEFAULTS = {
    hideShorts: true,
    hideHomeFeed: true,
    hideRecsComments: true,
    macosGlass: true,
  };

  document.addEventListener("DOMContentLoaded", () => {
    const checkboxes = Array.from(document.querySelectorAll("input[data-setting]"));
    const statusCountEl = document.getElementById("statusCount");

    function updateStatusCount(settings) {
      if (!statusCountEl) return;
      const total = checkboxes.length;
      const active = checkboxes.reduce((count, input) => {
        const key = input.dataset.setting;
        return count + (settings[key] ? 1 : 0);
      }, 0);
      statusCountEl.textContent = `${active} of ${total} active`;
    }

    function render(settings) {
      checkboxes.forEach((input) => {
        const key = input.dataset.setting;
        input.checked = Boolean(settings[key]);
      });
      updateStatusCount(settings);
    }

    function readCurrentFromDom() {
      const snapshot = { ...DEFAULTS };
      checkboxes.forEach((input) => {
        snapshot[input.dataset.setting] = input.checked;
      });
      return snapshot;
    }

    // Load saved settings from chrome.storage.local
    chrome.storage.local.get(DEFAULTS, (stored) => {
      if (chrome.runtime && chrome.runtime.lastError) {
        render(DEFAULTS);
        return;
      }
      render({ ...DEFAULTS, ...stored });
    });

    // Persist toggle changes immediately
    checkboxes.forEach((input) => {
      input.addEventListener("change", () => {
        const key = input.dataset.setting;
        chrome.storage.local.set({ [key]: input.checked });
        updateStatusCount(readCurrentFromDom());
      });
    });

    // Keep popup UI synced if storage changes externally
    chrome.storage.onChanged.addListener((changes, areaName) => {
      if (areaName !== "local") return;
      const updated = readCurrentFromDom();
      let hasRelevantChange = false;

      checkboxes.forEach((input) => {
        const key = input.dataset.setting;
        if (Object.prototype.hasOwnProperty.call(changes, key)) {
          const nextVal = changes[key].newValue;
          updated[key] = nextVal === undefined ? DEFAULTS[key] : Boolean(nextVal);
          hasRelevantChange = true;
        }
      });

      if (hasRelevantChange) {
        render(updated);
      }
    });
  });
})();
