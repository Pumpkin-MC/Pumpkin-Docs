# Synchrone en asynchrone aanroepen

Gebruik `player.hasPermission(node)` als je meteen een antwoord nodig hebt. Asynchrone WIT-imports bieden ook een methode met het achtervoegsel `Async`. Synchrone functies zoals `player.getId()` hebben alleen de directe vorm.

## Start onafhankelijke aanroepen samen

Mag de speler `/time` of `/weather` gebruiken? De rechten staan los van elkaar. Start beide controles voordat je op de resultaten wacht.

```zig
fn canChangeTimeOrWeather(player: pumpkin.Player) !bool {
    const time = player.hasPermissionAsync("minecraft:command.time");
    const weather = player.hasPermissionAsync("minecraft:command.weather");
    const canSetTime = try time.wait();
    const canSetWeather = try weather.wait();
    return canSetTime or canSetWeather;
}
```

Beide aanroepen starten meteen. `ready()` controleert de status. `wait()` wacht en verbruikt het resultaat. Kopieën delen dezelfde bewerking. Handel `error.Cancelled` en `error.Consumed` af en controleer bij een WIT-resultaat ook `.ok` en `.err`. `cancel()` draait eerdere wijzigingen niet terug. Houd geleende handles geldig tot de bewerking klaar is. De host neemt argumenten met **Consumes** bij de start over.

## Geef de besturing terug aan Pumpkin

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

Gebruik `tasks.then` alleen in een geplande taak of een vervolgfunctie daarvan. De handler krijgt het resultaat en de meegegeven gegevens. Geef vanuit een gebeurtenis de UUID mee aan `tasks.after` en start de bewerking daar. Het taakgeheugen blijft bestaan tijdens het wachten. Vermijd verwijzingen naar lokale variabelen. Een herhalende taak slaat ticks over zolang de vorige uitvoering loopt. Bij annulering maakt de SDK de wachtende taak wakker om de middelen vrij te geven. Je leent de serverhandle alleen voor deze aanroep. Roep er geen `deinit()` op aan.

## HTTP en bestanden

Voeg `.permissions = &.{"http.outbound"}` toe aan de metadata en plan `fetch` in plaats van `inspect`. Pumpkin verzorgt TLS.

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

Controleer transportfouten en HTTP-status apart. `max_body` begrenst de grootte. Gebruik `pumpkin.files.readAsync(path, limit)` met `fs.read.data` of `writeAsync(path, bytes)` met `fs.write.data`. De resultaten zijn `pumpkin.files.Error![]const u8` en `pumpkin.files.Error!void`. Deze helpers starten bij `tasks.then`. Ook bij ongeldige invoer wordt de handler pas aangeroepen nadat `tasks.then` is teruggekeerd. Schrijven wist de eerdere inhoud. Lees pas na een geslaagde schrijfbewerking.

[Wanneer draait de callback in dezelfde tick?](./runtime#task)
