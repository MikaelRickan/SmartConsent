# Integritetspolicy / Privacy Policy – SmartConsent

**Senast uppdaterad:** 2026-12-11

## Svenska
**SmartConsent** är byggt för att skydda din integritet. Tillägget samlar **inte** in, säljer eller skickar någon personlig information, webbhistorik eller identifierare till externa servrar.

- **All bearbetning sker lokalt i din webbläsare.**
- **Lokal lagring (`chrome.storage.local`):** Används enbart för att spara dina vitlistade webbplatser, en lokal räknare över antal avvisade val och – om du själv aktivt slår på *"Spara händelselogg"* – en tillfällig felsökningslogg (max 50 poster) som du när som helst kan rensa.
- **Behörigheter:**
  - `declarativeNetRequest` / `<all_urls>`: Skickar `Sec-GPC: 1` (Global Privacy Control) och kör innehållsskriptet lokalt för att avvisa cookie-dialoger.
  - `cookies`, `browsingData`, `scripting`: Används **endast** när du själv klickar på *"Rensa cookies & ladda om"* i popupen för att nollställa samtycken på den aktuella sajten.
  - `alarms`: Hämtar en gång per dygn en publik, statisk JSON-ordlista (`keywords.json`) från GitHub Pages utan att skicka någon användardata eller identifierare.

---

## English
**SmartConsent** is designed to protect your privacy. The extension does **not** collect, sell, or transmit any personal data, browsing history, or identifiers to external servers.

- **All processing runs locally inside your browser.**
- **Local storage (`chrome.storage.local`):** Used strictly to store your whitelisted domains, a local rejection counter, and—only if you explicitly opt in to *"Save event log"*—a temporary debug log (max 50 entries) that you can clear at any time.
- **Permissions:**
  - `declarativeNetRequest` / `<all_urls>`: Sends the `Sec-GPC: 1` header and runs the local content script to reject consent dialogs.
  - `cookies`, `browsingData`, `scripting`: Used **only** when you click *"Clear cookies & reload"* in the popup to reset stored consent for the active site.
  - `alarms`: Fetches a public, static JSON keyword list (`keywords.json`) once per day from GitHub Pages without transmitting any user data or identifiers.
