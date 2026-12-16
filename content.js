(() => {
  "use strict";

  if (window.location.hostname !== "www.youtube.com") return;

  const DEFAULTS = {
    hideShorts: true,
    hideHomeFeed: true,
    hideRecsComments: true,
    hideInVideoRecs: true,
    hideNotifications: true,
    macosGlass: true,
  };

  const CLASS_MAP = {
    hideShorts: "ytf-hide-shorts",
    hideHomeFeed: "ytf-hide-home",
    hideRecsComments: "ytf-hide-recs-comments",
    hideInVideoRecs: "ytf-hide-invideo-recs",
    hideNotifications: "ytf-hide-notifications",
    macosGlass: "ytf-glass-theme",
  };

  const SETTING_KEYS = Object.keys(CLASS_MAP);
  const DEFAULT_LF_THEME = "midnight";
  const LF_THEME_PRESETS = [
    { id: "midnight", label: "Midnight" },
    { id: "obsidian", label: "Obsidian (OLED)" },
    { id: "graphite", label: "Graphite" },
    { id: "emerald", label: "Emerald" },
    { id: "ruby", label: "Ruby" },
  ];
  const LF_THEME_LABELS = Object.fromEntries(LF_THEME_PRESETS.map((p) => [p.id, p.label]));
  const VALID_LF_THEMES = new Set(LF_THEME_PRESETS.map((p) => p.id));
  const LF_THEME_CACHE_KEY = "ytf_lf_theme";

  const CONTROL_ITEMS = [
    { key: "hideShorts", title: "Hide Shorts", subtitle: "Shelves, sidebar tab & feed cards" },
    { key: "hideHomeFeed", title: "Hide Home Feed", subtitle: "Algorithmic home page grid" },
    { key: "hideRecsComments", title: "Hide Recs & Comments", subtitle: "Right sidebar & comments" },
    { key: "hideInVideoRecs", title: "Hide In-Video Suggestions", subtitle: "Cards, end-screens & pause overlays" },
    { key: "hideNotifications", title: "Hide Notifications", subtitle: "Notification bell & unread badge" },
    { key: "macosGlass", title: "Liquid Glass Theme", subtitle: "Frosted glass chrome & cards" },
  ];

  const YOU_DEFAULTS = [
    { key: "channel", label: "Your Channel", href: "/feed/you" },
    { key: "subs", label: "Subscriptions", href: "/feed/subscriptions" },
    { key: "history", label: "History", href: "/feed/history" },
    { key: "playlists", label: "Playlists", href: "/feed/playlists" },
    { key: "watchLater", label: "Watch Later", href: "/playlist?list=WL" },
    { key: "liked", label: "Liked Videos", href: "/playlist?list=LL" },
  ];

  const SVG_NS = "http://www.w3.org/2000/svg";
  const YOU_ICON_PATHS = {
    channel: "M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z",
    subs: "M4 6h16v2H4V6zm2-4h12v2H6V2zm14 8H4c-1.1 0-2 .9-2 2v8c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2v-8c0-1.1-.9-2-2-2zm-10 9V13l5 3-5 3z",
    history: "M13 3a9 9 0 0 0-9 9H1l3.89 3.89.07.14L9 12H6c0-3.87 3.13-7 7-7s7 3.13 7 7-3.13 7-7 7c-1.93 0-3.68-.79-4.94-2.06l-1.42 1.42A8.954 8.954 0 0 0 13 21a9 9 0 0 0 0-18zm-1 5v5l4.28 2.54.72-1.21-3.5-2.08V8H12z",
    playlists: "M3 10h11v2H3v-2zm0-4h11v2H3V6zm0 8h7v2H3v-2zm13-1v8l6-4-6-4z",
    watchLater: "M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10 10-4.5 10-10S17.5 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm.5-13H11v6l5.2 3.2.8-1.3-4.5-2.7V7z",
    liked: "M1 21h4V9H1v12zm22-11c0-1.1-.9-2-2-2h-6.31l.95-4.57.03-.32c0-.41-.17-.79-.44-1.06L14.17 1 7.59 7.59C7.22 7.95 7 8.45 7 9v10c0 1.1.9 2 2 2h9c.83 0 1.54-.5 1.84-1.22l3.02-7.05c.09-.23.14-.47.14-.73v-2z",
  };

  // Feature-detect CSS :has() so Firefox 109-120 gets a scoped DOM fallback.
  const supportsHas =
    typeof CSS !== "undefined" &&
    typeof CSS.supports === "function" &&
    CSS.supports("selector(:has(*))");

  const SHORTS_LINK_SELECTOR = 'a[href^="/shorts"], a[title="Shorts"]';
  const SHORTS_ANCESTOR_SELECTOR =
    "ytd-guide-entry-renderer, ytd-mini-guide-entry-renderer, ytd-video-renderer, " +
    "ytd-grid-video-renderer, ytd-rich-item-renderer, ytd-compact-video-renderer, " +
    "ytd-rich-section-renderer, grid-shelf-view-model";

  let currentLfTheme = DEFAULT_LF_THEME;
  try {
    const cached = window.localStorage.getItem(LF_THEME_CACHE_KEY);
    if (VALID_LF_THEMES.has(cached)) currentLfTheme = cached;
  } catch (_) {
    // Ignore storage access errors in restricted contexts.
  }

  const wasNativeDark = Boolean(document.documentElement && document.documentElement.hasAttribute("dark"));

  function syncForcedDarkMode(active) {
    const root = document.documentElement;
    if (!root) return;
    const ytdApp = document.querySelector("ytd-app");
    if (active) {
      if (!root.hasAttribute("dark")) root.setAttribute("dark", "");
      if (ytdApp && !ytdApp.hasAttribute("dark")) ytdApp.setAttribute("dark", "");
    } else if (!wasNativeDark) {
      const darkTargets = [
        root,
        document.body,
        ytdApp,
        document.querySelector("ytd-watch-flexy"),
        document.querySelector("ytd-watch-metadata"),
      ];
      for (let i = 0; i < darkTargets.length; i += 1) {
        const el = darkTargets[i];
        if (el && el.hasAttribute("dark")) el.removeAttribute("dark");
      }
    } else {
      if (!root.hasAttribute("dark")) root.setAttribute("dark", "");
      if (ytdApp && !ytdApp.hasAttribute("dark")) ytdApp.setAttribute("dark", "");
    }
  }

  // In iframes (e.g. Live Chat /live_chat), sync Liquid Glass theme attributes only.
  if (window.top !== window.self) {
    let subframeMasterEnabled = true;
    let subframeGlassEnabled = DEFAULTS.macosGlass;
    const applySubframeTheme = (theme, glassEnabled, masterEnabled) => {
      const normalized = VALID_LF_THEMES.has(theme) ? theme : DEFAULT_LF_THEME;
      currentLfTheme = normalized;
      if (glassEnabled !== undefined) subframeGlassEnabled = Boolean(glassEnabled);
      if (masterEnabled !== undefined) subframeMasterEnabled = Boolean(masterEnabled);
      const active = subframeMasterEnabled && subframeGlassEnabled;
      const root = document.documentElement;
      if (!root) return;
      root.classList.toggle(CLASS_MAP.macosGlass, active);
      if (active) {
        if (root.getAttribute("data-lf-theme") !== normalized) {
          root.setAttribute("data-lf-theme", normalized);
        }
      } else if (root.hasAttribute("data-lf-theme")) {
        root.removeAttribute("data-lf-theme");
      }
      syncForcedDarkMode(active);
    };

    applySubframeTheme(currentLfTheme, DEFAULTS.macosGlass, true);

    if (document.documentElement) {
      const subframeObserver = new MutationObserver(() => {
        const root = document.documentElement;
        if (!root || !subframeMasterEnabled || !subframeGlassEnabled) return;
        if (root.getAttribute("data-lf-theme") !== currentLfTheme) {
          root.setAttribute("data-lf-theme", currentLfTheme);
        }
        if (!root.hasAttribute("dark")) {
          root.setAttribute("dark", "");
        }
      });
      subframeObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["dark", "data-lf-theme"],
      });
    }

    chrome.storage.local.get(
      { enabled: true, macosGlass: DEFAULTS.macosGlass, lfTheme: DEFAULT_LF_THEME },
      (stored) => {
        if (chrome.runtime && chrome.runtime.lastError) return;
        applySubframeTheme(stored.lfTheme, stored.macosGlass, stored.enabled !== false);
      }
    );

    chrome.storage.onChanged.addListener((changes, areaName) => {
      if (areaName !== "local" || !changes) return;
      const nextTheme = "lfTheme" in changes ? changes.lfTheme.newValue : currentLfTheme;
      const nextGlass =
        "macosGlass" in changes
          ? changes.macosGlass.newValue === undefined
            ? DEFAULTS.macosGlass
            : Boolean(changes.macosGlass.newValue)
          : undefined;
      const nextMaster =
        "enabled" in changes ? changes.enabled.newValue !== false : undefined;
      if ("lfTheme" in changes || "macosGlass" in changes || "enabled" in changes) {
        applySubframeTheme(nextTheme, nextGlass, nextMaster);
      }
    });

    return;
  }

  let isMasterEnabled = true;
  let currentDisplayName = "";
  let currentSettings = { ...DEFAULTS };
  let lastHubSignature = "";
  let hiddenContainerSelector = "";
  let hiddenVideoQuery = "";

  let guideObserver = null;
  let observedGuideHost = null;
  let bootstrapObserver = null;
  let shortsObserver = null;
  let uiRafId = null;
  let shortsRafId = null;
  const pendingShortsRoots = new Set();

  function createEl(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function createSvgIcon(pathKey, size = 30) {
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("width", String(size));
    svg.setAttribute("height", String(size));
    svg.setAttribute("aria-hidden", "true");
    svg.classList.add("ytf-hub-tile-icon");

    const path = document.createElementNS(SVG_NS, "path");
    path.setAttribute("fill", "currentColor");
    path.setAttribute("d", YOU_ICON_PATHS[pathKey] || YOU_ICON_PATHS.channel);
    svg.appendChild(path);
    return svg;
  }

  function isHomePage() {
    const path = window.location.pathname;
    return path === "/" || path === "";
  }

  function isSubscriptionsGuideSection(section) {
    const headerEl = section.querySelector("#guide-section-title");
    const headerText = headerEl ? headerEl.textContent.trim() : "";
    if (
      /^you$/i.test(headerText) ||
      section.querySelector('a#endpoint[href="/feed/you"], a#endpoint[href="/feed/history"]')
    ) {
      return false;
    }
    if (
      /^explore$/i.test(headerText) ||
      section.querySelector('a#endpoint[href="/feed/trending"], a#endpoint[href="/gaming"]')
    ) {
      return false;
    }

    const headerLink = section.querySelector("a#header-entry, h3 a#endpoint");
    const headerHref = headerLink ? headerLink.getAttribute("href") || "" : "";
    return (
      /^subscriptions$/i.test(headerText) ||
      headerHref === "/feed/channels" ||
      headerHref === "/feed/subscriptions" ||
      Boolean(section.querySelector('a#endpoint[href="/feed/channels"], a#endpoint[href^="/@"]'))
    );
  }

  function applySidebarSubscriptionsOnly() {
    const guide = document.querySelector("ytd-guide-renderer");
    if (!guide) return;

    const sections = guide.querySelectorAll("ytd-guide-section-renderer");
    if (!isMasterEnabled || !currentSettings.hideHomeFeed) {
      for (let i = 0; i < sections.length; i += 1) {
        sections[i].removeAttribute("data-ytf-subs-section");
      }
      return;
    }

    for (let i = 0; i < sections.length; i += 1) {
      const section = sections[i];
      if (isSubscriptionsGuideSection(section)) {
        if (section.getAttribute("data-ytf-subs-section") !== "true") {
          section.setAttribute("data-ytf-subs-section", "true");
        }
        const expander = section.querySelector(
          "ytd-guide-collapsible-entry-renderer:not([expanded]) #expander-item"
        );
        if (expander && expander.dataset.ytfAutoExpanded !== "true") {
          expander.dataset.ytfAutoExpanded = "true";
          (expander.querySelector("a#endpoint, tp-yt-paper-item") || expander).click();
        }
      } else if (section.hasAttribute("data-ytf-subs-section")) {
        section.removeAttribute("data-ytf-subs-section");
      }
    }
  }

  function extractYouItems() {
    const hrefs = YOU_DEFAULTS.map((item) => item.href);
    const guide = document.querySelector("ytd-guide-renderer");
    if (!guide) return { hrefs, signature: hrefs.join("|") };

    const sections = guide.querySelectorAll("ytd-guide-section-renderer");
    for (let s = 0; s < sections.length; s += 1) {
      const section = sections[s];
      const headerEl = section.querySelector("#guide-section-title");
      const headerText = headerEl ? headerEl.textContent.trim() : "";
      const isYouSection =
        /^you$/i.test(headerText) ||
        Boolean(section.querySelector('a#endpoint[href="/feed/you"], a#endpoint[href="/feed/history"]'));

      const entries = section.querySelectorAll("ytd-guide-entry-renderer");
      for (let e = 0; e < entries.length; e += 1) {
        const entry = entries[e];
        const link = entry.querySelector("a#endpoint");
        const href = link && link.getAttribute("href");
        if (!href) continue;

        const titleEl = entry.querySelector(".title");
        const lowerTitle = (titleEl ? titleEl.textContent : link.getAttribute("title") || "")
          .trim()
          .toLowerCase();

        if (href === "/feed/subscriptions" || lowerTitle === "subscriptions") {
          hrefs[1] = href;
        } else if (href === "/feed/history" || lowerTitle === "history") {
          hrefs[2] = href;
        } else if (href === "/feed/playlists" || lowerTitle === "playlists") {
          hrefs[3] = href;
        } else if (href === "/playlist?list=WL" || lowerTitle === "watch later") {
          hrefs[4] = href;
        } else if (href === "/playlist?list=LL" || lowerTitle === "liked videos") {
          hrefs[5] = href;
        } else if (
          isYouSection &&
          (lowerTitle === "your channel" || href.startsWith("/@") || href.startsWith("/channel/"))
        ) {
          hrefs[0] = href;
        }
      }
    }

    return { hrefs, signature: hrefs.join("|") };
  }

  function syncHubThemeSwatches() {
    const hub = document.getElementById("lf-focus-dashboard");
    if (!hub) return;

    const swatches = hub.querySelectorAll(".ytf-hub-tint-swatch[data-lf-swatch]");
    for (let i = 0; i < swatches.length; i += 1) {
      const btn = swatches[i];
      const isActive = btn.getAttribute("data-lf-swatch") === currentLfTheme;
      btn.classList.toggle("is-active", isActive);
      btn.setAttribute("aria-checked", isActive ? "true" : "false");
    }

    const tintLabel = document.getElementById("ytfHubTintLabel");
    if (tintLabel) {
      const nextLabel = LF_THEME_LABELS[currentLfTheme] || LF_THEME_LABELS[DEFAULT_LF_THEME];
      if (tintLabel.textContent !== nextLabel) tintLabel.textContent = nextLabel;
    }
  }

  function getTimeOfDayGreeting() {
    const hour = new Date().getHours();
    if (hour >= 5 && hour <= 11) return "Good morning";
    if (hour >= 12 && hour <= 17) return "Good afternoon";
    if (hour >= 18 && hour <= 22) return "Good evening";
    return "Good night";
  }

  function buildGreetingText() {
    const greeting = getTimeOfDayGreeting();
    const trimmed = currentDisplayName.trim();
    return trimmed ? `${greeting}, ${trimmed}` : greeting;
  }

  function syncHubGreeting() {
    const heading = document.getElementById("ytfHubGreeting");
    if (!heading) return;
    const nextText = buildGreetingText();
    if (heading.textContent !== nextText) heading.textContent = nextText;
  }

  function syncHubControlStates() {
    const hub = document.getElementById("lf-focus-dashboard");
    if (!hub) return;

    syncHubGreeting();

    const inputs = hub.querySelectorAll("input[data-ytf-setting]");
    let activeCount = 0;
    for (let i = 0; i < inputs.length; i += 1) {
      const input = inputs[i];
      const enabled = Boolean(currentSettings[input.getAttribute("data-ytf-setting")]);
      if (input.checked !== enabled) input.checked = enabled;
      if (enabled) activeCount += 1;
    }

    const statusEl = document.getElementById("ytfHubStatusCount");
    if (statusEl) {
      const nextText = `${activeCount} of ${CONTROL_ITEMS.length} active`;
      if (statusEl.textContent !== nextText) statusEl.textContent = nextText;
    }

    syncHubThemeSwatches();
  }

  function renderHomeFocusHub() {
    const homeHost = document.querySelector('ytd-browse[page-subtype="home"]');
    if (!homeHost) return false;

    const { hrefs, signature } = extractYouItems();
    const existing = document.getElementById("lf-focus-dashboard");
    if (existing && existing.parentNode === homeHost && signature === lastHubSignature) {
      syncHubControlStates();
      return true;
    }

    lastHubSignature = signature;

    const hub = createEl("section");
    hub.id = "lf-focus-dashboard";
    hub.setAttribute("aria-label", "LucidTube Focus Hub");

    const header = createEl("header", "ytf-hub-header");
    const greetingEl = createEl("h1", "ytf-hub-title", buildGreetingText());
    greetingEl.id = "ytfHubGreeting";
    header.appendChild(greetingEl);
    header.appendChild(createEl("p", "ytf-hub-subtitle", "Quick library access and live focus controls."));
    hub.appendChild(header);

    const grid = createEl("div", "ytf-hub-grid");

    // Card 1: "You" App-Tile Grid
    const youCard = createEl("div", "ytf-hub-card ytf-hub-you");
    youCard.appendChild(createEl("h2", "ytf-hub-card-title", "You"));

    const tilesWrap = createEl("div", "ytf-hub-tiles");
    for (let i = 0; i < YOU_DEFAULTS.length; i += 1) {
      const item = YOU_DEFAULTS[i];
      const link = createEl("a", "ytf-hub-tile");
      link.href = hrefs[i];
      link.appendChild(createSvgIcon(item.key, 30));
      link.appendChild(createEl("span", "ytf-hub-tile-label", item.label));
      tilesWrap.appendChild(link);
    }
    youCard.appendChild(tilesWrap);
    grid.appendChild(youCard);

    // Card 2: "Focus Controls" Card (two-way synced with chrome.storage.local)
    const controlsCard = createEl("div", "ytf-hub-card ytf-hub-controls");
    const controlsHead = createEl("div", "ytf-hub-card-head");
    controlsHead.appendChild(createEl("h2", "ytf-hub-card-title", "Focus Controls"));
    const statusPill = createEl("span", "ytf-hub-status");
    statusPill.id = "ytfHubStatusCount";
    controlsHead.appendChild(statusPill);
    controlsCard.appendChild(controlsHead);

    const controlsList = createEl("div", "ytf-hub-controls-list");
    controlsList.setAttribute("role", "list");

    for (let i = 0; i < CONTROL_ITEMS.length; i += 1) {
      const item = CONTROL_ITEMS[i];
      const row = createEl("label", "ytf-hub-control-row");
      row.setAttribute("role", "listitem");

      const copy = createEl("span", "ytf-hub-control-copy");
      copy.appendChild(createEl("span", "ytf-hub-control-title", item.title));
      copy.appendChild(createEl("span", "ytf-hub-control-subtitle", item.subtitle));

      const switchWrap = createEl("span", "ytf-hub-switch");
      const input = createEl("input");
      input.type = "checkbox";
      input.setAttribute("role", "switch");
      input.setAttribute("data-ytf-setting", item.key);
      input.checked = Boolean(currentSettings[item.key]);
      input.addEventListener("change", () => {
        const nextVal = input.checked;
        if (currentSettings[item.key] === nextVal) return;
        currentSettings[item.key] = nextVal;
        applySettings(currentSettings);
        chrome.storage.local.set({ [item.key]: nextVal });
      });

      const track = createEl("span", "ytf-hub-switch-track");
      track.setAttribute("aria-hidden", "true");

      switchWrap.appendChild(input);
      switchWrap.appendChild(track);
      row.appendChild(copy);
      row.appendChild(switchWrap);
      controlsList.appendChild(row);
    }

    controlsCard.appendChild(controlsList);

    const tintRow = createEl("div", "ytf-hub-tint-row");
    const tintCopy = createEl("span", "ytf-hub-control-copy");
    tintCopy.appendChild(createEl("span", "ytf-hub-control-title", "Glass Tint"));
    const tintLabelEl = createEl(
      "span",
      "ytf-hub-control-subtitle",
      LF_THEME_LABELS[currentLfTheme] || LF_THEME_LABELS[DEFAULT_LF_THEME]
    );
    tintLabelEl.id = "ytfHubTintLabel";
    tintCopy.appendChild(tintLabelEl);

    const swatchesWrap = createEl("div", "ytf-hub-tint-swatches");
    swatchesWrap.setAttribute("role", "radiogroup");
    swatchesWrap.setAttribute("aria-label", "Liquid Glass background tint");

    const swatchButtons = [];
    for (let i = 0; i < LF_THEME_PRESETS.length; i += 1) {
      const preset = LF_THEME_PRESETS[i];
      const btn = createEl("button", "ytf-hub-tint-swatch");
      btn.type = "button";
      btn.setAttribute("role", "radio");
      btn.setAttribute("data-lf-swatch", preset.id);
      btn.setAttribute("title", preset.label);
      btn.setAttribute("aria-label", preset.label);
      const isActive = preset.id === currentLfTheme;
      btn.classList.toggle("is-active", isActive);
      btn.setAttribute("aria-checked", isActive ? "true" : "false");

      btn.addEventListener("click", () => {
        applyLfTheme(preset.id, true);
        chrome.storage.local.set({ lfTheme: preset.id });
      });

      btn.addEventListener("keydown", (event) => {
        if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
        event.preventDefault();
        const delta = event.key === "ArrowRight" ? 1 : -1;
        const nextBtn = swatchButtons[(i + delta + swatchButtons.length) % swatchButtons.length];
        nextBtn.focus();
        nextBtn.click();
      });

      swatchButtons.push(btn);
      swatchesWrap.appendChild(btn);
    }

    tintRow.appendChild(tintCopy);
    tintRow.appendChild(swatchesWrap);
    controlsCard.appendChild(tintRow);

    grid.appendChild(controlsCard);
    hub.appendChild(grid);

    if (existing && existing.parentNode === homeHost) {
      existing.replaceWith(hub);
    } else {
      homeHost.appendChild(hub);
    }

    syncHubControlStates();
    return true;
  }

  function removeHomeFocusHub() {
    const existing = document.getElementById("lf-focus-dashboard");
    if (existing) existing.remove();
    lastHubSignature = "";
  }

  function disconnectGuideObserver() {
    if (guideObserver) {
      guideObserver.disconnect();
      guideObserver = null;
      observedGuideHost = null;
    }
  }

  function disconnectBootstrapObserver() {
    if (bootstrapObserver) {
      bootstrapObserver.disconnect();
      bootstrapObserver = null;
    }
  }

  /**
   * Single rAF-batched UI sync for sidebar Subscriptions tagging, Home Focus Hub,
   * and automatic observer narrowing to #guide once YouTube's shell mounts.
   */
  function runUiSync() {
    if (uiRafId !== null) {
      cancelAnimationFrame(uiRafId);
      uiRafId = null;
    }
    if (!isMasterEnabled || !currentSettings.hideHomeFeed) {
      applySidebarSubscriptionsOnly();
      removeHomeFocusHub();
      disconnectGuideObserver();
      disconnectBootstrapObserver();
      return;
    }

    applySidebarSubscriptionsOnly();

    const onHome = isHomePage();
    const homeMounted = onHome ? renderHomeFocusHub() : (removeHomeFocusHub(), true);
    const guideHost = document.getElementById("guide") || document.querySelector("ytd-guide-renderer");

    if (guideHost && observedGuideHost !== guideHost) {
      disconnectGuideObserver();
      observedGuideHost = guideHost;
      guideObserver = new MutationObserver(scheduleUiSync);
      guideObserver.observe(guideHost, { childList: true, subtree: true });
    } else if (!guideHost && guideObserver) {
      disconnectGuideObserver();
    }

    if (guideHost && (!onHome || homeMounted)) {
      disconnectBootstrapObserver();
    } else if (!bootstrapObserver && document.documentElement) {
      bootstrapObserver = new MutationObserver((mutations) => {
        for (let i = 0; i < mutations.length; i += 1) {
          const added = mutations[i].addedNodes;
          for (let j = 0; j < added.length; j += 1) {
            if (added[j].nodeType === 1) {
              scheduleUiSync();
              return;
            }
          }
        }
      });
      bootstrapObserver.observe(document.documentElement, { childList: true, subtree: true });
    }
  }

  function scheduleUiSync() {
    if (uiRafId !== null) return;
    uiRafId = requestAnimationFrame(() => {
      uiRafId = null;
      runUiSync();
    });
  }

  /**
   * Firefox 109-120 CSS :has() fallback: scans only newly added Element subtrees.
   */
  function markShortsInRoot(root) {
    if (!root || root.nodeType !== 1) return;
    if (root.matches && root.matches(SHORTS_LINK_SELECTOR)) {
      const container = root.closest(SHORTS_ANCESTOR_SELECTOR);
      if (container && container.getAttribute("data-ytf-shorts") !== "true") {
        container.setAttribute("data-ytf-shorts", "true");
      }
    }
    if (!root.querySelectorAll) return;
    const links = root.querySelectorAll(SHORTS_LINK_SELECTOR);
    for (let i = 0; i < links.length; i += 1) {
      const container = links[i].closest(SHORTS_ANCESTOR_SELECTOR);
      if (container && container.getAttribute("data-ytf-shorts") !== "true") {
        container.setAttribute("data-ytf-shorts", "true");
      }
    }
  }

  function syncShortsFallbackObserver(enabled) {
    if (supportsHas) return;

    if (!enabled) {
      if (shortsObserver) {
        shortsObserver.disconnect();
        shortsObserver = null;
      }
      if (shortsRafId !== null) {
        cancelAnimationFrame(shortsRafId);
        shortsRafId = null;
      }
      pendingShortsRoots.clear();
      return;
    }

    if (document.documentElement) markShortsInRoot(document.documentElement);

    if (!shortsObserver && document.documentElement) {
      shortsObserver = new MutationObserver((mutations) => {
        let hasElement = false;
        for (let i = 0; i < mutations.length; i += 1) {
          const record = mutations[i];
          const target = record.target;
          if (target && target.nodeType === 1 && (target.id === "movie_player" || target.id === "lf-focus-dashboard")) {
            continue;
          }
          const added = record.addedNodes;
          for (let j = 0; j < added.length; j += 1) {
            if (added[j].nodeType === 1) {
              pendingShortsRoots.add(added[j]);
              hasElement = true;
            }
          }
        }
        if (hasElement && shortsRafId === null) {
          shortsRafId = requestAnimationFrame(() => {
            shortsRafId = null;
            if (isMasterEnabled && currentSettings.hideShorts) {
              pendingShortsRoots.forEach((node) => {
                if (node.isConnected) markShortsInRoot(node);
              });
            }
            pendingShortsRoots.clear();
          });
        }
      });
      shortsObserver.observe(document.documentElement, { childList: true, subtree: true });
    }
  }

  function rebuildHiddenVideoQueries() {
    const selectors = [];
    if (isMasterEnabled && currentSettings.hideHomeFeed) {
      selectors.push(
        'ytd-browse[page-subtype="home"] ytd-rich-grid-renderer',
        'ytd-browse[page-subtype="home"] ytd-video-preview'
      );
    }
    if (isMasterEnabled && currentSettings.hideShorts) {
      selectors.push(
        "ytd-reel-shelf-renderer",
        "ytd-rich-shelf-renderer[is-shorts]",
        "ytm-shorts-lockup-view-model",
        "ytm-shorts-lockup-view-model-v2",
        '[data-ytf-shorts="true"]'
      );
    }
    if (isMasterEnabled && currentSettings.hideRecsComments) {
      selectors.push("#secondary #related", "ytd-watch-next-secondary-results-renderer");
    }
    hiddenContainerSelector = selectors.join(", ");
    hiddenVideoQuery = selectors.length > 0 ? selectors.map((s) => `${s} video`).join(", ") : "";
  }

  function pauseVideoIfHidden(videoEl) {
    if (!hiddenContainerSelector || !videoEl || videoEl.tagName !== "VIDEO") return;
    if (videoEl.classList.contains("html5-main-video") || videoEl.closest("#movie_player")) return;
    if (videoEl.closest(hiddenContainerSelector)) {
      videoEl.muted = true;
      if (!videoEl.paused) videoEl.pause();
    }
  }

  function pauseHiddenVideos() {
    if (!hiddenVideoQuery || !document.documentElement) return;
    const videos = document.querySelectorAll(hiddenVideoQuery);
    for (let i = 0; i < videos.length; i += 1) {
      pauseVideoIfHidden(videos[i]);
    }
  }

  function applySettings(settings) {
    rebuildHiddenVideoQueries();

    const root = document.documentElement;
    if (!root) return;

    for (let i = 0; i < SETTING_KEYS.length; i += 1) {
      const key = SETTING_KEYS[i];
      const shouldHave = isMasterEnabled && Boolean(settings[key]);
      const cls = CLASS_MAP[key];
      if (root.classList.contains(cls) !== shouldHave) {
        root.classList.toggle(cls, shouldHave);
      }
    }

    syncShortsFallbackObserver(isMasterEnabled && Boolean(settings.hideShorts));
    applyLfTheme(currentLfTheme, false);
    runUiSync();
    syncHubControlStates();
    pauseHiddenVideos();
  }

  document.addEventListener(
    "play",
    (event) => {
      if (event.target && event.target.tagName === "VIDEO") {
        pauseVideoIfHidden(event.target);
      }
    },
    true
  );

  // Re-assert dark="" and data-lf-theme if YouTube strips them during SPA navigation.
  if (document.documentElement) {
    const themeObserver = new MutationObserver(() => {
      const root = document.documentElement;
      if (!root || !isMasterEnabled || !currentSettings.macosGlass) return;
      if (root.getAttribute("data-lf-theme") !== currentLfTheme) {
        root.setAttribute("data-lf-theme", currentLfTheme);
      }
      if (!root.hasAttribute("dark")) {
        root.setAttribute("dark", "");
      }
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["dark", "data-lf-theme"],
    });
  }

  function applyLfTheme(theme, persistCache) {
    const normalized = VALID_LF_THEMES.has(theme) ? theme : DEFAULT_LF_THEME;
    currentLfTheme = normalized;
    const root = document.documentElement;
    const isGlassActive = isMasterEnabled && Boolean(currentSettings.macosGlass);
    if (root) {
      if (isGlassActive) {
        if (root.getAttribute("data-lf-theme") !== normalized) {
          root.setAttribute("data-lf-theme", normalized);
        }
      } else if (root.hasAttribute("data-lf-theme")) {
        root.removeAttribute("data-lf-theme");
      }
    }
    syncForcedDarkMode(isGlassActive);
    syncHubThemeSwatches();
    if (persistCache) {
      try {
        window.localStorage.setItem(LF_THEME_CACHE_KEY, normalized);
      } catch (_) {
        // Ignore storage write errors.
      }
    }
  }

  applySettings(currentSettings);

  if (document.readyState === "loading") {
    document.addEventListener(
      "DOMContentLoaded",
      () => {
        syncForcedDarkMode(isMasterEnabled && Boolean(currentSettings.macosGlass));
        runUiSync();
        pauseHiddenVideos();
      },
      { once: true }
    );
  }

  chrome.storage.local.get(
    { ...DEFAULTS, enabled: true, lfTheme: DEFAULT_LF_THEME, displayName: "" },
    (stored) => {
      if (chrome.runtime && chrome.runtime.lastError) return;
      const normalizedTheme = VALID_LF_THEMES.has(stored.lfTheme) ? stored.lfTheme : DEFAULT_LF_THEME;
      if (stored.lfTheme !== normalizedTheme) {
        chrome.storage.local.set({ lfTheme: normalizedTheme });
      }
      currentDisplayName = typeof stored.displayName === "string" ? stored.displayName : "";
      let diff = false;
      const nextEnabled = stored.enabled !== false;
      if (isMasterEnabled !== nextEnabled) {
        isMasterEnabled = nextEnabled;
        diff = true;
      }
      for (let i = 0; i < SETTING_KEYS.length; i += 1) {
        const key = SETTING_KEYS[i];
        const val = stored[key] === undefined ? DEFAULTS[key] : Boolean(stored[key]);
        if (currentSettings[key] !== val) {
          currentSettings[key] = val;
          diff = true;
        }
      }
      applyLfTheme(normalizedTheme, true);
      syncHubGreeting();
      if (diff) applySettings(currentSettings);
    }
  );

  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== "local" || !changes) return;

    if ("lfTheme" in changes && changes.lfTheme) {
      applyLfTheme(changes.lfTheme.newValue, true);
    }

    if ("displayName" in changes && changes.displayName) {
      currentDisplayName =
        typeof changes.displayName.newValue === "string" ? changes.displayName.newValue : "";
      syncHubGreeting();
    }

    let changed = false;
    if ("enabled" in changes && changes.enabled) {
      const nextEnabled = changes.enabled.newValue !== false;
      if (isMasterEnabled !== nextEnabled) {
        isMasterEnabled = nextEnabled;
        changed = true;
      }
    }
    for (let i = 0; i < SETTING_KEYS.length; i += 1) {
      const key = SETTING_KEYS[i];
      if (key in changes && changes[key]) {
        const nextVal = changes[key].newValue;
        const normalized = nextVal === undefined ? DEFAULTS[key] : Boolean(nextVal);
        if (currentSettings[key] !== normalized) {
          currentSettings[key] = normalized;
          changed = true;
        }
      }
    }

    if (changed) applySettings(currentSettings);
  });

  function handleSpaNavigation() {
    applySettings(currentSettings);
  }

  window.addEventListener("yt-navigate-finish", handleSpaNavigation);
  window.addEventListener("yt-page-data-updated", handleSpaNavigation);
  window.addEventListener("yt-guide-finish", scheduleUiSync);
})();
