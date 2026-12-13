# Arkitekturplan: Auto-Reject CMP (Chrome-tillägg Manifest V3)

## Mål och syfte

### Bakgrund och problemformulering
Många svenska nyhetssajter och e-handlare använder samtyckesplattformar (CMP:er) baserade på branschramverket IAB TCF för att hantera GDPR-krav. Dessa rutor använder ofta medvetna designmönster (*dark patterns*) som gör det trivialt att godkänna spårning med ett enda klick, medan det krävs flera klick, scrollande och manuella avmarkeringar för att neka allt.

En central utmaning är skillnaden mellan två rättsliga grunder i gränssnittet:
* **Samtycke (Opt-in):** Avstängt som standard och kräver användarens aktiva godkännande.
* **Berättigat intresse (Opt-out):** Ofta **påslaget som standard** i undermenyerna. Om användaren inte aktivt går in och stänger av dessa reglage får tiotals eller hundratals annonsleverantörer ändå tillgång till besöksdata, enhetsinformation och ungefärlig plats.

Många befintliga "cookie-blockerare" döljer bara rutan visuellt eller klickar på *"Acceptera"* i bakgrunden, vilket inte skyddar användarens integritet.

### Syfte
Syftet med projektet är att utveckla ett lättviktigt, integritetsfokuserat Chrome-tillägg (Manifest V3) som automatiskt och konsekvent väljer **"Neka alla"** – inklusive att aktivt invända mot och stänga av samtliga val för **Berättigat intresse** – på svenska och internationella webbplatser.

### Tekniska mål
* **Zero-config för användaren:** Avvisningen ska ske automatiskt i bakgrunden utan att användaren behöver interagera med cookie-rutan.
* **Hög motståndskraft (Minimal underhållsbörda):** Lösningen ska inte förlita sig på sköra, obfuskerade CSS-klasser eller hårdkodade webbplatsspecifika selektorer som slutar fungera vid minsta designuppdatering.
* **Minimal prestandapåverkan:** Tillägget ska agera så tidigt som möjligt vid sidladdning och därefter koppla ner sina lyssnare så att det inte belastar webbläsaren under fortsatt läsning.

---

## Övergripande princip: Waterfall-arkitektur
För att undvika sköra selektorer baserade på obfuskerade CSS-klasser (t.ex. `.css-1x9a2b` eller `.sp_choice_type_11`) byggs tillägget som en **fyra-stegs tratt (waterfall)**. Målet är att avvisa samtycke och *Berättigat intresse* så långt ner i teknikstacken som möjligt – helst innan dialogrutan ens ritas upp – och endast falla tillbaka på semantisk UI-analys när det är absolut nödvändigt.

| Lager | Strategi | Vad det löser | Beroende av CSS/text |
| :--- | :--- | :--- | :--- |
| **1. Protokoll & Signaler** | GPC-headers & förifyllda cookies | Stoppar laglydiga CMP:er innan UI laddas | **0 %** |
| **2. CMP JavaScript-API** | Anrop direkt mot `window`-objekt | Avvisar allt via kod i bakgrunden | **0 %** |
| **3. Semantisk UI-motor** | ARIA-roller, `checked`-tillstånd & poängmodell | Hanterar flerstegsrutor & *Berättigat intresse* | **Minimalt** (endast viktade nyckelord) |
| **4. Isolerad Fallback** | Kosmetisk döljning / nätverksblockering | Sista utväg för helt skräddarsydda rutor | **Lågt** |

---

## Lager 1: Proaktiva webbläsarsignaler (Förebyggande)
Körs vid `document_start` innan sidans egna skript hinner ladda in cookie-rutan:

* **Global Privacy Control (GPC):**
  * Injicerar `navigator.globalPrivacyControl = true` i sidans huvudkontext (`MAIN` world).
  * Lägger på HTTP-headern `Sec-GPC: 1` på utgående nätverksanrop via Chromes `declarativeNetRequest`-API.
* **Pre-emptive Consent Cookies:**
  * För standardiserade plattformar (t.ex. Cookiebot och vissa OneTrust-installationer) skrivs en giltig "allt nekat"-cookie i `document.cookie` innan CMP-skriptet exekveras, vilket får sidan att tolka det som att användaren redan har nekat.

---

## Lager 2: Direkt API-kommunikation (Utan UI)
Nästan alla större svenska mediehus och e-handlare använder etablerade samtyckesplattformar (*Sourcepoint*, *Didomi*, *OneTrust*, *Quantcast*, *Cookiebot* eller *Usercentrics*). Dessa exponerar globala JavaScript-API:er i `window`.

* **Identifiering via IAB TCF (`window.__tcfapi`):**
  * Lyssnar på `window.__tcfapi('addEventListener', 2, callback)`. När en TCF-kompatibel CMP laddas returneras ett `cmpId` som identifierar leverantören.
* **Direkta avvisningsanrop:**
  * **Didomi:** `window.Didomi.setUserDisagreeToAll()`
  * **OneTrust:** `window.OneTrust.RejectAll()`
  * **Cookiebot:** `window.Cookiebot.decline()`
  * **Usercentrics:** `window.UC_UI.denyAllConsents()`

---

## Lager 3: Semantisk & tillståndsbaserad UI-motor
När en CMP saknar publikt avvisnings-API (vanligt hos t.ex. *Sourcepoint*, som används av många svenska nyhetssajter) tar UI-motorn över. Den bygger på tillgänglighetsstandarder (ARIA) och DOM-tillstånd istället för klassnamn.

