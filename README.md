<p align="center">
  <img src="Src/icons/icon128.png" alt="SmartConsent logo" width="96" />
</p>

<h1 align="center">SmartConsent – Auto Reject Cookies</h1>

<p align="center">
  <strong>A lightweight, privacy-focused Chrome Extension (Manifest V3) that automatically chooses <em>"Reject All"</em> on cookie banners and actively turns off <em>Legitimate Interest</em> tracking in the background.</strong>
</p>

<p align="center">
  <img src="Docs/popup-screenshot.png" alt="SmartConsent popup screenshot" width="320" />
</p>

---

## Goal & Purpose

Many websites rely on dark patterns in their cookie consent dialogs: accepting all tracking takes a single click, while rejecting everything and opting out of **Legitimate Interest** requires navigating multiple menus and manually toggling dozens of switches.

Unlike traditional cookie blockers that only hide banners visually (or click *"Accept"* in the background), **SmartConsent** is built to:
- **Actually reject tracking:** Sends `Sec-GPC: 1`, invokes Consent Management Platform (CMP) JavaScript APIs directly, or turns off all active consent and Legitimate Interest toggles before saving.
- **Work with zero configuration:** No brittle, site-specific CSS selector lists to maintain.
- **Respect user intent:** Never clicks *"Accept"* or routes you into *Pay-or-Consent* subscription walls, and keeps 100% of data local in your browser.

---

## How It Works (4-Layer Waterfall Architecture)

SmartConsent resolves consent as early and quietly as possible:

| Layer | Strategy | What It Solves |
| :--- | :--- | :--- |
| **1. Protocol & Signals** | `Sec-GPC: 1` via `declarativeNetRequest` + `navigator.globalPrivacyControl = true` | Signals opt-out before the page finishes loading |
| **2. Direct CMP APIs** | Calls `Didomi`, `OneTrust`, `Cookiebot`, `Usercentrics`, `Complianz`, and `Klaro` directly in `window` | Rejects silently in the background before UI appears |
| **3. Semantic UI Engine** | `all_frames: true` + Shadow DOM (`queryAllDeep`), ARIA roles, `checkbox`/`switch`/radio toggles, and weighted scoring (`en`/`sv`) | Handles multi-step dialogs and turns off Legitimate Interest |
| **4. Control & Popup** | Localized popup (`en`/`sv`), per-site whitelist (including `Sec-GPC` pause), *"Clear cookies & reload"*, and opt-in debug log | Gives users full per-site control |

---

## Installation (Load Unpacked in Chrome)

1. Clone or download this repository.
2. Open `chrome://extensions` in Chrome and enable **Developer mode**.
3. Click **Load unpacked** and select the `Src/` folder.
4. *(Optional)* Enable **Allow in Incognito** under *Details* if you want SmartConsent active in Incognito windows.

---

## Project Structure

```text
SmartConsent/
├── Src/                    # Chrome Extension package (Manifest V3)
│   ├── manifest.json
│   ├── _locales/           # Translations (en, sv)
│   ├── icons/              # 16x16, 48x48, 128x128 PNG icons
│   ├── rules/              # declarativeNetRequest (Sec-GPC)
│   ├── src/                # api_bridge.js, keywords.js/json, ui_engine.js, background.js
│   └── popup/              # popup.html, popup.js
├── tests/                  # Automated tests & local mock consent page
├── tools/                  # Internal CLI tool (intel.mjs)
├── Docs/                   # Changelog, privacy policy, testing guide
└── Spec.md                 # Initial architecture specification
```

---

## Development & Contributing

This project has **zero external npm dependencies** and requires no build step (Node.js 20+ recommended for tests and tools).

```pwsh
# Run all unit & state-machine tests
node --test tests/*.test.js

# Verify keywords.json, keywords.js, manifest.json, and gpc_headers.json are in sync
node tools/intel.mjs sync-check

# Fetch new CMP candidates from open rulebases (DuckDuckGo Autoconsent & Consent-O-Matic)
node tools/intel.mjs rules
```

### Contribution Guidelines
- **Adding keywords:** Update both `Src/src/keywords.json` and `DEFAULT_CONFIG` in `Src/src/keywords.js`, then verify with `node tools/intel.mjs sync-check` and `node --test tests/*.test.js`.
- **No Pay-or-Consent traps:** Buttons that lead to paid subscriptions must never be scored as free reject actions.
- **Reporting a site:** Enable *"Save event log"* under *Debug & log* in the popup, visit the site, and paste the copied JSON log into a GitHub Issue.

---

## Documentation & License

- [Architecture Spec](Spec.md)
- [Changelog](Docs/CHANGELOG.md)
- [Privacy Policy](Docs/PRIVACY.md)
- [Testing Guide](Docs/TESTING.md)
- License: [MIT](LICENSE)

---

## Support

SmartConsent is 100% free, open-source, and runs locally in your browser with zero tracking. If it saves you time and frustration, you can optionally [buy me a coffee](https://buymeacoffee.com/rickan).
