(() => {
  "use strict";

  const DEFAULTS = {
    hideShorts: true,
    hideHomeFeed: true,
    hideRecsComments: true,
    macosGlass: true,
  };

  const CLASS_MAP = {
    hideShorts: "ytf-hide-shorts",
    hideHomeFeed: "ytf-hide-home",
    hideRecsComments: "ytf-hide-recs-comments",
    macosGlass: "ytf-glass-theme",
  };

  let currentSettings = { ...DEFAULTS };

  // Feature-detect CSS :has() so Firefox 109-120 gets a lightweight DOM fallback.
  const supportsHas =
    typeof CSS !== "undefined" &&
    typeof CSS.supports === "function" &&
    CSS.supports("selector(:has(*))");

  const SHORTS_ANCESTOR_SELECTOR = [
    "ytd-guide-entry-renderer",
    "ytd-mini-guide-entry-renderer",
    "ytd-video-renderer",
    "ytd-grid-video-renderer",
    "ytd-rich-item-renderer",
    "ytd-compact-video-renderer",
    "ytd-rich-section-renderer",
    "grid-shelf-view-model",
  ].join(", ");

  let shortsObserver = null;
  let shortsRafId = null;

  /**
   * Tag parent Shorts containers when CSS :has() is unavailable.
   */
  function markShortsFallback() {
    if (!document.documentElement) return;
    const links = document.querySelectorAll('a[href^="/shorts"], a[title="Shorts"]');
    for (let i = 0; i < links.length; i += 1) {
      const container = links[i].closest(SHORTS_ANCESTOR_SELECTOR);
      if (container && container.getAttribute("data-ytf-shorts") !== "true") {
        container.setAttribute("data-ytf-shorts", "true");
      }
    }
  }

  function scheduleShortsMark() {
    if (shortsRafId !== null) return;
    shortsRafId = requestAnimationFrame(() => {
      shortsRafId = null;
      if (currentSettings.hideShorts) {
        markShortsFallback();
      }
    });
  }

  function syncShortsFallbackObserver(enabled) {
    if (supportsHas) return;

    if (enabled) {
      markShortsFallback();
      if (!shortsObserver && document.documentElement) {
        shortsObserver = new MutationObserver(scheduleShortsMark);
        shortsObserver.observe(document.documentElement, {
          childList: true,
          subtree: true,
        });
      }
    } else if (shortsObserver) {
      shortsObserver.disconnect();
      shortsObserver = null;
    }
  }

  /**
   * Apply current settings as ytf-* state classes on <html>.
   */
  function applySettings(settings) {
    const root = document.documentElement;
    if (!root) return;

    const keys = Object.keys(CLASS_MAP);
    for (let i = 0; i < keys.length; i += 1) {
      const key = keys[i];
      root.classList.toggle(CLASS_MAP[key], Boolean(settings[key]));
    }

    syncShortsFallbackObserver(Boolean(settings.hideShorts));
  }

  // Apply defaults immediately at document_start to minimize flash of unhidden UI.
  applySettings(currentSettings);

  // Hydrate saved preferences from chrome.storage.local (callback form for Chrome + Firefox MV3).
  chrome.storage.local.get(DEFAULTS, (stored) => {
    if (chrome.runtime && chrome.runtime.lastError) {
      return;
    }
    currentSettings = { ...DEFAULTS, ...stored };
    applySettings(currentSettings);
  });

  // React immediately when popup toggles change in storage.
  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== "local") return;

    let changed = false;
    const keys = Object.keys(CLASS_MAP);
    for (let i = 0; i < keys.length; i += 1) {
      const key = keys[i];
      if (Object.prototype.hasOwnProperty.call(changes, key)) {
        const nextVal = changes[key].newValue;
        currentSettings[key] = nextVal === undefined ? DEFAULTS[key] : Boolean(nextVal);
        changed = true;
      }
    }

    if (changed) {
      applySettings(currentSettings);
    }
  });

  // Re-verify state classes across YouTube SPA navigation and history changes.
  function handleSpaNavigation() {
    applySettings(currentSettings);
    if (!supportsHas && currentSettings.hideShorts) {
      scheduleShortsMark();
    }
  }

  window.addEventListener("yt-navigate-finish", handleSpaNavigation);
  window.addEventListener("yt-page-data-updated", handleSpaNavigation);
  window.addEventListener("popstate", handleSpaNavigation);
})();