### 1. Sömlös hantering av `<iframe>`
Många svenska sajter bäddar in cookie-rutan i en `<iframe>` från en tredjepartsdomän. Genom att sätta `"all_frames": true` i `manifest.json` injiceras innehållsskriptet automatiskt inuti själva iframen och kan interagera med elementen lokalt utan CORS-begränsningar.

### 2. Identifiering av dialogbehållare
Istället för CSS-klasser lokaliseras rutan via semantiska och strukturella markörer:
* `role="dialog"` eller `aria-modal="true"`
* Inbyggda `<dialog>`-element
* Överliggande containrar med högt `z-index` i kombination med scroll-låsning (`overflow: hidden` på `<body>` eller `<html>`).

### 3. Nollställning av reglage (Hanterar *Berättigat intresse*)
Istället för att parsa rubriker eller leta efter texten *"Berättigat intresse"* utgår motorn från interaktiva tillstånd inuti dialogen:
* Söker efter alla aktiva kryssrutor och switchar: `input[type="checkbox"]:checked` samt `[role="switch"][aria-checked="true"]`.
* **Skydd för nödvändiga cookies:** Ignorerar element med `disabled` eller `aria-disabled="true"`.
* **Avaktivering:** Skickar ett syntetiskt `.click()`-event (följt av `change`/`input`-events vid behov) till samtliga övriga påslagna reglage, vilket stänger av både *Samtycke* och *Berättigat intresse*.

### 4. Viktad knapp-klassificering (Scoring Engine)
Varje `<button>`, `[role="button"]` och `<a>` i dialogen poängsätts baserat på normaliserad text och `aria-label`:

* **Positiva poäng (+10):** *"neka alla"*, *"avvisa alla"*, *"endast nödvändiga"*, *"reject all"*, *"spara val"*, *"bekräfta val"*, *"spara och stäng"*
* **Navigationspoäng (+5):** *"hantera"*, *"inställningar"*, *"anpassa"*, *"visa syften"*, *"manage"*, *"options"*
* **Negativa straffpoäng (-50):** *"acceptera"*, *"godkänn"*, *"tillåt"*, *"jag förstår"*, *"agree"*, *"accept all"*

Knappen med högst totalpoäng över ett definierat tröskelvärde klickas.

---

## Tillståndsmaskin (State Machine)
För att hantera flerstegsrutor (där man först måste klicka på *"Hantera inställningar"* innan reglagen för *Berättigat intresse* blir synliga) styrs UI-motorn av en tillståndsmaskin kopplad till en `MutationObserver` (med 150 ms *debounce*):

1. **`INIT`:** Aktivera Lager 1 och lyssna efter Lager 2-API:er. Starta `MutationObserver`.
2. **`DIALOG_DETECTED`:** Cookie-dialog upptäckt. Kör poängmotorn för att hitta en direkt *"Neka alla"*-knapp.
   * *Om den hittas:* Klicka och gå till `DONE`.
   * *Om den saknas:* Gå till `EXPAND_SETTINGS`.
3. **`EXPAND_SETTINGS`:** Klicka på knappen med högst navigationspoäng (*"Hantera / Inställningar"*) och invänta nästa DOM-mutation.
4. **`TOGGLE_AND_SAVE`:** Detaljvyn är öppen. Avaktivera alla påslagna `checkbox`/`switch`-element och klicka sedan på knappen som matchar *"Spara val / Bekräfta"*. Gå till `DONE`.
5. **`DONE`:** Koppla bort `MutationObserver` efter en timeout (t.ex. 10 sekunder) så att tillägget drar 0 % CPU under fortsatt läsning.

---

## Föreslagen filstruktur (Manifest V3)

```text
auto-reject-cmp/
├── manifest.json          # Behörigheter (declarativeNetRequest, scripting, all_frames: true)
├── rules/
│   └── gpc_headers.json   # Regelverk för att injicera Sec-GPC: 1 i HTTP-headers
├── src/
│   ├── api_bridge.js      # Körs i "MAIN" world: GPC-flagga + __tcfapi / CMP-API:er
│   ├── ui_engine.js       # Körs i "ISOLATED" world: State machine, ARIA & Scoring Engine
│   └── keywords.js        # Viktade ordlistor (SV/EN) separerade från logiken
└── popup/
    ├── popup.html         # Enkelt gränssnitt som visar status och antal avvisade val
    └── popup.js           # Logik för att vitlista enskilda domäner vid behov
```

---

## Rekommenderad utvecklingsordning
1. **Fas 1 (Grundskelett & Lager 1–2):** Skapa `manifest.json`, GPC-reglerna och `api_bridge.js` för att täcka OneTrust, Didomi och Cookiebot direkt via API.
2. **Fas 2 (UI-motorn):** Implementera `ui_engine.js` med `MutationObserver`, tillståndsmaskinen och poängmodellen för att hantera flerstegsrutor (framför allt Sourcepoint på svenska nyhetssajter).
3. **Fas 3 (Testning & Finjustering):** Ladda tillägget lokalt via `chrome://extensions` (*Developer mode* -> *Load unpacked*), testa mot ett urval svenska mediesajter och justera nyckelordsvikterna i `keywords.js`.
4. **Fas 4 (Popup & Whitelist):** Lägg till popup-vyn med en paus-/whitelist-knapp för webbplatser där inloggning eller videospelare kräver specifika cookies.