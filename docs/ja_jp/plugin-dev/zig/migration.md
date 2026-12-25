# プラグイン API v0.1 から v0.2 への移行

プラグインがコマンドを登録するだけなら、まず新しい SDK で再ビルドしてみてください。`player.hasPermission(...)` のような呼び出しは引き続き動作します。イベントを待ち受けている場合は、ソース内で [`_event` を検索](#event-names)してください。通常、ハンドラーごとに 2 か所を編集することになります。

すでにビルドが通っていますか？[後で使うために保存するハンドル](#saved-handles)を確認してください。その変更は、古いコードでもコンパイルが通ってしまうため見落としやすくなっています。

## どの v0.2 が必要ですか？

`pumpkin-api-zig` の手元のコピーで `src/bindings/plugin.wit` を開き、`package pumpkin:plugin@0.2.0;` を探してください。

プラグイン API `pumpkin:plugin@0.2.0` には Zig SDK `v0.3.0` を使用します。SDK は [zig-wasi-p3](https://github.com/MegalithOfficial/zig-wasi-p3) を自動的に取得します。

```bash
zig fetch --save "git+https://github.com/Pumpkin-MC/pumpkin-api-zig#v0.3.0"
```

古い **Zig パッケージタグ `v0.2.0` と `v0.2.1`** は v0.1 プラグイン API とともに提供されていました。以前のクイックスタートに従った際にいずれかのタグを固定していた場合は、`build.zig.zon` の依存関係を更新してください。プラグインの `metadata.version` はそのままにして構いません。

プラグインの隣にローカルチェックアウトを置く場合は、`.dependencies` の下の `pumpkin_api_zig` の項目を次の行に置き換えます。

```zig
.pumpkin_api_zig = .{ .path = "../pumpkin-api-zig" },
```

公開パッケージを使う場合は、[クイックスタート](./quick-start)に従い、サーバーが使う WIT リビジョンが記載されたリリースを選んでください。ここでの例は Zig 0.17.1、`wasm-tools`、[WIT `6b55751`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/commit/6b557513c0804135620e49335b9a092f40a90c58) を使います。

### ビルドスクリプトを変更する必要はありますか？

`pumpkin_api.addPlugin` を使っている場合はそのままにしてください。依存関係用の `pumpkin_api.target(b)` と、プラグイン内の `pumpkin.register` も引き続き使えます。

コンポーネントを自分でパッケージしている場合は、Preview 2 リアクターを追加する手順を削除してください。Zig のターゲットは引き続き `wasm32-wasi` です。SDK は現在、標準ライブラリの Preview 1 呼び出しを WASI Preview 3 に適合させます。サーバーが Preview 3 を提供している必要があります。

## イベント名から `_event` 接尾辞がなくなりました {#event-names}

登録とハンドラーのパラメーターを同時に変更してください。

```diff
-pub const events = .{ .player_join_event = joined };
+pub const events = .{ .player_join = joined };

-fn joined(_: pumpkin.Server, ev: *pumpkin.EventData(.player_join_event)) void {
+fn joined(_: pumpkin.Server, ev: *pumpkin.EventData(.player_join)) void {
     std.log.info("{s} joined", .{ev.player.getName()});
 }
```

同じ変更が `pumpkin.on(ctx, .player_join, joined, .{})` にも当てはまります。生成されたレコードを直接使っている場合も、その名前が変わっています。

| v0.1 | v0.2 |
| --- | --- |
| `.player_chat_event` | `.player_chat` |
| `.block_break_event` | `.block_break` |
| `pumpkin.event.PlayerJoinEventData` | `pumpkin.event.PlayerJoinEvent` |

ハンドラーでは `pumpkin.EventData(.player_join)` を優先してください。Zig がタグからレコードを推論します。以前に生のイベントユニオンで switch していた場合は、代わりにタグごとにハンドラーを登録してください。SDK はホストのイベントリソースから一致するペイロードを読み取ります。フィールドは `src/bindings/pumpkin/event.zig` で確認できます。

## どのコマンドイベントを使えばよいですか？

以前の `.player_command_send_event` ハンドラーで `ev.command` を確認したり `ev.cancelled` を設定したりしていた場合は、登録**と**パラメーターの両方を `.player_command_preprocess` に変更してください。単に `.player_command_send` に名前を変えると、別のイベントになります。

```diff
-pub const events = .{ .player_command_send_event = intercept };
+pub const events = .{ .player_command_preprocess = intercept };

-fn intercept(_: pumpkin.Server, ev: *pumpkin.EventData(.player_command_send_event)) void {
+fn intercept(_: pumpkin.Server, ev: *pumpkin.EventData(.player_command_preprocess)) void {
     if (std.mem.eql(u8, ev.command, "oldspawn")) ev.cancelled = true;
 }
```

テストサーバーで試してください。`/oldspawn` と入力し、続いて `/oldspawn home` と入力します。キャンセルされるのは、最初の完全一致したコマンドだけです。ハンドラーは、通常の先頭スラッシュを除いたコマンドを受け取ります。

候補を隠すには、代わりに `.player_command_send` を使ってください。その `ev.commands` にはクライアントに送られる名前が含まれています。名前を削除できますが、名前を追加しても効果はありません。プレイヤーは隠されたコマンドを入力することもできます。権限はコマンド自身で確認してください。

### Pumpkin は変更をいつ反映しますか？

デフォルトの `.blocking = true` では、SDK がレコードを読み取り、ハンドラーを呼び出し、ハンドラーが戻るとすぐに、変更していなくてもレコードを書き戻します。`.blocking = false` ではセッターをスキップします。ログ記録にはこちらを使ってください。後から実行されるタスクでコマンドをキャンセルすることはできません。

テストでイベントレコードを組み立てている場合は、`.block_break` に新しい `target_world` フィールドがあることを確認してください。`.player_interact` では `hand` を確認し、`clicked_face` は存在する場合にのみアンラップしてください。

## 検索しておきたい 3 つの呼び出し

**コマンド送信者**の権限チェックからサーバー引数を削除してください。プレイヤーの `player.hasPermission(node)` の呼び出しは変わりません。

```diff
-const allowed = sender.hasPermission(server, "minecraft:command.gamemode");
+const allowed = sender.hasPermission("minecraft:command.gamemode");
```

`transfer` はブール値を返すようになりました。true はサーバーがパケットをキューに入れたことを意味します。クライアントは宛先に到達する前に切断する可能性があります。リクエストの送信だけが目的なら、`_ =` で結果を明示的に破棄してください。

```diff
-player.transfer(host, port);
+const queued = player.transfer(host, port);
+if (!queued) std.log.warn("Transfer failed for {s}", .{player.getName()});
```

ワールドエイジを保存するときは符号付きのままにしてください。ファイル形式が `u64` を必要とする場合は、変換する前に負の値をどう扱うか決めてください。

```diff
-const ticks: u64 = world.getWorldAge();
+const ticks: i64 = world.getWorldAge();
```

## `Server.broadcast` は削除されました

単純なお知らせなら、1 行を変更します。

```diff
-server.broadcast("Restart in five minutes.");
+pumpkin.msg.broadcast(server, "Restart in five minutes.");
```

送信者付きのチャットには `server.broadcastMessage(message, sender)` を使ってください。この呼び出しは[両方のテキストコンポーネント](./text)の所有権を受け取ります。プラグインが TCP サーバーも実行している場合は、`net.Listener.broadcast` はそのままにしてください。接続中のクライアントに引き続き書き込みます。

## イベントからプレイヤーを保存する {#saved-handles}

参加から 2 秒後には、プレイヤーがすでにオフラインになっているかもしれません。ハンドルを保持していても、まだ接続しているかどうかはわかりません。

元の `ev.player` を `ev.player.keep()` で保持した場合、SDK はイベントを書き戻すために新しいハンドルを使います。保持したプレイヤーの使用が終わったら `deinit()` を呼び出してください。イベント内のほかのハンドルは引き続き Pumpkin に移譲されます。

タイマーには UUID を渡し、プレイヤーが必要になったときに検索します。

```zig
fn joined(_: pumpkin.Server, ev: *pumpkin.EventData(.player_join)) void {
    _ = pumpkin.tasks.after(.seconds(2), greet, ev.player.getId());
}

fn greet(server: pumpkin.Server, id: pumpkin.uuid.Uuid) void {
    const player = server.getPlayerByUuid(id) orelse return;
    player.sendSystemMessage(pumpkin.msg.plain("Welcome!"), false);
}
```

この 2 秒間に切断してみてください。`getPlayerByUuid` は `null` を返し、タスクは何もせずに終了します。チャットメッセージのテキストを保存する場合は、[バイト列もコピー](./memory)してください。スライスをコピーしても、そのポインターと長さがコピーされるだけです。

### タスクからイベントをキャンセルできますか？

できません。イベントをキャンセルするかどうかは、ブロッキングハンドラーが戻る前に決めてください。`.blocking = false` の場合、Pumpkin は変更をまったく無視します。モデレーション操作の記録など、後から行える処理にはタスクを使ってください。

### 次のティックまで待てる処理は何ですか？

参加したプレイヤーに `/gamemode` を使う権限があるかどうかを伝えます。UUID をタスクに渡し、そこで確認を開始します。返信を送る前に、切断していないか確認するためプレイヤーを再び検索します。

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

参加ハンドラーから `scheduleCheck(ev.player)` を呼び出します。権限がある場合とない場合で試し、次に返信前に切断してください。最後の検索で単に `null` が返るはずです。現在のイベントに影響する必要がある判断には、代わりにブロッキングハンドラー内で `player.hasPermission` を呼び出してください。

`error.Consumed` が表示された場合は、同じ処理を `tasks.then` と `wait()` の両方に渡していないか確認してください。コピーは結果を共有します。`http.getAsync` の呼び出しには `http.outbound` が必要で、タスクに接続したときに開始されます。[非同期呼び出し](./async)を参照してください。

## 非同期を使う必要はありますか？

いいえ。コマンドを実行できるか決めるために答えが必要なら、`player.hasPermission(node)` のままにしてください。2 つの確認が独立している場合は、[待つ前に両方を開始](./async)してください。後から届く返信が必要なら、`tasks.after` に UUID を渡し、タスク内で `tasks.then` を呼び出します。

Web リクエストをコマンドの外に移す場合は、もう 1 つ変更があります。`http.get` を予約しても、ブロッキング呼び出しを後ろに延ばすだけです。`http.getAsync` はタスクが制御を譲れるようにし、ホストの TLS 設定を使います。この経路には `http.outbound` を要求してください。[同期クライアント](./networking)は引き続きソケットと CA ファイルを使います。

## 確認しておくべきその他の変更

- **アイテム。** 手動のコンポーネントコピーを `item.copy(stack)` に置き換えてください。両方のスタックを再び使う場合は `item.canStack(a, b)` を使ってください。生の `a.isSimilar(b)` は `b` を消費します。
- **パケット。** switch を再生成された Java と Bedrock の型と突き合わせてください。`ctx.registerJavaVersions` は Java のバージョン値を受け取ります。`ctx.registerBedrockVersions` はプロトコル番号を受け取ります。
- **コマンド。** 実行時にコマンドツリーを変更する場合は、`ctx.reloadCommandsForEveryone()` を呼び出して、すでにオンラインのプレイヤー向けにも更新してください。
- **GameTest。** ビルダーを使う前に[登録結果](./gametest)を確認してください。インターフェースを公開していてもエラーを返すホストがあります。

## プラグインはビルドできるのに Pumpkin が読み込まない場合

コンポーネントをビルドしてインポートを確認します。プラグインのファイル名を使ってください。すでにサーバーにコピーしている場合は、`plugins/` 内のコピーに対して同じ 2 つの `wasm-tools` コマンドを実行してください。

```bash
zig build
wasm-tools validate zig-out/my-zig-plugin.wasm
wasm-tools component wit zig-out/my-zig-plugin.wasm
```

`pumpkin:plugin/event@0.2.0` や `wasi:cli/environment@0.3.0` のようなインポートを探してください。Pumpkin の `@0.1.0` が見つかった場合は、Zig が解決した依存関係と、サーバーに古いコピーが残っていないかを確認してください。バージョンは正しそうなのに Pumpkin が別の API イテレーションを報告する場合は、WIT リビジョンを比較してください。開発ビルドでは、パッケージバージョンを変えずにレコードが変わる場合があります。

動作中のインストールを置き換える前に、コンポーネント、設定、`plugins/data/<plugin-name>/` をバックアップしてください。テストサーバーで既存のプロファイルを使ってアップグレードを試してください。同じファイルが読まれたかどうか判断できるよう、プラグイン名と[ストア形式](./player-data)は変更しないでください。もう一度再起動し、新しいデータが残っていることを確認してください。ロールバックする場合は、対応するサーバー、プラグイン、データをまとめて戻してください。
