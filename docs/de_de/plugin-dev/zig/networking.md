# Netzwerk

Ersetze die URL durch einen HTTP-Dienst, der den Status eines Minecraft-Servers als JSON liefert. Der Spielport spricht kein HTTP. Der Handler nutzt `cmd = pumpkin.cmd` und `msg = pumpkin.msg`.

<!-- @include: @/en_us/plugin-dev/zig/networking.md#example -->

Auch bei HTTP 200 kann der Spielserver offline sein. `{"online":true,"players":0}` bedeutet online und leer, `{"online":false}` bedeutet offline. `res.ok()` prüft nur den HTTP-Status.

Für synchrones HTTPS brauchst du `network.dns`, `network.tcp.connect` und zum Lesen der Zertifikate `fs.read.data`. Für eine spätere Antwort verwende [http.getAsync](./async) mit `http.outbound`. Pumpkin übernimmt TLS.

[Ausführliche Anleitung auf Englisch](/plugin-dev/zig/networking)
