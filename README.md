<p align="center">
  <img src="Src/icons/icon128.png" alt="SmartConsent logo" width="96" />
</p>

<h1 align="center">SmartConsent – Auto Reject Cookies</h1>

<p align="center">
  <strong>Ett lättviktigt, integritetsfokuserat Chrome-tillägg (Manifest V3) som automatiskt väljer <em>"Neka alla"</em> och aktivt stänger av <em>Berättigat intresse</em> i bakgrunden.</strong>
</p>

<p align="center">
  <img src="IconsDesign.jpeg" alt="SmartConsent visual identity" width="640" />
</p>

---

## Mål och syfte

Många webbplatser använder medvetna designmönster (*dark patterns*) på sina samtyckesrutor: det räcker med ett klick för att **Acceptera alla**, medan det krävs flera menyer och manuella avmarkeringar för att **Neka alla** och stänga av **Berättigat intresse** (*Legitimate Interest*).

Till skillnad från traditionella cookie-blockerare som bara döljer rutan visuellt (eller klickar *"Acceptera"* i bakgrunden) är målet med **SmartConsent** att:
- **Avvisa spårning på riktigt:** Skickar `Sec-GPC: 1`, anropar CMP:ernas egna API:er eller stänger av alla aktiva samtyckes- och *Berättigat intresse*-reglage innan det sparar.
- **Kräva noll konfiguration:** Fungerar direkt efter installation utan underhåll av sköra, sajtunika CSS-listor.
- **Respektera användarens val:** Klickar aldrig *"Acceptera"* eller vidare till *Pay-or-Consent*-betalväggar, och lagrar all data 100 % lokalt i webbläsaren.

---

## Så fungerar det (4-lagers Waterfall-arkitektur)

SmartConsent försöker avvisa spårning så tidigt och tyst som möjligt:

| Lager | Strategi | Vad det löser |
| :--- | :--- | :--- |
| **1. Protokoll & Signaler** | `Sec-GPC: 1` via `declarativeNetRequest` + `navigator.globalPrivacyControl = true` | Signalerar opt-out innan sidan laddas klart |
| **2. Direkta CMP-API:er** | Anropar `Didomi`, `OneTrust`, `Cookiebot`, `Usercentrics`, `Complianz` och `Klaro` direkt i `window` | Avvisar tyst i bakgrunden utan att rutan ens hinner visas |
| **3. Semantisk UI-motor** | `all_frames: true` + Shadow DOM (`queryAllDeep`), ARIA-roller, `checkbox`/`switch`/radio-reglage och viktad poängmodell (`sv`/`en`) | Hanterar flerstegsdialoger och stänger av *Berättigat intresse* |
| **4. Kontroll & Popup** | Lokaliserad popup (`sv`/`en`), vitlistning (inkl. `Sec-GPC`-paus), *"Rensa cookies & ladda om"* och opt-in felsökningslogg | Ger användaren full kontroll per webbplats |

---

## Installation (lokalt i Chrome)

1. Klona eller ladda ner detta repository.
2. Öppna `chrome://extensions` i Chrome och slå på **Developer mode** (*Utvecklarläge*).
3. Klicka på **Load unpacked** (*Läs in okomprimerat*) och välj mappen `Src/`.
4. *(Valfritt)* Aktivera **Allow in Incognito** under *Details* om du vill att tillägget även ska köras i inkognitofönster.

---

## Projektstruktur

```text
SmartConsent/
├── Src/                    # Själva Chrome-tillägget (Manifest V3)
│   ├── manifest.json
│   ├── _locales/           # Översättningar (sv, en)
│   ├── icons/              # 16x16, 48x48, 128x128 PNG-ikoner
│   ├── rules/              # declarativeNetRequest (Sec-GPC)
│   ├── src/                # api_bridge.js, keywords.js/json, ui_engine.js, background.js
│   └── popup/              # popup.html, popup.js
├── tests/                  # Automatiserade tester & lokal test-dialog
├── tools/                  # Internt CLI-verktyg (intel.mjs)
├── Docs/                   # Changelog, integritetspolicy, testguide m.m.
└── Spec.md                 # Ursprunglig arkitekturspecifikation
```

---

## Utveckling & Bidra

Projektet har **inga externa npm-beroenden** och kräver inget byggsteg (Node.js 20+ rekommenderas för tester och verktyg).

```pwsh
# Kör samtliga enhetstester (poängmodell + UI-motorns tillståndsmaskin)
node --test tests/*.test.js

# Verifiera att keywords.json, keywords.js, manifest.json och gpc_headers.json är synkade
node tools/intel.mjs sync-check

# Samla in nya CMP-kandidater från öppna regelbibliotek (DuckDuckGo Autoconsent & Consent-O-Matic)
node tools/intel.mjs rules
```

### Riktlinjer för bidrag (Pull Requests & Issues)
- **Nya fraser:** Uppdatera både `Src/src/keywords.json` och `DEFAULT_CONFIG` i `Src/src/keywords.js` och verifiera med `node tools/intel.mjs sync-check` + `node --test tests/*.test.js`.
- **Inga betalväggar / mörka mönster:** Knappar som leder till prenumerationer/betalning (t.ex. *Pay-or-Consent*) får aldrig läggas till som automatisk avvisning.
- **Rapportera en sajt:** Aktivera *"Spara händelselogg"* under *Felsökning & logg* i popupen, besök sajten och kopiera loggen i ett GitHub Issue.

---

## Dokumentation & Licens

- [Arkitekturspecifikation](Spec.md)
- [Ändringshistorik (Changelog)](Docs/CHANGELOG.md)
- [Integritetspolicy](Docs/PRIVACY.md)
- [Testguide](Docs/TESTING.md)
- Licens: [MIT](LICENSE)
