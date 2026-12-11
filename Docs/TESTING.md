# Testing & Development Guide

## 1. Run Automated Tests
Run the unit and UI state-machine test suites with Node.js (v20+):
```pwsh
node --test tests/*.test.js
```

Verify that `Src/src/keywords.json`, `Src/src/keywords.js`, `Src/manifest.json`, and `Src/rules/gpc_headers.json` are valid and in sync:
```pwsh
node tools/intel.mjs sync-check
```

## 2. Load the Extension Locally in Chrome
1. Open `chrome://extensions` in Chrome.
2. Enable **Developer mode** (top right).
3. Click **Load unpacked** and select `E:\TestMappMcp\SmartConsent\Src` (or the `Src/` directory of your clone).
4. *(Optional)* Enable **Allow in Incognito** under *Details* to test in Incognito windows, and **Allow access to file URLs** if testing [tests/mock-consent.html](file:///E:/TestMappMcp/SmartConsent/tests/mock-consent.html) directly via `file://`.

## 3. Collect Debug Logs for Missing Sites
1. Open the SmartConsent popup and expand **Debug & log**.
2. Enable **Save event log** (opt-in, disabled by default).
3. Browse websites with cookie banners, then click **Copy log** to inspect detected button labels and scores—or click **Add missing site** to open a pre-filled GitHub Issue.
