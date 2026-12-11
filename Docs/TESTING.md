# Test- och utvecklingsguide

## 1. Köra automatiserade tester
Kör enhetstesterna för poängmotorn med Node.js:
```pwsh
node --test tests/scoring.test.js
```

## 2. Ladda tillägget i Chrome
1. Öppna `chrome://extensions` i Chrome.
2. Aktivera **Developer mode** (Utvecklarläge) uppe till höger.
3. Klicka på **Load unpacked** (Läs in okomprimerat) och välj mappen `E:\TestMappMcp\SmartConsent\Src`.
4. (Valfritt för lokal HTML-fil) Klicka på **Details** på tillägget och aktivera **Allow access to file URLs** om du vill testa [tests/mock-consent.html](file:///E:/TestMappMcp/SmartConsent/tests/mock-consent.html) direkt via `file://`.

## 3. Hitta nya nyckelord på webbplatser (Discovery-logg)
Tillägget loggar automatiskt de 50 senaste upptäckta cookie-dialogerna (inklusive knapptexter, poäng och om någon dialog inte kunde hanteras):
1. Surfa som vanligt på webbplatser med cookie-rutor.
2. Öppna tilläggets popup och klicka på **Kopiera logg**.
3. Klistra in JSON-loggen i chatten eller granska `unhandled-dialog`-poster för att se vilka nya fraser som behöver läggas till i [Src/src/keywords.js](file:///E:/TestMappMcp/SmartConsent/Src/src/keywords.js).
