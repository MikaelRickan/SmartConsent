# Changelog

All notable changes to **SmartConsent** (formerly *Auto-Reject CMP*) are documented in this file.

## [1.0.4] - 2026-12-11

### Added
- **Multi-language Popup UI (8 languages):** Added `_locales` translations for Danish (`da`), Norwegian (`nb`), Finnish (`fi`), German (`de`), French (`fr`), and Spanish (`es`) alongside English (`en`) and Swedish (`sv`), plus an interactive language selector in [Src/popup/popup.html](file:///E:/TestMappMcp/SmartConsent/Src/popup/popup.html) and [Src/popup/popup.js](file:///E:/TestMappMcp/SmartConsent/Src/popup/popup.js) (including localized log outcomes).

### Changed
- **English documentation & Store assets:** Translated [Docs/TESTING.md](file:///E:/TestMappMcp/SmartConsent/Docs/TESTING.md) and [Docs/CHANGELOG.md](file:///E:/TestMappMcp/SmartConsent/Docs/CHANGELOG.md) to English and updated [Docs/popup-screenshot.png](file:///E:/TestMappMcp/SmartConsent/Docs/popup-screenshot.png) and [Docs/store-screenshot-1280x800.png](file:///E:/TestMappMcp/SmartConsent/Docs/store-screenshot-1280x800.png) to English.
- **Swedish support link:** Updated the Swedish footer link text in [Src/_locales/sv/messages.json](file:///E:/TestMappMcp/SmartConsent/Src/_locales/sv/messages.json) to `"Stöd projektet"`.

## [1.0.3] - 2026-12-11

### Added
- **Minimal About & Support footer:** Added a discreet footer in [Src/popup/popup.html](file:///E:/TestMappMcp/SmartConsent/Src/popup/popup.html) with links to GitHub and Buy Me a Coffee (`https://buymeacoffee.com/rickan`), plus [.github/FUNDING.yml](file:///E:/TestMappMcp/SmartConsent/.github/FUNDING.yml) and a Support section in [README.md](file:///E:/TestMappMcp/SmartConsent/README.md).

## [1.0.2] - 2026-12-11

### Added
- **GitHub Pages remote keywords sync:** Enabled `REMOTE_KEYWORDS_URL` in [Src/src/background.js](file:///E:/TestMappMcp/SmartConsent/Src/src/background.js) pointing to `https://mikaelrickan.github.io/SmartConsent/Src/src/keywords.json` with daily `chrome.alarms` sync, `onStartup` sync, strict schema validation, and built-in fallback.

## [1.0.1] - 2026-12-11

### Added
- **"Add missing site" button & Issue template:** Added button in [Src/popup/popup.html](file:///E:/TestMappMcp/SmartConsent/Src/popup/popup.html) / [Src/popup/popup.js](file:///E:/TestMappMcp/SmartConsent/Src/popup/popup.js) and [.github/ISSUE_TEMPLATE/cmp-report.yml](file:///E:/TestMappMcp/SmartConsent/.github/ISSUE_TEMPLATE/cmp-report.yml).
- **Chrome Web Store assets:** Added [Docs/STORE_LISTING.md](file:///E:/TestMappMcp/SmartConsent/Docs/STORE_LISTING.md) and [Docs/store-screenshot-1280x800.png](file:///E:/TestMappMcp/SmartConsent/Docs/store-screenshot-1280x800.png).

## [1.0.0] - 2026-12-11

### Added
- **Localization (`_locales/sv` & `_locales/en`):** Added `i18n` support in popup and `manifest.json` (`default_locale: "en"`).
- **Internal CLI tool (`tools/intel.mjs`):** Added [tools/intel.mjs](file:///E:/TestMappMcp/SmartConsent/tools/intel.mjs) with `sync-check`, `rules`, and `issues` commands.
- **UI Engine state-machine tests:** Added [tests/ui_engine.test.js](file:///E:/TestMappMcp/SmartConsent/tests/ui_engine.test.js) covering two-step flows, Legitimate Interest toggles, necessary-cookie protection, and context guards.
- **Privacy Policy & README:** Added [Docs/PRIVACY.md](file:///E:/TestMappMcp/SmartConsent/Docs/PRIVACY.md) and [README.md](file:///E:/TestMappMcp/SmartConsent/README.md).

### Changed
- **Opt-in debug logging:** `debugLoggingEnabled` now defaults to `false`.
- **Consistent `Sec-GPC` whitelisting:** Dynamic `declarativeNetRequest` rule removes `Sec-GPC` on whitelisted domains.

## [0.4.0] - 2026-12-11

### Added
- **Shadow DOM & `role="region"`/`role="group"` support:** Added `queryAllDeep` in [Src/src/ui_engine.js](file:///E:/TestMappMcp/SmartConsent/Src/src/ui_engine.js) for open Shadow DOM trees and `<summary>` triggers.
- **Expanded SV/EN keyword coverage:** Added essential-only phrases (e.g., `"tillåt nödvändiga"`, `"acceptera nödvändiga"`, `"spara mina val"`, `"preferences"`, `"apply settings"`, `"continue without accepting"`) with penalty exceptions.

## [0.1.0] - 2026-12-09

### Added
- Initial 4-layer Waterfall Chrome Manifest V3 implementation (`Sec-GPC`, Layer 2 CMP APIs, Layer 3 Semantic UI Engine, Layer 4 Popup & Whitelist).
