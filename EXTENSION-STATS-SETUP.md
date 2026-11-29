# Dagelijkse gebruikscijfers instellen

De teller op het dashboard wordt dagelijks gevuld met de **7-daagse actieve gebruikers** uit de Chrome Web Store. De drie aantallen worden opgeteld; iemand met meerdere extensies kan dus meer dan één keer meetellen.

## Eenmalig instellen

1. Maak in Google Cloud een OAuth-client en schakel de Chrome Web Store API in. De officiële [Chrome Web Store API-handleiding](https://developer.chrome.com/docs/webstore/using-api/) beschrijft dit.
2. Maak via de OAuth Playground een refresh token voor de alleen-lezen-scope `https://www.googleapis.com/auth/chromewebstore.readonly`.
3. Open de [Actions-geheimen van deze repository](https://github.com/codevictorini/yalsifyweb/settings/secrets/actions) en voeg deze geheimen toe:

   - `CWS_CLIENT_ID`
   - `CWS_CLIENT_SECRET`
   - `CWS_REFRESH_TOKEN`
   - `CWS_PUBLISHER_YALSIFY`
   - `CWS_PUBLISHER_MOD`
   - `CWS_PUBLISHER_PUNTKLIK`

   De drie publisher-ID's staan bij **Publisher → Settings** in de Chrome Web Store Developer Dashboard. Gebruik voor alle drie een Google-account dat toegang heeft tot de betreffende publisher. Als Yalsify bij een ander teamaccount hoort, moet dat account jouw Google-account toegang geven.

Daarna kun je de workflow **Update extension usage figures** één keer handmatig starten via GitHub → **Actions**. Vervolgens draait hij elke dag automatisch en publiceert Vercel de bijgewerkte teller na de commit.

De teller gebruikt alleen Chrome Web Store-cijfers; Firefox wordt niet meegeteld. De gegevens kunnen een korte vertraging hebben.
