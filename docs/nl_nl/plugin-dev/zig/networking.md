# Netwerk

Vervang de URL door die van een HTTP-dienst die de serverstatus als JSON levert. De spelpoort spreekt geen HTTP. De handler gebruikt `cmd = pumpkin.cmd` en `msg = pumpkin.msg`.

<!-- @include: @/en_us/plugin-dev/zig/networking.md#example -->

Ook bij HTTP 200 kan de spelserver offline zijn. `{"online":true,"players":0}` betekent online en leeg, `{"online":false}` betekent offline. `res.ok()` controleert alleen de HTTP-status.

Synchroon HTTPS vereist `network.dns`, `network.tcp.connect` en `fs.read.data` voor de certificaten. Kan het antwoord wachten, gebruik dan [http.getAsync](./async) met `http.outbound`. Pumpkin verzorgt TLS.

[Uitgebreide Engelstalige gids](/plugin-dev/zig/networking)
