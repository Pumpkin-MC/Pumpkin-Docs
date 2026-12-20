# Van API v0.1 naar v0.2

Registreert je plugin alleen commando’s? Probeer hem eerst met de nieuwe SDK te bouwen. `player.hasPermission(...)` blijft werken. Voor gebeurtenissen wijzig je meestal twee regels per handler.

## Welke versie heb ik nodig?

Gebruik Zig SDK `v0.3.0` voor plugin-API `pumpkin:plugin@0.2.0`. Zig haalt [zig-wasi-p3](https://github.com/MegalithOfficial/zig-wasi-p3) automatisch op.

```bash
zig fetch --save "git+https://github.com/Pumpkin-MC/pumpkin-api-zig#v0.3.0"
```

Gebruik Zig 0.17.1, `wasm-tools`, [WIT 6b55751](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/commit/6b557513c0804135620e49335b9a092f40a90c58) en een server met WASI Preview 3. Zoek in `src/bindings/plugin.wit` naar `package pumpkin:plugin@0.2.0;`. Het oude Zig-pakket `v0.2.1` gebruikt nog API v0.1. `metadata.version` is de versie van je eigen plugin. Vergelijk ook de WIT-revisies van de SDK en de server.

## Moet ik `build.zig` aanpassen?

Kies een geschikte release via de [snelstartgids](./quick-start). Staat de SDK naast je project, vervang dan de vermelding onder `.dependencies` in `build.zig.zon`.

```zig
.pumpkin_api_zig = .{ .path = "../pumpkin-api-zig" },
```

Blijf `pumpkin_api.addPlugin`, `pumpkin_api.target(b)` en `pumpkin.register` gebruiken. Zig compileert voor `wasm32-wasi`. De SDK koppelt de Preview 1-aanroepen van de standaardbibliotheek aan Preview 3. Verwijder een handmatig toegevoegde Preview 2-adapter en bouw de component opnieuw.

## De uitgang `_event` vervalt

```diff
-pub const events = .{ .player_join_event = joined };
+pub const events = .{ .player_join = joined };

-fn joined(_: pumpkin.Server, ev: *pumpkin.EventData(.player_join_event)) void {
+fn joined(_: pumpkin.Server, ev: *pumpkin.EventData(.player_join)) void {
     std.log.info("{s} joined", .{ev.player.getName()});
 }
```

Wijzig zowel de registratie in `events` of `pumpkin.on` als het type in `EventData`. Vervang `.player_chat_event` door `.player_chat` en `PlayerJoinEventData` door `PlayerJoinEvent`. Controleer de velden in `src/bindings/pumpkin/event.zig`.

## Welk event gebruik ik voor ingevoerde commando’s?

Las je in `.player_command_send_event` het veld `ev.command` of wijzigde je `ev.cancelled`? Gebruik dan `.player_command_preprocess` bij de registratie en in het type van de parameter. Als je alleen `_event` weghaalt, luister je naar een ander event.

```diff
-pub const events = .{ .player_command_send_event = intercept };
+pub const events = .{ .player_command_preprocess = intercept };

-fn intercept(_: pumpkin.Server, ev: *pumpkin.EventData(.player_command_send_event)) void {
+fn intercept(_: pumpkin.Server, ev: *pumpkin.EventData(.player_command_preprocess)) void {
     if (std.mem.eql(u8, ev.command, "oldspawn")) ev.cancelled = true;
 }
```

Typ op een testserver eerst `/oldspawn` en daarna `/oldspawn home`. Alleen de eerste opdracht wordt geannuleerd. De handler ontvangt de tekst zonder de gebruikelijke schuine streep vooraan.

Met `.player_command_send` kun je namen weghalen uit `ev.commands`, de lijst die de client ontvangt. Toegevoegde namen worden genegeerd. Spelers kunnen een verborgen commando nog steeds intypen. Controleer de rechten in het commando zelf.

### Wanneer krijgt de server mijn wijzigingen?

Standaard staat `.blocking = true`. De SDK leest de gegevens en schrijft ze direct na afloop van de handler terug, ook als er niets is gewijzigd. Voor logboekregistratie kun je dit overslaan met `.blocking = false`. Een latere taak kan het commando niet meer annuleren.

Maak je zelf testgegevens? Voeg bij `.block_break` het veld `target_world` toe. Controleer bij `.player_interact` het veld `hand`. De waarde van `clicked_face` kan ontbreken.

## Drie gewijzigde aanroepen

Laat bij `CommandSender` het serverargument weg. Voor spelers blijft `player.hasPermission(node)` hetzelfde.

```diff
-const allowed = sender.hasPermission(server, "minecraft:command.gamemode");
+const allowed = sender.hasPermission("minecraft:command.gamemode");
```

`transfer` geeft nu een boolean terug. Bij `true` staat het pakket in de wachtrij. De verbinding kan nog wegvallen voordat de speler aankomt. Gebruik `_ =` als je het resultaat wilt negeren.

```diff
-player.transfer(host, port);
+const queued = player.transfer(host, port);
+if (!queued) std.log.warn("Transfer failed for {s}", .{player.getName()});
```

Bewaar de leeftijd van de wereld als getal met teken. Bepaal bij een bestandsformaat met `u64` vóór de conversie wat je met negatieve waarden doet.

```diff
-const ticks: u64 = world.getWorldAge();
+const ticks: i64 = world.getWorldAge();
```

## `Server.broadcast` → `pumpkin.msg.broadcast`

```diff
-server.broadcast("Restart in five minutes.");
+pumpkin.msg.broadcast(server, "Restart in five minutes.");
```

Gebruik `pumpkin.msg.broadcast` voor systeemtekst. `server.broadcastMessage(message, sender)` neemt beide tekstcomponenten over. `net.Listener.broadcast` blijft beschikbaar voor TCP. Met `item.copy` en `item.canStack` behoud je de oorspronkelijke handles.

## Waarom komt mijn welkomstbericht niet aan?

Bewaar je de oorspronkelijke speler met `ev.player.keep()`, dan gebruikt de SDK een nieuwe handle voor het terugschrijven. Geef de bewaarde handle na gebruik vrij met `deinit()`. De overige handles gaan terug naar Pumpkin. Zoek de speler bij een uitgesteld bericht opnieuw op via de UUID. De speler kan intussen vertrokken zijn.

```zig
fn joined(_: pumpkin.Server, ev: *pumpkin.EventData(.player_join)) void {
    _ = pumpkin.tasks.after(.seconds(2), greet, ev.player.getId());
}

fn greet(server: pumpkin.Server, id: pumpkin.uuid.Uuid) void {
    const player = server.getPlayerByUuid(id) orelse return;
    player.sendSystemMessage(pumpkin.msg.plain("Welcome!"), false);
}
```

Kopieer tekst die je later nodig hebt naar eigen geheugen. Met `.blocking = false` gaan wijzigingen verloren. Annuleer een chatbericht in de blokkerende handler. Plan trager werk als [asynchrone taak](./async). Controleer rechten en saldo opnieuw voordat je een beloning geeft.

### Wat kan tot de volgende tick wachten?

Vertel de speler bij het aanmelden of die `/gamemode` mag gebruiken. Geef de UUID mee aan de taak en start daar de controle. Zoek de speler voor het antwoorden opnieuw op, want die kan intussen vertrokken zijn.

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

Roep bij het aanmelden `scheduleCheck(ev.player)` aan. Test met en zonder toestemming en meld je af voordat het antwoord binnenkomt. De laatste zoekopdracht levert dan `null` op. Wil je het huidige event tegenhouden, gebruik dan direct `player.hasPermission` in de blokkerende handler.

Controleer bij `error.Consumed` of je dezelfde bewerking aan `tasks.then` en `wait()` hebt doorgegeven. Kopieën delen één resultaat. Voor `http.getAsync` is `http.outbound` nodig. Het verzoek begint zodra je het aan de taak koppelt. Zie [asynchrone aanroepen](./async).

## Pumpkin laadt de plugin niet

Controleer Java- en Bedrock-pakkettypen en ververs dynamische commando’s met `ctx.reloadCommandsForEveryone()`. Controleer het resultaat van de [GameTest-registratie](./gametest). Behoud bestandsnamen, sleutels en opslagformaat tijdens de overstap.

Maak een reservekopie van de component, de configuratie en `plugins/data/<plugin-name>/`. Test op een kopie van de server en houd de naam van de plugin gelijk.

```bash
zig build
wasm-tools validate zig-out/my-zig-plugin.wasm
wasm-tools component wit zig-out/my-zig-plugin.wasm
```

Zoek naar imports zoals `pumpkin:plugin/event@0.2.0` en `wasi:cli/environment@0.3.0`. Zie je oude imports, controleer dan de afhankelijkheid en het bestand in `plugins/`. Herstart de testserver, controleer de rechten, wijzig een bericht en verbreek de verbinding voordat een uitgesteld antwoord arriveert. Controleer na een tweede herstart de opgeslagen gegevens. Herstel zo nodig server, plugin en gegevens samen.
