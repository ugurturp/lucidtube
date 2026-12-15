(() => {
  "use strict";

  const DEFAULTS = {
    hideShorts: true,
    hideHomeFeed: true,
    hideRecsComments: true,
    hideInVideoRecs: true,
    macosGlass: true,
  };

  function applyPopupTheme(ytTheme) {
    let isLight;
    if (ytTheme === "light") {
      isLight = true;
    } else if (ytTheme === "dark") {
      isLight = false;
    } else {
      isLight = Boolean(
        window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches
      );
    }
    document.body.classList.toggle("light-mode", isLight);
  }

  document.addEventListener("DOMContentLoaded", () => {
    const checkboxes = Array.from(document.querySelectorAll("input[data-setting]"));
    const statusCountEl = document.getElementById("statusCount");

    applyPopupTheme(null);

    function updateStatusCount() {
      if (!statusCountEl) return;
      let active = 0;
      for (let i = 0; i < checkboxes.length; i += 1) {
        if (checkboxes[i].checked) active += 1;
      }
      statusCountEl.textContent = `${active} of ${checkboxes.length} active`;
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

    chrome.storage.local.get({ ...DEFAULTS, ytTheme: null }, (stored) => {
      if (chrome.runtime && chrome.runtime.lastError) {
        render(DEFAULTS);
        return;
      }
      applyPopupTheme(stored.ytTheme);
      render({ ...DEFAULTS, ...stored });
    });

    for (let i = 0; i < checkboxes.length; i += 1) {
      const input = checkboxes[i];
      input.addEventListener("change", () => {
        chrome.storage.local.set({ [input.dataset.setting]: input.checked });
        updateStatusCount();
      });
    }

    chrome.storage.onChanged.addListener((changes, areaName) => {
      if (areaName !== "local") return;

      if (Object.prototype.hasOwnProperty.call(changes, "ytTheme")) {
        applyPopupTheme(changes.ytTheme.newValue);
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
