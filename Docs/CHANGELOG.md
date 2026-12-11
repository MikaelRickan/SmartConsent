# Changelog

Alla väsentliga ändringar i **SmartConsent** (tidigare *Auto-Reject CMP*) dokumenteras i denna fil.

## [1.0.3] - 2026-12-11

### Tillagt
- **Minimal About & Stöd-fotnot:** Lade till en diskret sidfot i [Src/popup/popup.html](file:///E:/TestMappMcp/SmartConsent/Src/popup/popup.html) (lokaliserad i [en/messages.json](file:///E:/TestMappMcp/SmartConsent/Src/_locales/en/messages.json) och [sv/messages.json](file:///E:/TestMappMcp/SmartConsent/Src/_locales/sv/messages.json)) med länk till GitHub och valfri Buy Me a Coffee (`https://buymeacoffee.com/rickan`), samt [.github/FUNDING.yml](file:///E:/TestMappMcp/SmartConsent/.github/FUNDING.yml) och stödsektion i [README.md](file:///E:/TestMappMcp/SmartConsent/README.md).

## [1.0.2] - 2026-12-11

### Tillagt
- **Aktiverad GitHub Pages-synk för `keywords.json`:** Satte `REMOTE_KEYWORDS_URL` i [Src/src/background.js](file:///E:/TestMappMcp/SmartConsent/Src/src/background.js) till `https://mikaelrickan.github.io/SmartConsent/Src/src/keywords.json` med dygnsvis synk via `chrome.alarms` samt vid uppstart (`onStartup`), med strikt schemavalidering och lokal fallback.

## [1.0.1] - 2026-12-11

### Tillagt
- **"Add missing site" / "Lägg till saknad sajt":** Lade till knapp i [Src/popup/popup.html](file:///E:/TestMappMcp/SmartConsent/Src/popup/popup.html) / [Src/popup/popup.js](file:///E:/TestMappMcp/SmartConsent/Src/popup/popup.js) samt [cmp-report.yml](file:///E:/TestMappMcp/SmartConsent/.github/ISSUE_TEMPLATE/cmp-report.yml) så att användare enkelt kan rapportera saknade sajter till GitHub Issues.
- **Chrome Web Store-paket & material:** Lade till [Docs/STORE_LISTING.md](file:///E:/TestMappMcp/SmartConsent/Docs/STORE_LISTING.md) (färdiga texter & behörighetsmotiveringar) och [Docs/store-screenshot-1280x800.png](file:///E:/TestMappMcp/SmartConsent/Docs/store-screenshot-1280x800.png) (`1280×800` PNG utan alfatransparens).

## [1.0.0] - 2026-12-11

### Tillagt
- **Lokalisering (`_locales/sv` & `_locales/en`):** Lade till [Src/_locales/sv/messages.json](file:///E:/TestMappMcp/SmartConsent/Src/_locales/sv/messages.json) och [Src/_locales/en/messages.json](file:///E:/TestMappMcp/SmartConsent/Src/_locales/en/messages.json) samt `i18n`-stöd i [Src/popup/popup.html](file:///E:/TestMappMcp/SmartConsent/Src/popup/popup.html), [Src/popup/popup.js](file:///E:/TestMappMcp/SmartConsent/Src/popup/popup.js) och [Src/manifest.json](file:///E:/TestMappMcp/SmartConsent/Src/manifest.json) (`default_locale: "en"`).
- **Internt CLI-verktyg (`tools/intel.mjs`):** Lade till [tools/intel.mjs](file:///E:/TestMappMcp/SmartConsent/tools/intel.mjs) med kommandona `sync-check`, `rules` (hämtar nya CMP-kandidater från DuckDuckGo Autoconsent & Consent-O-Matic till [Docs/INTEL_REPORT.md](file:///E:/TestMappMcp/SmartConsent/Docs/INTEL_REPORT.md)) och `issues --repo <owner/repo>` (samlar in GitHub-feedback).
- **End-to-end-tester för UI-motorn:** Lade till [tests/ui_engine.test.js](file:///E:/TestMappMcp/SmartConsent/tests/ui_engine.test.js) som verifierar tvåstegsflödet, avstängning av `Berättigat intresse`-switchar, skydd för `disabled` nödvändiga cookies samt kontextskydd mot falska träffar.
- **Integritetspolicy & README:** Skapade [Docs/PRIVACY.md](file:///E:/TestMappMcp/SmartConsent/Docs/PRIVACY.md) och [README.md](file:///E:/TestMappMcp/SmartConsent/README.md).

### Ändrat
- **Opt-in för felsökningslogg:** `debugLoggingEnabled` är nu `false` som standard i [Src/src/background.js](file:///E:/TestMappMcp/SmartConsent/Src/src/background.js) och [Src/popup/popup.html](file:///E:/TestMappMcp/SmartConsent/Src/popup/popup.html).
- **Konsekvent vitlistning av `Sec-GPC`:** [Src/src/background.js](file:///E:/TestMappMcp/SmartConsent/Src/src/background.js) uppdaterar nu dynamiska `declarativeNetRequest`-regler så att `Sec-GPC: 1` inte heller skickas på vitlistade domäner.

## [0.4.6] - 2026-12-11

### Tillagt
- **Synlig händelselista i popupen:** Under *Felsökning & logg* i [Src/popup/popup.html](file:///E:/TestMappMcp/SmartConsent/Src/popup/popup.html) och [Src/popup/popup.js](file:///E:/TestMappMcp/SmartConsent/Src/popup/popup.js) visas nu de 20 senaste händelserna direkt i en kompakt lista (webbplats + begriplig status som *"Avvisad direkt"*, *"API (Didomi)"*, *"6 val avstängda"* eller *"Ej hanterad"*).

## [0.4.5] - 2026-12-11

### Fixat
- **Robustare `updateBadge` i `background.js`:** [Src/src/background.js](file:///E:/TestMappMcp/SmartConsent/Src/src/background.js) verifierar nu att fliken existerar (`chrome.tabs.get(tabId)`) innan badge sätts och rensar bara badge vid omladdning om fliken haft en aktiv status i `tabStats`, vilket helt eliminerar `No tab with id` på spekulativa/prerender-flikar.

## [0.4.4] - 2026-12-11

### Fixat
- **Åtgärdade `Uncaught (in promise) Error: No tab with id` i `background.js`:** Lade till `.catch(() => {})` på `chrome.action.setBadgeText` och `chrome.action.setBadgeBackgroundColor` i [Src/src/background.js](file:///E:/TestMappMcp/SmartConsent/Src/src/background.js), så att stängda flikar eller bakgrunds-/prerender-flikar inte längre skapar felmeddelanden i `chrome://extensions`.

## [0.4.3] - 2026-12-11

### Tillagt
- **Utökat Lager 2-stöd (`Complianz` & `Klaro`):** [Src/src/api_bridge.js](file:///E:/TestMappMcp/SmartConsent/Src/src/api_bridge.js) anropar nu även `window.cmplz_deny_all()` (Complianz för WordPress) samt `window.klaro.getManager()` (stänger av alla icke-nödvändiga tjänster via `updateConsent` + `saveAndApplyConsents`). Totalt stöds nu 6 plattformar direkt i Lager 2.

## [0.4.2] - 2026-12-11

### Tillagt
- **Utökade SV/EN-fraser från öppna CMP-mönster (CookieYes, Complianz, Klaro m.fl.):** Lade till vanliga fraser i [Src/src/keywords.json](file:///E:/TestMappMcp/SmartConsent/Src/src/keywords.json) och [Src/src/keywords.js](file:///E:/TestMappMcp/SmartConsent/Src/src/keywords.js), bl.a. `"continue without accepting"`, `"reject non-essential"`, `"use necessary cookies only"`, `"confirm my choices"`, `"save my preferences"`, `"customise"`, `"fortsätt utan att acceptera"` och `"bekräfta mina val"`, samt verifierade med nya enhetstester i [tests/scoring.test.js](file:///E:/TestMappMcp/SmartConsent/tests/scoring.test.js).

## [0.4.1] - 2026-12-11

### Tillagt
- **Internationella nyckelord efter sweep (`stackoverflow.com`, `booking.com`, `spiegel.de`):**
  - Verifierade att **Lager 2 (OneTrust)** automatiskt avvisade `stackoverflow.com` och `booking.com` (`OnetrustActiveGroups = ",C0001,"`).
  - Lade till engelska fraser från `spiegel.de` i [Src/src/keywords.json](file:///E:/TestMappMcp/SmartConsent/Src/src/keywords.json) och [Src/src/keywords.js](file:///E:/TestMappMcp/SmartConsent/Src/src/keywords.js): `"preferences"` (`+5`), `"apply settings"` (`+10`), `"consent"` / `"consent and continue"` (`-50`, med undantag för `"do not consent"`).
  - Lade till enhetstest i [tests/scoring.test.js](file:///E:/TestMappMcp/SmartConsent/tests/scoring.test.js).

## [0.4.0] - 2026-12-11

### Tillagt
- **Shadow DOM-stöd (`elgiganten.se`, `ikea.com`, `hemnet.se`):** [Src/src/ui_engine.js](file:///E:/TestMappMcp/SmartConsent/Src/src/ui_engine.js) använder nu `queryAllDeep` som söker igenom både vanlig DOM och öppna `shadowRoot`-träd för dialoger, knappar (`<summary>` inkluderat) och reglage.
- **Stöd för `role="region"` och `role="group"`:** Utökade dialogdetekteringen (med samtyckeskontext-skydd) för bl.a. IKEA, Apotea och Hemnet.
- **Nya svenska & engelska fraser efter bred webbläsarsweep (`svt.se`, `apotea.se`, `webhallen.com`, `elgiganten.se`):**
  - Lade till `"tillåt nödvändiga"`, `"tillåt endast nödvändiga"`, `"acceptera nödvändiga"`, `"acceptera endast nödvändiga"`, `"godkänn nödvändiga"`, `"godkänn endast nödvändiga"` (samt engelska motsvarigheter) och undantog dem från straffpoäng för `"tillåt"`/`"acceptera"`/`"godkänn"` i [Src/src/keywords.js](file:///E:/TestMappMcp/SmartConsent/Src/src/keywords.js) och [Src/src/keywords.json](file:///E:/TestMappMcp/SmartConsent/Src/src/keywords.json).
  - Lade till `"spara mina val"` och `"spara valda"` i `save`.
- **Nya enhetstester:** Verifierar etiketterna för SVT, Apotea, Webhallen och Elgiganten i [tests/scoring.test.js](file:///E:/TestMappMcp/SmartConsent/tests/scoring.test.js).

## [0.3.1] - 2026-12-11

### Ändrat
- **Användarvänligare texter i popupen:** Tog bort teknisk jargong i [Src/popup/popup.html](file:///E:/TestMappMcp/SmartConsent/Src/popup/popup.html) och [Src/popup/popup.js](file:///E:/TestMappMcp/SmartConsent/Src/popup/popup.js):
  - `"Domän"` → `"Webbplats"`
  - `"Ingen CMP upptäckt"` → `"Ingen cookie-ruta hittades"`
  - `"Avvisad (Lager ...)"` → `"Cookies avvisade"`
  - `"Avstängda reglage"` → `"Avstängda spårningsval"`
  - `"Rensa sajtdata & ladda om"` → `"Rensa cookies & ladda om"`
  - `"Discovery-logg"` → hopfällbar `"Felsökning & logg"` (`<details>`), stängd som standard.

## [0.3.0] - 2026-12-11

### Tillagt
- **Flerspråkig `keywords.json`-struktur:** Skapade [Src/src/keywords.json](file:///E:/TestMappMcp/SmartConsent/Src/src/keywords.json) med språkkodsindelning (`sv`, `en`) redo att byggas ut med fler språk.
- **Schemavalidering & språkslagning:** [Src/src/keywords.js](file:///E:/TestMappMcp/SmartConsent/Src/src/keywords.js) har nu `validateKeywordsConfig`, `mergeLanguageRules`, `setKeywordsConfig` och `resetKeywordsConfig` med inbyggd fallback.
- **Förberedd fjärrsynk (utan aktiv GitHub-koppling):** [Src/src/background.js](file:///E:/TestMappMcp/SmartConsent/Src/src/background.js) och [Src/src/ui_engine.js](file:///E:/TestMappMcp/SmartConsent/Src/src/ui_engine.js) är förberedda för dygnsvis synk via `chrome.alarms` (`REMOTE_KEYWORDS_URL = ""`, inga nätverksanrop görs ännu) samt strikt validering innan lagring i `chrome.storage.local`.
- **Tester:** Lade till tester för JSON-synk, schemavalidering och flerspråkig utökning (t.ex. `de`) i [tests/scoring.test.js](file:///E:/TestMappMcp/SmartConsent/tests/scoring.test.js).

## [0.2.2] - 2026-12-10

### Ändrat
- **Nytt namn för användare & sökbarhet:** Bytte namn till **SmartConsent – Auto Reject Cookies** (`short_name`: `SmartConsent`) i [Src/manifest.json](file:///E:/TestMappMcp/SmartConsent/Src/manifest.json) och [Src/popup/popup.html](file:///E:/TestMappMcp/SmartConsent/Src/popup/popup.html) samt uppdaterade beskrivningen så att både varumärket och sökord som *"Auto Reject Cookies"* / *"Neka cookies automatiskt"* syns tydligt.

## [0.2.1] - 2026-12-10

### Ändrat
- **Designikoner på plats:** Extraherade sköld-/cookie-ikonen från [IconsDesign.jpeg](file:///E:/TestMappMcp/SmartConsent/IconsDesign.jpeg), tog bort den ljusa bakgrunden runt skölden till transparent PNG och skalade ner med bikubisk filtrering till [icon16.png](file:///E:/TestMappMcp/SmartConsent/Src/icons/icon16.png), [icon48.png](file:///E:/TestMappMcp/SmartConsent/Src/icons/icon48.png) och [icon128.png](file:///E:/TestMappMcp/SmartConsent/Src/icons/icon128.png).

## [0.2.0] - 2026-12-10

### Tillagt
- **Egna ikoner:** Genererade PNG-ikoner (`16x16`, `48x48`, `128x128`) i `Src/icons/` och kopplade dem i [Src/manifest.json](file:///E:/TestMappMcp/SmartConsent/Src/manifest.json).
- **Av/på-switch för Discovery-logg:** Lade till kryssruta för att aktivera/pausa Discovery-loggning i [Src/popup/popup.html](file:///E:/TestMappMcp/SmartConsent/Src/popup/popup.html), [Src/popup/popup.js](file:///E:/TestMappMcp/SmartConsent/Src/popup/popup.js) och [Src/src/background.js](file:///E:/TestMappMcp/SmartConsent/Src/src/background.js) (`debugLoggingEnabled` i `chrome.storage.local`).

## [0.1.10] - 2026-12-10

### Fixat
- **Google Funding Choices (`"Samtycker inte"` / `"Do not consent"`):** Upptäckt via loggen från `www.rtings.com`. Lade till `"samtycker inte"` och `"do not consent"` (`+10`) i [Src/src/keywords.js](file:///E:/TestMappMcp/SmartConsent/Src/src/keywords.js) och såg till att `"samtycker"`-straffet (`-50`) inte appliceras på `"samtycker inte"`.
- **Tydligare Discovery-logg:** [Src/src/ui_engine.js](file:///E:/TestMappMcp/SmartConsent/Src/src/ui_engine.js) sorterar nu poängsatta knappar först i loggen så att åtgärdsknappar inte klipps bort av 15-radersgränsen på långa detaljsidor.
- **Enhetstest:** Lade till test för `"Samtycker inte"` mot `"Jag samtycker"` i [tests/scoring.test.js](file:///E:/TestMappMcp/SmartConsent/tests/scoring.test.js).

## [0.1.9] - 2026-12-10

### Fixat
- **Rensa sajtdata fungerar nu i inkognito och över subdomäner (`cmp.*`):** [Src/src/background.js](file:///E:/TestMappMcp/SmartConsent/Src/src/background.js) använder nu `chrome.scripting.executeScript` (`allFrames: true`) för att rensa `localStorage`/`sessionStorage` i alla ramar samt `chrome.cookies` med flikens `cookieStoreId` (via `"cookies"` och `"scripting"` i [Src/manifest.json](file:///E:/TestMappMcp/SmartConsent/Src/manifest.json)), eftersom `browsingData.remove` inte alltid rensar inkognito-sessioner eller tredjeparts-subdomäner som `cmp.aftonbladet.se`.

## [0.1.8] - 2026-12-10

### Tillagt
- **Rensa sajtdata & ladda om:** Lade till knappen **"Rensa sajtdata & ladda om"** i [Src/popup/popup.html](file:///E:/TestMappMcp/SmartConsent/Src/popup/popup.html) / [Src/popup/popup.js](file:///E:/TestMappMcp/SmartConsent/Src/popup/popup.js) samt `CLEAR_SITE_DATA` i [Src/src/background.js](file:///E:/TestMappMcp/SmartConsent/Src/src/background.js) (via `browsingData`-behörigheten i [Src/manifest.json](file:///E:/TestMappMcp/SmartConsent/Src/manifest.json)). Rensar cookies och `localStorage` för aktuell sajt (och dess rotdomän) och laddar om fliken så att gamla samtyckesval nollställs och avvisas på nytt.

## [0.1.7] - 2026-12-10

### Tillagt
- **Stöd för enskilda "Avvisa"/"Neka"-knappar per ändamål:** `disableActiveToggles` i [Src/src/ui_engine.js](file:///E:/TestMappMcp/SmartConsent/Src/src/ui_engine.js) klickar nu även på fristående `"Avvisa"` / `"Neka"`-knappar (och `[role="radio"]`) för valfria ändamål i detaljvyn (t.ex. *"Produktutveckling, personanpassning och marknadsföring"* på Aftonbladet), samtidigt som `"Avvisa personanpassad reklam"` (betalväggen) hoppas över.

## [0.1.6] - 2026-12-10

### Ändrat
- **Undviker Schibsteds betalvägg (Pay-or-Consent):** Tog bort `"avvisa personanpassad reklam"` från `reject` i [Src/src/keywords.js](file:///E:/TestMappMcp/SmartConsent/Src/src/keywords.js) och lade till `"fortsätt till betalning"` (`-50`), eftersom knappen på bl.a. `aftonbladet.se` leder till en betaltjänst (*Schibsted annonsval*, 39–49 kr/mån) istället för ett gratis "Neka alla". Tillägget öppnar nu istället `"Hantera cookies"` utan att skicka användaren till betalningssidan.

## [0.1.5] - 2026-12-10

### Fixat
- **Flersidiga avvisningsflöden (t.ex. Aftonbladet):** [Src/src/ui_engine.js](file:///E:/TestMappMcp/SmartConsent/Src/src/ui_engine.js) väntar nu `450 ms` efter ett `direct-reject`- eller `save`-klick för att verifiera att dialogen verkligen stängdes innan den går till `DONE`. Om dialogen fortfarande är öppen (t.ex. ett andra steg efter *"Avvisa personanpassad reklam"*) fortsätter tillståndsmaskinen automatiskt och loggar/hanterar nästa vy (upp till 4 klick, utan att klicka på samma element två gånger).

## [0.1.4] - 2026-12-09

### Fixat
- **Ordgränser i poängmotorn (stoppar falska träffar):** [Src/src/keywords.js](file:///E:/TestMappMcp/SmartConsent/Src/src/keywords.js) använder nu Unicode-ordgränser istället för delsträngsmatchning. Därmed matchar inte `"hantera"` i `"Hanterare för Företagsprofil"` (upptäckt på `gemini.google.com`) och `"anpassa"` matchar inte i `"Personanpassad reklam"` (upptäckt på `computersweden.se`).
- **Samtyckeskontext-kontroll:** [Src/src/ui_engine.js](file:///E:/TestMappMcp/SmartConsent/Src/src/ui_engine.js) kräver nu att dialoger och iframes innehåller samtyckesrelaterad text (t.ex. `cookie`, `samtycke`, `integritet`, `leverantörer`, `partners`) innan de hanteras, så att vanliga menyer/moduler som Googles app-meny ignoreras.
- **Svenska böjningar:** Lade till `"godkänner"`, `"accepterar"` och `"tillåter"` (`-50`) i [Src/src/keywords.js](file:///E:/TestMappMcp/SmartConsent/Src/src/keywords.js) (t.ex. `"Jag godkänner"` på `computersweden.se`).

## [0.1.3] - 2026-12-09

### Tillagt
- **Versionsnummer i popup:** [Src/popup/popup.html](file:///E:/TestMappMcp/SmartConsent/Src/popup/popup.html) och [Src/popup/popup.js](file:///E:/TestMappMcp/SmartConsent/Src/popup/popup.js) visar nu aktuellt versionsnummer (`v0.1.3`) direkt från [Src/manifest.json](file:///E:/TestMappMcp/SmartConsent/Src/manifest.json) via `chrome.runtime.getManifest().version`.

### Fixat
- **Iframe-detektering (Sourcepoint m.fl.):** [Src/src/ui_engine.js](file:///E:/TestMappMcp/SmartConsent/Src/src/ui_engine.js) faller nu tillbaka på `document.body` när skriptet körs inuti en `<iframe>` (`window.self !== window.top`) och hittar samtyckesknappar, eftersom `role="dialog"` ofta sitter på den yttre behållaren i huvudfönstret snarare än inne i iframen.

## [0.1.2] - 2026-12-09

### Ändrat
- **Utökade svenska nyckelord efter webbläsarinspektion (`aftonbladet.se`, `expressen.se`, `dn.se`):**
  - Lade till `"neka allt"`, `"avvisa allt"` och `"avvisa personanpassad reklam"` (`+10`) i [Src/src/keywords.js](file:///E:/TestMappMcp/SmartConsent/Src/src/keywords.js) för Didomi (Bonnier News) och Sourcepoint (Schibsted).
  - Lade till `"okej"` (`-50`) som straffpoäng för dark-pattern-knappar på första vyn.
- **Nya enhetstester:** Lade till tester för Didomi och Sourcepoint/Aftonbladet i [tests/scoring.test.js](file:///E:/TestMappMcp/SmartConsent/tests/scoring.test.js).

## [0.1.1] - 2026-12-09

### Tillagt
- **Inbyggd Discovery-logg:** [Src/src/ui_engine.js](file:///E:/TestMappMcp/SmartConsent/Src/src/ui_engine.js) och [Src/src/background.js](file:///E:/TestMappMcp/SmartConsent/Src/src/background.js) sparar nu de 50 senaste upptäckta dialogerna, knapptexterna, poängen och utfallet (`direct-reject`, `expand-settings`, `toggle-and-save`, `unhandled-dialog`, `api-rejected`) lokalt i `chrome.storage.local`.
- **Popup-kontroller för logg:** [Src/popup/popup.html](file:///E:/TestMappMcp/SmartConsent/Src/popup/popup.html) och [Src/popup/popup.js](file:///E:/TestMappMcp/SmartConsent/Src/popup/popup.js) har nu knappar för att **Kopiera logg** (JSON till urklipp) och **Rensa** loggen.
- **Dokumentation:** Lade till [Docs/TESTING.md](file:///E:/TestMappMcp/SmartConsent/Docs/TESTING.md) och [Docs/CHANGELOG.md](file:///E:/TestMappMcp/SmartConsent/Docs/CHANGELOG.md).

## [0.1.0] - 2026-12-09

### Tillagt
- **Grundskelett (Manifest V3):** [Src/manifest.json](file:///E:/TestMappMcp/SmartConsent/Src/manifest.json) med `declarativeNetRequest`, `storage`, `activeTab` och `all_frames: true`.
- **Lager 1 (Protokoll & Signaler):**
  - [Src/rules/gpc_headers.json](file:///E:/TestMappMcp/SmartConsent/Src/rules/gpc_headers.json) injicerar `Sec-GPC: 1` på utgående anrop.
  - [Src/src/api_bridge.js](file:///E:/TestMappMcp/SmartConsent/Src/src/api_bridge.js) sätter `navigator.globalPrivacyControl = true` i `MAIN` world.
- **Lager 2 (CMP JavaScript-API):**
  - Direkt avvisning via `window.__tcfapi` och globala API:er för **Didomi**, **OneTrust**, **Cookiebot** och **Usercentrics**.
- **Lager 3 (Semantisk UI-motor & Tillståndsmaskin):**
  - [Src/src/keywords.js](file:///E:/TestMappMcp/SmartConsent/Src/src/keywords.js) med viktade SV/EN-nyckelord (inklusive *"Hantera alternativ"*, *"Bekräfta val"* och *"Samtycker"* för Google Funding Choices).
  - [Src/src/ui_engine.js](file:///E:/TestMappMcp/SmartConsent/Src/src/ui_engine.js) med 150 ms debounced `MutationObserver`, 10 s auto-disconnect, tillståndsmaskin (`INIT` → `DIALOG_DETECTED` → `EXPAND_SETTINGS` → `TOGGLE_AND_SAVE` → `DONE`) samt automatisk avstängning av aktiva `checkbox`/`switch`-reglage (inkl. *Berättigat intresse*) med skydd för `disabled` / `aria-disabled="true"`.
- **Lager 4 (Bakgrund & Popup):**
  - [Src/src/background.js](file:///E:/TestMappMcp/SmartConsent/Src/src/background.js), [Src/popup/popup.html](file:///E:/TestMappMcp/SmartConsent/Src/popup/popup.html) och [Src/popup/popup.js](file:///E:/TestMappMcp/SmartConsent/Src/popup/popup.js) med per-flikstatus, räknare för avstängda reglage och vitlistning per domän.
- **Tester:**
  - [tests/scoring.test.js](file:///E:/TestMappMcp/SmartConsent/tests/scoring.test.js) (6 enhetstester via `node --test`).
  - [tests/mock-consent.html](file:///E:/TestMappMcp/SmartConsent/tests/mock-consent.html) för lokal manuell testning av tvåstegs-dialoger.
