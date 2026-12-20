# プラグイン API v0.1 から v0.2 への移行

コマンド登録だけのプラグインなら、まず新しい SDK でビルドしてみてください。`player.hasPermission(...)` はそのまま使えます。イベントを扱う場合は、通常ハンドラーごとに 2 行変更します。

## どの v0.2 を使えばよいですか？

プラグイン API `pumpkin:plugin@0.2.0` には Zig SDK `v0.3.0` を使います。[zig-wasi-p3](https://github.com/MegalithOfficial/zig-wasi-p3) は自動的に取得されます。

```bash
zig fetch --save "git+https://github.com/Pumpkin-MC/pumpkin-api-zig#v0.3.0"
```

このガイドでは Zig 0.17.1、`wasm-tools`、[WIT 6b55751](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/commit/6b557513c0804135620e49335b9a092f40a90c58)、WASI Preview 3 対応サーバーを使用します。SDK の `src/bindings/plugin.wit` に `package pumpkin:plugin@0.2.0;` があることを確認してください。Zig パッケージの旧タグ `v0.2.1` は API v0.1 用です。`metadata.version` はプラグイン自身のバージョンです。SDK とサーバーの WIT リビジョンも比較してください。

## `build.zig` の変更は必要ですか？

[クイックスタート](./quick-start)に従って対応リリースを選びます。プロジェクトと同じ親ディレクトリに SDK を置いた場合は、`build.zig.zon` の `.dependencies` 内の項目を差し替えます。

```zig
.pumpkin_api_zig = .{ .path = "../pumpkin-api-zig" },
```

`pumpkin_api.addPlugin`、`pumpkin_api.target(b)`、`pumpkin.register` は引き続き使用できます。Zig のターゲットは `wasm32-wasi` です。SDK が標準ライブラリの Preview 1 呼び出しを Preview 3 に接続します。古い Preview 2 アダプターを手動で追加する処理を削除し、再ビルドします。

## イベント名から `_event` がなくなりました

```diff
-pub const events = .{ .player_join_event = joined };
+pub const events = .{ .player_join = joined };

-fn joined(_: pumpkin.Server, ev: *pumpkin.EventData(.player_join_event)) void {
+fn joined(_: pumpkin.Server, ev: *pumpkin.EventData(.player_join)) void {
     std.log.info("{s} joined", .{ev.player.getName()});
 }
```

`events` または `pumpkin.on` の登録と `EventData` の引数を両方変更します。`.player_chat_event` は `.player_chat` に、`PlayerJoinEventData` は `PlayerJoinEvent` に変わります。各フィールドは `src/bindings/pumpkin/event.zig` で確認できます。

## 入力されたコマンドを処理するイベントはどれですか？

以前の `.player_command_send_event` で `ev.command` を読んだり `ev.cancelled` を設定したりしていた場合、登録と引数の型を両方とも `.player_command_preprocess` に変更します。`_event` を削るだけでは別のイベントを受け取ります。

```diff
-pub const events = .{ .player_command_send_event = intercept };
+pub const events = .{ .player_command_preprocess = intercept };

-fn intercept(_: pumpkin.Server, ev: *pumpkin.EventData(.player_command_send_event)) void {
+fn intercept(_: pumpkin.Server, ev: *pumpkin.EventData(.player_command_preprocess)) void {
     if (std.mem.eql(u8, ev.command, "oldspawn")) ev.cancelled = true;
 }
```

テストサーバーで `/oldspawn` と `/oldspawn home` を順に入力してください。最初のコマンドだけがキャンセルされます。通常の先頭のスラッシュはハンドラーに渡されません。

候補を隠す場合は `.player_command_send` の `ev.commands` から名前を削除します。追加した名前は無視されます。候補に表示されなくても手入力はできるので、権限はコマンド側で確認してください。

### 変更はいつ反映されますか？

既定の `.blocking = true` では SDK がレコードを読み、ハンドラーが戻ると変更の有無にかかわらず書き戻します。ログを取るだけなら `.blocking = false` で書き戻しを省けます。後から実行するタスクでコマンドをキャンセルすることはできません。

テストでイベントを組み立てる場合、`.block_break` に `target_world` を追加してください。`.player_interact` では `hand` を確認し、`clicked_face` は値があるときだけ使います。

## 変更された 3 つの呼び出し

`CommandSender` の権限確認からサーバー引数を外します。`player.hasPermission(node)` は従来どおりです。

```diff
-const allowed = sender.hasPermission(server, "minecraft:command.gamemode");
+const allowed = sender.hasPermission("minecraft:command.gamemode");
```

`transfer` の戻り値は `bool` です。`true` はパケットが送信待ちになったことを示します。転送先に到着する前に切断される場合もあります。結果を使わない場合は `_ =` で破棄します。

```diff
-player.transfer(host, port);
+const queued = player.transfer(host, port);
+if (!queued) std.log.warn("Transfer failed for {s}", .{player.getName()});
```

ワールドの経過時間は符号付き整数で保存します。ファイル形式が `u64` なら、変換前に負の値の扱いを決めてください。

```diff
-const ticks: u64 = world.getWorldAge();
+const ticks: i64 = world.getWorldAge();
```

## `Server.broadcast` → `pumpkin.msg.broadcast`

```diff
-server.broadcast("Restart in five minutes.");
+pumpkin.msg.broadcast(server, "Restart in five minutes.");
```

システムメッセージには `pumpkin.msg.broadcast` を使います。チャット用の `server.broadcastMessage(message, sender)` は両方のテキストコンポーネントの所有権を受け取ります。TCP 用の `net.Listener.broadcast` はそのままです。`item.copy` と `item.canStack` を使うと元のハンドルを保持できます。

## 遅延させた歓迎メッセージが届かないのはなぜですか？

元のプレイヤーを `ev.player.keep()` で保持すると、SDK は書き戻しに別のハンドルを使います。保持したハンドルは使用後に `deinit()` で解放してください。他のハンドルは Pumpkin に戻ります。後からメッセージを送る場合は、プレイヤーが退出している可能性があるので UUID で検索し直してください。

```zig
fn joined(_: pumpkin.Server, ev: *pumpkin.EventData(.player_join)) void {
    _ = pumpkin.tasks.after(.seconds(2), greet, ev.player.getId());
}

fn greet(server: pumpkin.Server, id: pumpkin.uuid.Uuid) void {
    const player = server.getPlayerByUuid(id) orelse return;
    player.sendSystemMessage(pumpkin.msg.plain("Welcome!"), false);
}
```

後で使う文字列は自分で確保したメモリにコピーします。`.blocking = false` では変更が破棄されます。チャットのキャンセルはブロッキングハンドラー内で決定し、時間のかかる処理は[非同期タスク](./async)に移します。報酬を渡す前に権限と残高を再確認してください。

### 次のティックまで待てる処理は？

参加時に `/gamemode` の権限があるかをプレイヤーに知らせます。UUID をタスクに渡し、そこで権限を問い合わせます。すでにログアウトしている可能性があるので、返信前にもう一度プレイヤーを検索します。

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

参加時に `scheduleCheck(ev.player)` を呼びます。権限の有無を変えて試し、次は応答前にログアウトしてください。最後の検索は `null` を返します。今のイベントを止めるにはブロッキングハンドラー内で `player.hasPermission` を呼びます。

`error.Consumed` が出たら同じ操作を `tasks.then` と `wait()` の両方で使っていないか確認してください。コピーも結果を共有します。`http.getAsync` には `http.outbound` が必要で、タスクに登録した時点でリクエストが始まります。[非同期呼び出し](./async)も参照してください。

## ビルドできてもサーバーが読み込まない場合

Java と Bedrock のパケット型を見直し、コマンドを動的に変更したら `ctx.reloadCommandsForEveryone()` を呼びます。[GameTest](./gametest) の登録結果を確認してください。移行時はファイル名、キー、保存形式を維持します。

動作中のコンポーネント、設定、`plugins/data/<plugin-name>/` をバックアップし、プラグイン名を変えずにサーバーのコピーでテストしてください。

```bash
zig build
wasm-tools validate zig-out/my-zig-plugin.wasm
wasm-tools component wit zig-out/my-zig-plugin.wasm
```

`pumpkin:plugin/event@0.2.0` や `wasi:cli/environment@0.3.0` がインポートされているか確認します。旧版が残っていたら依存関係と `plugins/` にコピーしたファイルを確認してください。テストサーバーを再起動し、権限とイベントの変更を確認して、遅延応答の前に退出してみます。再起動後もデータが残っていることを確かめてください。切り戻す場合はサーバー、プラグイン、データを一緒に復元します。
