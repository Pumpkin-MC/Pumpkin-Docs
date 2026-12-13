# 同期呼び出しと非同期呼び出し

すぐに判断する場合は `player.hasPermission(node)` を使います。非同期の WIT インポートには `Async` で終わるメソッドもあります。`player.getId()` のような同期関数は直接呼び出しのみです。

## 独立した処理をまとめて開始する

プレイヤーは `/time` と `/weather` の少なくとも一方を使えるでしょうか。権限は独立しているので、両方の問い合わせを開始してから結果を待てます。

```zig
fn canChangeTimeOrWeather(player: pumpkin.Player) !bool {
    const time = player.hasPermissionAsync("minecraft:command.time");
    const weather = player.hasPermissionAsync("minecraft:command.weather");
    const canSetTime = try time.wait();
    const canSetWeather = try weather.wait();
    return canSetTime or canSetWeather;
}
```

両方の処理がすぐに始まります。`ready()` は状態だけを確認し、`wait()` は完了を待って結果を消費します。コピーも同じ処理を共有します。`error.Cancelled` と `error.Consumed` を処理し、WIT の結果ではさらに `.ok` と `.err` を確認します。`cancel()` は適用済みの変更を元に戻しません。借用したハンドルは完了まで有効に保ちます。**Consumes** と記載された引数は開始時に所有権が移ります。

## Pumpkin に制御を返す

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

`tasks.then` はスケジュールしたタスクかその継続処理の中で使います。ハンドラーは結果と指定したデータを受け取ります。イベントからは UUID を `tasks.after` に渡し、タスク内で処理を開始します。待機中はタスクのメモリが保持されます。ローカル変数へのポインターは渡さないでください。繰り返しタスクは前回の処理が完了するまで実行をスキップします。待機中のタスクをキャンセルすると、SDK はタスクを再開してリソースを解放します。サーバーハンドルはその実行中だけ借用するので、`deinit()` を呼ばないでください。

## HTTP とファイル

メタデータに `.permissions = &.{"http.outbound"}` を追加し、`inspect` の代わりに `fetch` を登録します。TLS は Pumpkin が管理します。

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

通信エラーと HTTP ステータスを別々に確認します。`max_body` はサイズの上限です。読み取りには `fs.read.data` と `pumpkin.files.readAsync(path, limit)`、書き込みには `fs.write.data` と `writeAsync(path, bytes)` を使います。結果はそれぞれ `pumpkin.files.Error![]const u8` と `pumpkin.files.Error!void` です。これらの処理は `tasks.then` で開始します。入力に誤りがあっても、ハンドラーは `tasks.then` が戻った後に呼ばれます。書き込み時に既存の内容が消えるため、読み取りは書き込み成功後に開始します。

[同じティックでコールバックが動く条件](./runtime#task)
