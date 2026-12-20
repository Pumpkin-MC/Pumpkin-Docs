# Synchrone und asynchrone Aufrufe

Für eine sofortige Entscheidung reicht `player.hasPermission(node)`. Asynchrone WIT-Importe haben zusätzlich eine Methode mit der Endung `Async`. Synchrone Methoden wie `player.getId()` haben nur die direkte Form.

## Unabhängige Aufrufe starten

Darf der Spieler `/time` oder `/weather` verwenden? Die Rechte sind unabhängig. Starte beide Abfragen, bevor du auf die Ergebnisse wartest.

```zig
fn canChangeTimeOrWeather(player: pumpkin.Player) !bool {
    const time = player.hasPermissionAsync("minecraft:command.time");
    const weather = player.hasPermissionAsync("minecraft:command.weather");
    const canSetTime = try time.wait();
    const canSetWeather = try weather.wait();
    return canSetTime or canSetWeather;
}
```

Beide Aufrufe starten sofort. `ready()` prüft den Zustand, `wait()` wartet und verbraucht das Ergebnis. Kopien teilen sich denselben Vorgang. Behandle `error.Cancelled` und `error.Consumed` sowie bei WIT-Ergebnissen zusätzlich `.ok` und `.err`. `cancel()` macht bereits ausgeführte Änderungen nicht rückgängig. Geliehene Handles müssen bis zum Abschluss gültig bleiben. Mit **Consumes** markierte Argumente wechseln beim Start den Besitzer.

## Während des Wartens andere Rückrufe zulassen

```zig [src/main.zig]
const std = @import("std");
const pumpkin = @import("pumpkin");
const tasks = pumpkin.tasks;

pub const std_options: std.Options = .{ .logFn = pumpkin.logFn };
pub const metadata: pumpkin.Metadata = .{
    .name = "inspect-enchantments",
    .version = "1.0.0",
};

pub fn onLoad(_: pumpkin.Context) !void {
    _ = tasks.after(.fromTicks(1), inspect, {});
}

fn inspect(server: pumpkin.Server) void {
    tasks.then(server.getAllEnchantmentIdsAsync(), report, server.getMinecraftVersion());
}

fn report(ids: []const []const u8, version: []const u8) void {
    std.log.info("Minecraft {s} has {d} enchantments", .{ version, ids.len });
}

comptime {
    pumpkin.register(@This());
}
```

Rufe `tasks.then` nur in einer geplanten Aufgabe oder ihrem Folgeaufruf auf. Der Handler erhält Ergebnis und Daten. Übergebe aus einem Ereignis die UUID an `tasks.after` und starte den Vorgang dort. Der Speicher der Aufgabe bleibt gültig, Zeiger auf lokale Variablen dagegen können ungültig werden. Wiederholungen überspringen belegte Ticks. Beim Abbruch weckt das SDK die wartende Aufgabe, um Ressourcen freizugeben. Das Server-Handle ist nur für diesen Aufruf geliehen. Rufe darauf kein `deinit()` auf.

## HTTP und Dateien

Ergänze `.permissions = &.{"http.outbound"}` in den Metadaten und plane `fetch` anstelle von `inspect` ein. Pumpkin übernimmt TLS.

```zig
fn fetch(_: pumpkin.Server) void {
    const request = pumpkin.http.getAsync("https://example.com/", .{ .max_body = 65536 });
    tasks.then(request, received, {});
}

fn received(result: pumpkin.http.AsyncResult, _: void) void {
    const response = result catch |err| {
        std.log.err("GET failed with {t}", .{err});
        return;
    };
    if (!response.ok()) {
        std.log.warn("Unexpected HTTP status {t}", .{response.status});
        return;
    }
    std.log.info("Received {d} bytes", .{response.body.len});
}
```

Prüfe Transportfehler und HTTP-Status getrennt. `max_body` begrenzt die Größe. Für Dateien verwende `pumpkin.files.readAsync(path, limit)` mit `fs.read.data` oder `writeAsync(path, bytes)` mit `fs.write.data`. Die Ergebnisse sind `pumpkin.files.Error![]const u8` und `pumpkin.files.Error!void`. Diese Helfer starten mit `tasks.then`. Auch bei ungültigen Eingaben läuft der Handler erst nach der Rückkehr von `tasks.then`. Ein Schreibvorgang kürzt die Datei. Lies sie erst nach erfolgreichem Abschluss.

[Wann läuft der Callback noch im selben Tick?](./runtime#task)
