# ファイルと設定

Zig プラグインは `wasm32-wasi` 向けにビルドされるので、標準の `std.Io` ファイル関数を利用できます。ただしプラグインはサンドボックス内で動作します。プラグインはメタデータで要求したものへのアクセスだけを得られ、サーバー管理者はそのアクセスを取り上げることもできます。

## アクセスを要求する

プラグインが必要とする権限は `metadata.permissions` に書きます:

```zig
pub const metadata: pumpkin.Metadata = .{
    .name = "my-zig-plugin",
    .version = "0.1.0",
    .permissions = &.{ "fs.read.data", "fs.write.data" },
};
```

| 権限 | 付与される内容 |
| --- | --- |
| `fs.read.data` | プラグインのデータフォルダー内のファイルの読み取り |
| `fs.write.data` | プラグインのデータフォルダー内のファイルの読み取りと書き込み |
| `sys.env` | サーバーの環境変数 |

[ネットワーク](./networking#permissions)には、ネットワークアクセス用の権限が一覧されています。

サーバーは権限を要求するプラグインを読み込むとき、コンソールで管理者に付与するか確認し、その回答を記憶します。これらの権限はプラグイン自体ができることを制御します。プレイヤーが[コマンド](./commands)を実行できるかを制御する権限ノードとは別物です。

## 設定ファイル

`pumpkin.config` はプラグインの設定を、そのデータフォルダー内のファイルに保持します。設定は構造体で、フィールドのデフォルト値がデフォルト設定になります:

<!-- #region example -->
```zig [src/main.zig]
const std = @import("std");
const pumpkin = @import("pumpkin");
const cmd = pumpkin.cmd;
const msg = pumpkin.msg;

pub const std_options: std.Options = .{ .logFn = pumpkin.logFn };

const Config = struct {
    message: []const u8 = "Welcome to the server!",
    color: msg.Color = .gold,
    title: struct {
        enabled: bool = true,
        text: []const u8 = "Welcome",
        stay: i32 = 60,
    } = .{},
};

const MyPlugin = struct {
    pub const metadata: pumpkin.Metadata = .{
        .name = "my-zig-plugin",
        .version = "0.1.0",
        .permissions = &.{ "fs.read.data", "fs.write.data" },
    };

    pub const events = .{
        .player_join = onJoin,
    };

    pub const commands: []const cmd.Spec = &.{.{
        .names = &.{"welcome"},
        .permission = "my-zig-plugin:command.welcome",
        .default = .{ .op = .two },
        .then = &.{.literal("reload", .{ .run = reload })},
    }};

    var config: pumpkin.config.File(Config) = .{
        .path = "config.toml",
        .add_missing = false,
    };

    pub fn onLoad(_: pumpkin.Context) !void {
        try config.load();
    }

    fn onJoin(_: pumpkin.Server, ev: *pumpkin.EventData(.player_join)) void {
        const c = config.value;
        ev.player.sendSystemMessage(msg.fmt(c.color, "{s}", .{c.message}), false);
        if (c.title.enabled) {
            ev.player.sendTitleAnimation(10, c.title.stay, 20);
            ev.player.showTitle(msg.plain(c.title.text));
        }
    }

    fn reload(_: cmd.Sender, _: pumpkin.Server, _: cmd.Args) cmd.Result {
        config.load() catch return cmd.fail("the config has an error, see the server log");
        return cmd.ok(1);
    }
};

comptime {
    pumpkin.register(MyPlugin);
}
```
<!-- #endregion example -->

プラグインが最初に読み込まれるとき、`load` はデフォルト値で `plugins/data/my-zig-plugin/config.toml` を書き出します:

```toml
message = "Welcome to the server!"
color = "gold"

[title]
enabled = true
text = "Welcome"
stay = 60
```

`[title]` の下の `stay = 60` を `stay = 20` に変更してみてください。`/welcome reload` を実行して再参加します。タイトルは 20 TPS で 1 秒間表示され、これにフェードが加わります。次に `stay = "20"` を試してください。引用符によって数値が文字列になります。再読み込みは型エラーを報告し、以前の設定が有効なまま残ります。続ける前に引用符を外してください。

その後、`load` はファイルを `config.value` に読み込みます。TOML ライターはネストした構造体にテーブルを、列挙型に名前を、`message` のようなテキストに文字列を使います。数値のリストは配列になります。上の `/welcome reload` は、再起動なしでファイルへの変更を適用します。

この例では `.add_missing = false` を設定しています。初回起動ではやはりファイルが作成されます。その後、欠けている設定はメモリ上でデフォルト値になります。これにより、欠けているデフォルト値の書き込みに失敗すると `config.value` 内の文字列が無効になることがある SDK v0.3.0 の再読み込みの問題を回避しています。

ファイルと構造体が一致しないとどうなるでしょうか。

- デフォルトの `add_missing = true` では、ファイルに欠けている設定はデフォルト値になり、`load` がそれらをファイルに追加します。これにより、プラグインの新しいバージョンで追加された設定が既存の設定ファイルに届きます。オプションフィールドは追加せずに省略できます。
- 構造体に存在しない設定はログで報告されます。それらは、保存または欠けている設定の書き直しが型付き設定のシリアライズを行って不明なフィールドを省略するまで、ファイルに残ります。
- 構文エラーは位置とともにログに記録され、型の誤った設定は変換エラーとして記録されます。どちらもエラーを返し、以前の `config.value` を保持します。

`config.save()` は `config.value` をファイルに書き戻し、`config.deinit()` は読み込んだ値を解放します。`format` を明示的に設定しない限り、`.json` 拡張子は JSON を選び、それ以外のファイル名は TOML を選びます。

プレイヤーが参加するたびに `config.value.message` を読み込んでください。再読み込みは保存済みのスライスを無効にすることがあります。プレイヤーの最終ログインなど変化する値は、[プレイヤーデータ](./player-data)に保持してください。

## ファイルの動作を選ぶ

`File(T)` は設定の読み込みの各部分にデフォルト値を持ちます:

| フィールド | 動作 |
| --- | --- |
| `format` | `.toml` または `.json`。`null` はファイル名から選びます。 |
| `create` | `false` は、ファイルが存在しないときに作成せず `error.FileNotFound` を返します。 |
| `add_missing` | `false` は、欠けている設定にデフォルト値を使い、ファイルには書き込みません。 |
| `report_unknown` | `false` は、構造体に存在しない設定に関する警告を抑止します。 |
| `max_size` | 受け付ける最大のファイルサイズ。デフォルトは 16 MiB です。 |

たとえば `.{ .path = "settings", .format = .toml, .create = false, .add_missing = false }` は、既存の TOML ファイルを作成せず、デフォルト値も追加せずに読み込みます。`save()` は明示的に呼び出せば現在の値を書き込みます。

`pumpkin.config.toml` は他のファイル向けに TOML パーサーとライターを公開します。`parse(allocator, text, diagnostics)` は `std.json.Value` ツリーを返し、`stringify(allocator, value)` は値を TOML に変換します。`Diagnostics` は解析エラーの行、列、メッセージを報告します。

## その他のファイル

いずれかの `fs` 権限があれば、プラグインはデータフォルダーをカレントディレクトリとして認識するので、その中のファイルは `std.Io.Dir.cwd()` で開けます。ファイル関数には `pumpkin.io()` が返す `std.Io` も必要です:

```zig
const io = pumpkin.io();
const dir = std.Io.Dir.cwd();

try dir.writeFile(io, .{ .sub_path = "notes.txt", .data = "hello" });
const notes = try dir.readFileAlloc(io, "notes.txt", pumpkin.abi.heap, .limited(64 * 1024));
defer pumpkin.abi.heap.free(notes);
std.log.info("Read {d} bytes", .{notes.len});
```

`defer` はこのスコープが終わるときに `notes` を解放します。コールバック中だけ必要な読み取りでは `pumpkin.abi.arena()` を渡し、`free` を省略します。バイト列を後まで保持する場合はヒープを使い、クリーンアップを所有する側のコードに移してください。[ハンドルとメモリ](./memory)を参照してください。

`examples/config.zig` は設定のメッセージとタイトルでプレイヤーに挨拶し、`/welcome reload` で設定を再読み込みします。

## 配列を使った設定

TOML ライターは配列内の構造体とタプルをサポートします。設定は JSON に切り替えずに、名前付きの目的地の一覧を保持できます:

```zig
const Config = struct {
    destinations: []const struct { name: []const u8, x: i32, z: i32 } = &.{
        .{ .name = "spawn", .x = 0, .z = 0 },
        .{ .name = "market", .x = 100, .z = -20 },
    },
};
```

ライターは各目的地を TOML のインラインテーブルとしてシリアライズします。`load()` は最小ページ数や許可される座標範囲のようなアプリケーションのルールを検証しません。`config.value` を読んだ後に確認してください。[金庫の例](./menus#a-vault-with-pages)が容量について行っているのと同じです。

## 非同期ファイル {#async-files}

Pumpkin に処理を譲れる上限付きの読み取りや書き込みには `pumpkin.files` を使ってください。これらの関数はプラグインのデータディレクトリ内で動作します。この例には `fs.write.data` と `fs.read.data` の両方が必要です。`save` は `_ = pumpkin.tasks.after(.fromTicks(1), save, {});` で予約します。

```zig
fn save(_: pumpkin.Server) void {
    pumpkin.tasks.then(pumpkin.files.writeAsync("status.txt", "ready"), saved, {});
}

fn saved(result: pumpkin.files.Error!void, _: void) void {
    result catch |err| {
        std.log.err("Write failed with {t}", .{err});
        return;
    };
    pumpkin.tasks.then(pumpkin.files.readAsync("status.txt", 1024), loaded, {});
}

fn loaded(result: pumpkin.files.Error![]const u8, _: void) void {
    const bytes = result catch |err| {
        std.log.err("Read failed with {t}", .{err});
        return;
    };
    std.log.info("Read {d} bytes", .{bytes.len});
}
```

`writeAsync` は接続時に入力をコピーし、対象を作成するか切り詰めます。読み取りは書き込みが成功してから開始してください。無効な UTF-8 パスは `error.InvalidPath` を返します。上限を超えるファイルは `error.TooLarge` を返します。バイト列は[タスクのアリーナ](./async)に保持されます。標準のファイル I/O では、パスでファイルサイズを確認する前にライターをフラッシュするか閉じてください。
