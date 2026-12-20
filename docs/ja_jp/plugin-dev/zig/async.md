# 同期呼び出しと非同期呼び出し

このプレイヤーは `/time` または `/weather` を使えるでしょうか。Pumpkin はコマンドごとに別々の権限を確認します。どちらも他方に依存しないため、両方の確認を同時に開始できます。すぐに 1 つの答えだけが必要な場合は、`player.hasPermission(node)` を使ってください。

| 形式 | 処理の開始 | 結果の受け取り方 |
| --- | --- | --- |
| `player.hasPermission(node)` | すぐに | 呼び出しは `bool` を返します。 |
| `player.hasPermissionAsync(node)` | すぐに | `pumpkin.abi.Pending(bool)` を 1 つ消費します。 |
| `pumpkin.files.readAsync(path, limit)` または `pumpkin.http.getAsync(url, options)` | タスクに接続したとき | 継続処理がエラーユニオンを受け取ります。 |

直接呼び出しと `Async` メソッドの両方があるのは、非同期の WIT インポートだけです。生成されたシグネチャーを確認してください。`player.getId()` のような同期ゲッターに保留中の形式はありません。

## 独立した呼び出しをまとめて開始する

```zig
fn canChangeTimeOrWeather(player: pumpkin.Player) !bool {
    const time = player.hasPermissionAsync("minecraft:command.time");
    const weather = player.hasPermissionAsync("minecraft:command.weather");
    const canSetTime = try time.wait();
    const canSetWeather = try weather.wait();
    return canSetTime or canSetWeather;
}
```

なぜ両方のブール値を保存するのでしょうか。`(try time.wait()) or (try weather.wait())` と書くと、最初の確認が成功するたびに Zig は 2 回目の待機をスキップします。両方のリクエストはすでに開始されています。別々に待機すると、それぞれの結果をちょうど 1 回ずつ消費します。

- `ready()` は消費せずに状態をポーリングします。継続的にポーリングするループは避けてください。
- `wait()` は `error.Cancelled` または `error.Consumed` を返すことがあります。WIT の `result` では `.ok` と `.err` を別々に確認してください。
- `cancel()` は結果を破棄し、未完了の処理にキャンセルを要求します。すでに反映された効果を元に戻すことはできません。
- 保留中の値のコピーは同じ処理を共有します。消費者は 1 つにしてください。借用した引数は完了まで有効に保ってください。**Consumes** と記された引数は、呼び出しの開始時に所有権が移ります。

## Pumpkin からコールバックさせる

ここでは、サーバーがエンチャントの一覧を返すまでプラグインにやることはありません。読み込み時にタスクを予約し、`inspect` が残したところから `report` に引き継がせます。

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

`tasks.then(operation, handler, data)` は、予約したタスクまたはその継続処理の中でだけ呼び出してください。処理を受け取り、`handler(result, data)` を呼び出します。コマンドやイベントでは、処理を開始する**前に**タスクを予約してください。[遅延メッセージの例](./migration#saved-handles)を参照してください。

タスクのアリーナは中断中も保持されるので、バージョン文字列は `report` でも有効です。`inspect` のローカル変数へのポインターを使うと、スタックフレームより長生きすることになります。値で渡すか、タスクのアリーナを使ってください。結果が届く前に、ほかのコールバックがプラグインの状態を変更する可能性があります。

## ブロックせずに HTTP リクエストを行う

メタデータに `.permissions = &.{"http.outbound"}` を追加し、上の `inspect` の代わりに `fetch` を予約します。信頼できるエンドポイントを使ってください。TLS は Pumpkin が処理します。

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

通信エラーと HTTP のエラーステータスは別の分岐を通ります。`max_body` はレスポンスのバイト数の上限です。期限は設定しません。タスクが終了した後に必要なデータはコピーしてください。

## 順序とキャンセル

独立した継続処理はどちらの順序でも完了します。依存する処理は、[ファイルの書き込みと読み込み](./files#async-files)のように、最初の処理のハンドラー内で開始してください。検証エラーもキューを通過します。ハンドラーは `tasks.then` が戻った後に実行されます。

繰り返しタスクは、前回の呼び出しが中断している間はティックをスキップします。中断中のタスクをキャンセルすると、リソースを解放するためにタスクが再開されます。SDK はこの呼び出しの間だけタスクのサーバーハンドルを貸し出します。それに対して `deinit()` を呼び出さないでください。無限になりうる読み取りは避け、各タスクを有限にしてください。定期的なソケット通信には[ネットワークヘルパー](./networking)を使ってください。

低レベル I/O 向けに、`pumpkin.wasi` が生成された Preview 3 のインポートを公開します。型付きフューチャーとバイトストリーム操作も `tasks.then` に渡せます。転送が完了するまでバッファーを有効に保ち、部分転送を処理してください。

[SDK が同じティック内でコールバックを実行できる条件](./runtime#task)
