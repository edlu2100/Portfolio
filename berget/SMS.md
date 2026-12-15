# SMS från Berget

Meddelanden kan öppna besökarens SMS-app direkt. För att skicka från själva
skrivbordet, anslut ett Twilio-nummer med stöd för SMS till Sverige och sätt
följande servervariabler i driftmiljön. För lokal utveckling kan de ligga i
`.env.local`.

- `DESK_TWILIO_ACCOUNT_SID`
- `DESK_TWILIO_AUTH_TOKEN`
- `DESK_TWILIO_FROM`, avsändarens Twilio-nummer med landskod

Site-hostingen behöver serverstöd för `/api/desk-sms`. Funktionen i
`api/desk-sms.mjs` kan köras som en Node-funktion på exempelvis Vercel och
serveras också av Vite lokalt. Servervariablerna ska ligga på servern.
Mottagaren finns i serverfunktionen och motsvarar numret i Kontakter.
