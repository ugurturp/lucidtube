  # LucidTube — Liquid Glass & Focus for YouTube

A lightweight, distraction-free YouTube browser extension (Manifest V3) built with pure HTML, CSS, and Vanilla JavaScript — zero external dependencies, build steps, or backend APIs.

## Features

- **5 Liquid Glass Dark Themes:** Switch seamlessly between **Obsidian**, **Midnight**, **Ruby**, **Emerald**, and **Sapphire** translucent glass themes.
- **Focus & Distraction Controls:**
  - **Hide Shorts:** Removes Shorts shelves, the left sidebar Shorts tab, and Shorts cards across feeds and search.
  - **Hide Home Feed:** Clears the algorithmic Home feed grid while keeping Search, Subscriptions, and direct video links intact.
  - **Hide Recs & Comments:** Hides the `#related` sidebar, end-screen overlays, and `#comments` section for deep focus.
- **Master Power Toggle:** Instantly enable or disable all visual and focus rules with a single switch—no page reload required.
- **Full Light & Dark Mode Compatibility:** Synchronizes YouTube's root theme tokens for crisp contrast across comments, popups, miniplayers, Theater Mode blending, and solid-black (`#000000`) Fullscreen letterboxes.

## Files

- `manifest.json` — Manifest V3 configuration compatible with Chrome and Chromium-based browsers (`storage` + `*://*.youtube.com/*` permissions only).
- `content.js` — Reads `chrome.storage.local` at `document_start`, listens to `chrome.storage.onChanged` for instant live updates, synchronizes theme attributes, and persists state across YouTube SPA navigation (`yt-navigate-finish`).
- `styles.css` — Scoped `html[data-lf-theme]` Liquid Glass variables, distraction-hiding rules, and Light/Dark mode contrast overrides.
- `popup.html`, `popup.css`, `popup.js` — Translucent Liquid Glass control popup featuring the master power toggle, focus switches, and theme selector.
- `icons/` — Custom squircle icons (`icon16.png`, `icon48.png`, `icon128.png`).

## Load Locally

### Chrome / Chromium
1. Download or clone this repository (`git clone https://github.com/ugurturp/lucidtube.git`).
2. Open `chrome://extensions`.
3. Enable **Developer mode** in the top-right corner.
4. Click **Load unpacked** and select the `lucidtube` folder.

### Firefox (109+)
1. Open `about:debugging#/runtime/this-firefox`.
2. Click **Load Temporary Add-on…**.
3. Select `manifest.json` inside the `lucidtube` folder.

## Manual Verification Checklist

- [ ] Extension loads in Chrome with zero manifest, permission, or icon warnings.
- [ ] Flipping the Master Power toggle or individual focus/theme controls updates YouTube immediately without refreshing.
- [ ] Navigating Home → Search → Watch → Subscriptions → Back preserves active rules across SPA transitions.
- [ ] Switching YouTube between Light and Dark themes maintains readable contrast across comments, creator badges, and description expanders.
- [ ] Theater Mode blends seamlessly with the active Liquid Glass theme, while Fullscreen playback maintains pure `#000000` letterbox bars.
