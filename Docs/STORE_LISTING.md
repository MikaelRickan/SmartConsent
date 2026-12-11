# Chrome Web Store Listing Guide – SmartConsent

Ready-to-paste text and answers for the **Chrome Web Store Developer Dashboard**.

---

## 1. Store Listing (English – Primary)

- **Title:** `SmartConsent – Auto Reject Cookies` (34 / 45 chars)
- **Summary (Short description, max 132 chars):**
  `Automatically reject cookie consent banners and turn off Legitimate Interest tracking in the background—without hiding banners.` (125 / 132 chars)
- **Category:** `Privacy & Security` (or `Productivity`)
- **Language:** `English` (with Swedish `_locales/sv` included)

### Detailed Description
```text
SmartConsent automatically rejects cookie consent banners and actively turns off Legitimate Interest tracking—so you don't have to click through endless dark-pattern menus.

Unlike cookie blockers that only hide banners visually (or silently accept tracking in the background), SmartConsent actually rejects consent using a 4-layer approach:

1. Global Privacy Control (GPC): Sends the `Sec-GPC: 1` HTTP header and sets `navigator.globalPrivacyControl = true`.
2. Direct CMP APIs: Rejects silently in the background on major Consent Management Platforms (Didomi, OneTrust, Cookiebot, Usercentrics, Complianz, and Klaro) before the popup even renders.
3. Semantic UI Engine: Works inside iframes and open Shadow DOM trees, unchecks active consent & Legitimate Interest toggles while preserving strictly necessary cookies, and selects "Reject all" / "Save preferences" in English and Swedish.
4. Per-Site Control: Pause SmartConsent on any website, reset stored site cookies with one click ("Clear cookies & reload"), or report a missing site directly.

100% Privacy-First & Open Source:
- Zero tracking, zero analytics, and zero external servers.
- All processing happens locally in your browser.
- Source code & privacy policy: https://github.com/MikaelRickan/SmartConsent
```

---

## 2. Store Listing (Swedish – Optional Localization)

- **Sammanfattning:** `Väljer automatiskt "Neka alla" på cookie-rutor och stänger av Berättigat intresse i bakgrunden.`

---

## 3. Permission Justifications (Privacy Practices Tab)

- **Single Purpose Description:**
  `Automatically reject cookie consent banners and opt out of Legitimate Interest tracking on websites visited by the user.`

- **`<all_urls>` (Host permissions):**
  `Required to inject the GPC signal and local consent-rejection scripts into any website and embedded consent iframes the user visits.`

- **`declarativeNetRequest`:**
  `Used to attach the Sec-GPC: 1 (Global Privacy Control) HTTP header to outgoing requests and remove it on user-whitelisted domains.`

- **`storage`:**
  `Used to store user-whitelisted domains, local rejection counts, and optional opt-in debug logs locally via chrome.storage.local.`

- **`activeTab`:**
  `Used by the popup UI to display the current tab's domain and rejection status, and to pause or reset cookies for the active tab.`

- **`cookies`, `browsingData`, `scripting`:**
  `Used exclusively when the user clicks "Clear cookies & reload" in the popup to clear cookies and localStorage/sessionStorage across frames (including Incognito) so a previously saved consent choice can be re-evaluated.`

- **`alarms`:**
  `Used to schedule a daily background fetch of updated keyword JSON rules from https://mikaelrickan.github.io/SmartConsent/Src/src/keywords.json (pure JSON data, validated against schema with local fallback).`

- **Remote Code:**
  `No, I am not using Remote Code.` (All executable logic is bundled in the extension package.)

---

## 4. Privacy Policy & Assets

- **Privacy Policy URL:**
  `https://github.com/MikaelRickan/SmartConsent/blob/main/Docs/PRIVACY.md`
- **Homepage / Support URL:**
  `https://github.com/MikaelRickan/SmartConsent`
- **Store Icon:** `Src/icons/icon128.png` (`128x128`)
- **Screenshot (`1280x800` PNG, no alpha):** `Docs/store-screenshot-1280x800.png`
