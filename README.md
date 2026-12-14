# YT Focus

A lightweight, distraction-free YouTube browser extension (MV3) built with pure HTML, CSS, and Vanilla JavaScript — zero external dependencies, build steps, or backend APIs.

## Files

- `manifest.json` — Manifest V3 configuration compatible with Chrome and Firefox 109+ (`storage` + `*://*.youtube.com/*` only).
- `content.js` — Reads `chrome.storage.local` at `document_start`, listens to `chrome.storage.onChanged` for instant updates without reloading, and persists state across YouTube SPA navigation (`yt-navigate-finish`).
- `styles.css` — Scoped `html.ytf-*` rules for hiding distractions and applying the macOS frosted-glass theme.
- `popup.html`, `popup.css`, `popup.js` — 300px frosted-glass popup with 4 pill toggle switches (all enabled by default).
- `icons/` — `icon16.png`, `icon48.png`, `icon128.png`.

## Load Locally

### Chrome / Chromium
1. Open `chrome://extensions`.
2. Enable **Developer mode** (top right).
3. Click **Load unpacked** and select this `yt-focus` folder.

### Firefox (109+)
1. Open `about:debugging#/runtime/this-firefox`.
2. Click **Load Temporary Add-on…**.
3. Select `manifest.json` inside this `yt-focus` folder.

## Manual Verification Checklist

- [ ] Extension loads in Chrome and Firefox with zero manifest or icon warnings.
- [ ] Opening the popup shows all 4 toggles enabled (`4 of 4 active`).
- [ ] Flipping each toggle while YouTube is open updates the page immediately without refreshing:
  - **Hide Shorts**: hides Shorts shelves, the left sidebar Shorts tab, and Shorts cards in search/feeds.
  - **Hide Home Feed**: hides the Home feed grid while keeping Search, Subscriptions, and direct video URLs working.
  - **Hide Recs & Comments**: hides the right `#related` sidebar, end-screen suggestions, and `#comments`.
  - **macOS Glass Theme**: applies frosted glass (`backdrop-filter: blur(...)`, `12px–16px` radii, hairline borders) to the masthead, sidebar, and UI containers.
- [ ] Navigating Home → Search → Watch → Subscriptions → Back preserves active rules across SPA transitions and page reloads.
- [ ] Switching YouTube between Light and Dark themes maintains readable text contrast, and fullscreen video playback is not clipped.
