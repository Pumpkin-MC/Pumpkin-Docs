# Umstieg von API v0.1 auf v0.2

Wenn dein Plugin nur Befehle registriert, versuche zuerst, es mit dem neuen SDK zu bauen. `player.hasPermission(...)` funktioniert weiterhin. Bei Ereignissen änderst du in der Regel zwei Zeilen pro Handler.

## Welche Version brauche ich?

Verwende das Zig-SDK `v0.3.0` für die Plugin-API `pumpkin:plugin@0.2.0`. Zig lädt [zig-wasi-p3](https://github.com/MegalithOfficial/zig-wasi-p3) automatisch.

```bash
zig fetch --save "git+https://github.com/Pumpkin-MC/pumpkin-api-zig#v0.3.0"
```

Die Anleitung setzt Zig 0.17.1, `wasm-tools`, [WIT 6b55751](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/commit/6b557513c0804135620e49335b9a092f40a90c58) und einen Server mit WASI Preview 3 voraus. Prüfe in `src/bindings/plugin.wit`, ob dort `package pumpkin:plugin@0.2.0;` steht. Das alte Zig-Paket `v0.2.1` verwendet noch API v0.1. `metadata.version` ist die Versionsnummer deines Plugins. Vergleiche auch die WIT-Revisionen von SDK und Server.

## Was ändert sich in `build.zig`?

Wähle ein passendes Release wie im [Schnellstart](./quick-start). Liegt das SDK neben dem Projekt, ersetze in `build.zig.zon` den Eintrag unter `.dependencies`.

```zig
.pumpkin_api_zig = .{ .path = "../pumpkin-api-zig" },
```

`pumpkin_api.addPlugin`, `pumpkin_api.target(b)` und `pumpkin.register` bleiben gleich. Zig kompiliert für `wasm32-wasi`. Das SDK verbindet die Preview-1-Aufrufe der Standardbibliothek mit Preview 3. Entferne einen manuell eingebundenen Preview-2-Adapter und baue die Komponente neu.

## Das Suffix `_event` entfällt

```diff
-pub const events = .{ .player_join_event = joined };
+pub const events = .{ .player_join = joined };

-fn joined(_: pumpkin.Server, ev: *pumpkin.EventData(.player_join_event)) void {
+fn joined(_: pumpkin.Server, ev: *pumpkin.EventData(.player_join)) void {
     std.log.info("{s} joined", .{ev.player.getName()});
 }
```

Ändere den Namen sowohl in `events` oder `pumpkin.on` als auch in `EventData`. Aus `.player_chat_event` wird `.player_chat`, aus `PlayerJoinEventData` wird `PlayerJoinEvent`. Prüfe die Felder in `src/bindings/pumpkin/event.zig`.

## Welches Ereignis erfasst die Eingabe eines Befehls?

Liest dein bisheriger Handler für `.player_command_send_event` das Feld `ev.command` oder setzt er `ev.cancelled`? Verwende dann in der Registrierung und im Parameter `.player_command_preprocess`. Wenn du nur `_event` streichst, abonnierst du ein anderes Ereignis.

```diff
-pub const events = .{ .player_command_send_event = intercept };
+pub const events = .{ .player_command_preprocess = intercept };

-fn intercept(_: pumpkin.Server, ev: *pumpkin.EventData(.player_command_send_event)) void {
+fn intercept(_: pumpkin.Server, ev: *pumpkin.EventData(.player_command_preprocess)) void {
     if (std.mem.eql(u8, ev.command, "oldspawn")) ev.cancelled = true;
 }
```

Gib auf dem Testserver zuerst `/oldspawn` und danach `/oldspawn home` ein. Nur der erste Befehl wird abgebrochen. Der übliche Schrägstrich am Anfang fehlt im Handler.

Mit `.player_command_send` kannst du Namen aus der Liste `ev.commands` entfernen, die der Client erhält. Ergänzungen werden ignoriert. Spieler können ausgeblendete Befehle weiterhin eintippen. Prüfe die Berechtigung im Befehl selbst.

### Wann sieht der Server meine Änderungen?

Bei `.blocking = true` (Standard) liest das SDK den Datensatz und schreibt ihn sofort nach der Rückkehr des Handlers zurück, auch wenn alle Felder gleich geblieben sind. Für reine Protokollierung überspringt `.blocking = false` das Zurückschreiben. Eine spätere Aufgabe kann den Befehl nicht mehr abbrechen.

Wenn du Testdaten selbst erzeugst, ergänze `target_world` bei `.block_break`. Prüfe bei `.player_interact` das Feld `hand`. `clicked_face` kann fehlen.

## Drei geänderte Aufrufe

Bei `CommandSender` entfällt das Serverargument. Für Spieler bleibt `player.hasPermission(node)` unverändert.

```diff
-const allowed = sender.hasPermission(server, "minecraft:command.gamemode");
+const allowed = sender.hasPermission("minecraft:command.gamemode");
```

`transfer` gibt jetzt einen Wahrheitswert zurück. `true` bedeutet, dass das Paket in der Warteschlange liegt. Der Client kann die Verbindung vor der Ankunft verlieren. Mit `_ =` verwirfst du den Rückgabewert ausdrücklich.

```diff
-player.transfer(host, port);
+const queued = player.transfer(host, port);
+if (!queued) std.log.warn("Transfer failed for {s}", .{player.getName()});
```

Speichere das Weltalter als vorzeichenbehaftete Zahl. Falls deine Datei `u64` verlangt, behandle negative Werte vor der Umwandlung.

```diff
-const ticks: u64 = world.getWorldAge();
+const ticks: i64 = world.getWorldAge();
```

## `Server.broadcast` → `pumpkin.msg.broadcast`

```diff
-server.broadcast("Restart in five minutes.");
+pumpkin.msg.broadcast(server, "Restart in five minutes.");
```

`pumpkin.msg.broadcast` sendet Systemtext. `server.broadcastMessage(message, sender)` übernimmt beide Textkomponenten. `net.Listener.broadcast` bleibt für TCP erhalten. Mit `item.copy` und `item.canStack` kannst du Stapel kopieren und vergleichen, ohne die ursprünglichen Handles abzugeben.

## Warum funktioniert die verzögerte Begrüßung nicht mehr?

Wenn du den ursprünglichen Spieler mit `ev.player.keep()` behältst, holt das SDK zum Zurückschreiben ein neues Handle. Gib das gespeicherte Handle später mit `deinit()` frei. Alle anderen Handles gehen zurück an Pumpkin. Für verzögerte Nachrichten reicht die UUID. Prüfe beim Senden, ob der Spieler noch online ist.

```zig
fn joined(_: pumpkin.Server, ev: *pumpkin.EventData(.player_join)) void {
    _ = pumpkin.tasks.after(.seconds(2), greet, ev.player.getId());
}

fn greet(server: pumpkin.Server, id: pumpkin.uuid.Uuid) void {
    const player = server.getPlayerByUuid(id) orelse return;
    player.sendSystemMessage(pumpkin.msg.plain("Welcome!"), false);
}
```

Kopiere benötigte Zeichenketten in eigenen Speicher. Bei `.blocking = false` werden Änderungen verworfen. Entscheide im blockierenden Handler, ob eine Nachricht unterdrückt werden soll. Starte längere Arbeiten in einer [geplanten Aufgabe](./async). Prüfe Berechtigungen und Guthaben vor der Auszahlung erneut.

### Was kann bis zum nächsten Tick warten?

Zeige dem Spieler beim Beitritt, ob er `/gamemode` verwenden darf. Übergib seine UUID an die Aufgabe und starte dort die Abfrage. Suche ihn vor dem Antworten erneut, da er inzwischen offline sein kann.

```zig
fn scheduleCheck(player: pumpkin.Player) void {
    _ = pumpkin.tasks.after(.fromTicks(1), checkPermission, player.getId());
}

fn checkPermission(server: pumpkin.Server, id: pumpkin.uuid.Uuid) void {
    const player = server.getPlayerByUuid(id) orelse return;
    const pending = player.hasPermissionAsync("minecraft:command.gamemode");
    pumpkin.tasks.then(pending, reply, .{ .server = server, .id = id });
}

fn reply(allowed: bool, data: anytype) void {
    const player = data.server.getPlayerByUuid(data.id) orelse return;
    const text = if (allowed) "You can use /gamemode" else "You do not have permission to use /gamemode";
    player.sendSystemMessage(pumpkin.msg.plain(text), false);
}
```

Rufe beim Beitritt `scheduleCheck(ev.player)` auf. Teste mit und ohne Berechtigung und melde dich vor der Antwort ab. Im letzten Fall liefert die Suche `null`. Musst du das aktuelle Ereignis verhindern, prüfe `player.hasPermission` direkt im blockierenden Handler.

Bei `error.Consumed` prüfe, ob du dieselbe Operation an `tasks.then` und `wait()` übergeben hast. Kopien teilen sich das Ergebnis. `http.getAsync` braucht `http.outbound` und startet beim Anhängen an die Aufgabe. Siehe [asynchrone Aufrufe](./async).

## Pumpkin lädt das Plugin nicht

Prüfe eigene Pakettypen für Java und Bedrock. Aktualisiere dynamische Befehle mit `ctx.reloadCommandsForEveryone()`. Prüfe das Ergebnis der [GameTest-Registrierung](./gametest). Behalte Dateinamen, Schlüssel und Datenformat beim Umstieg bei.

Sichere die funktionierende Komponente, die Konfiguration und `plugins/data/<plugin-name>/`. Verwende eine Kopie des Servers und behalte den Namen des Plugins bei.

```bash
zig build
wasm-tools validate zig-out/my-zig-plugin.wasm
wasm-tools component wit zig-out/my-zig-plugin.wasm
```

Erwarte Importe wie `pumpkin:plugin/event@0.2.0` und `wasi:cli/environment@0.3.0`. Bei alten Importen prüfe die Abhängigkeit und die nach `plugins/` kopierte Datei. Starte den Testserver neu, prüfe die Berechtigungen, ändere eine Nachricht und melde dich vor einer verzögerten Antwort ab. Kontrolliere gespeicherte Daten nach einem weiteren Neustart. Stelle bei Bedarf Server, Plugin und Daten gemeinsam wieder her.
