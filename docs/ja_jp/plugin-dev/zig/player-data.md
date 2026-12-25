# プレイヤーデータ

`pumpkin.store` は、コイン、ホーム、統計など、プラグインがプレイヤーごとに持つデータを保持します。ワールドやスポーン地点など、名前を持つものなら何にでも使えます。各エントリはプラグインのデータフォルダー内のファイルで、デフォルトでは JSON なので、`fs.read.data` と `fs.write.data` 権限が必要です。

## ストア

データはすべてのフィールドにデフォルト値がある構造体です:

<!-- #region example -->
```zig [src/main.zig]
const std = @import("std");
const pumpkin = @import("pumpkin");
const msg = pumpkin.msg;

const Profile = struct {
    visits: u32 = 0,
    coins: u64 = 0,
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

    var profiles: pumpkin.store.Store(Profile) = .{ .dir = "players" };

    fn onJoin(_: pumpkin.Server, ev: *pumpkin.EventData(.player_join)) void {
        const profile = profiles.player(ev.player) catch return;
        profile.visits += 1;
        ev.player.sendSystemMessage(msg.fmt(.gold, "Welcome! This is visit number {d}.", .{profile.visits}), false);
    }
};

comptime {
    pumpkin.register(MyPlugin);
}
```
<!-- #endregion example -->

`profiles.player(player)` はプレイヤーのエントリへのポインターを返します。他の構造体と同じように変更してください。通常の自動保存に保存呼び出しは不要です。ストアは保存チェック時に変更された内容を検出します。呼び出し元がディスク書き込みの失敗を確認する必要がある場合は、明示的に保存してください。

各プレイヤーは UUID にちなんだ名前のファイルを得ます。ここでは `plugins/data/my-zig-plugin/players/<uuid>.json` です:

```json
{
  "visits": 3,
  "coins": 0
}
```

## エントリの保持方法

- エントリは初めて使われたときにファイルから読み込まれます。ファイルのないプレイヤーはデフォルト値で始まり、何かが変更されるまでファイルは書き込まれません。
- 変更されたエントリは毎分とプラグインのアンロード時に書き込まれます。`autosave` が間隔を設定します。たとえば `.{ .dir = "players", .autosave = .seconds(30) }` です。
- `idle` は追い出しまでの未使用の自動保存チェック回数を制御します。デフォルトの `1` では、最初の未使用チェックがエントリを idle にし、次のチェックが保存後にそれを破棄できます。`get` または `player` の各呼び出しがそのカウンターをリセットします。`null` はプラグインのアンロードまでエントリを保持します。追い出されたエントリを参照すると、ファイルが再び読み込まれます。
- 保存は一時ファイルに書き込み、その後で古いファイルに名前を変更するので、部分的に書かれた置き換えを避けられます。サーバーが予期せず停止すると、メモリ内の未保存の変更は失われることがあります。
- ファイルにないフィールドはデフォルト値になるので、新しいフィールドを後から構造体に追加できます。構造体にもう存在しないフィールドは、次にエントリが書き込まれるときに破棄されます。

## エラー

`player` と `get` は、ファイルが使えないときにエントリの代わりにエラーを返します。`error.InvalidData` は、ファイルが選択されたコーデックで構造体にデコードできないことを意味します。たとえば手で誤って編集した後などです。エラーはファイルのパスとともにログに記録され、ファイルはデフォルト値にリセットされずにそのまま残るので、ファイルを直せばデータが戻ります。`error.ReadFailed` は通常、`fs` 権限の欠落を意味します。

## ファイル形式と制限

ストアの `codec` がファイル拡張子と、エントリの書き込み・読み込み方法を決めます。`pumpkin.store.json(Profile, .indent_2)` がデフォルトです。`.indent_4` や `.minified` など他の JSON レイアウトは、空白だけが異なる同じ形式を使います。`pumpkin.store.toml(Profile)` はエントリを `.toml` ファイルに保存します。

```zig
var profiles: pumpkin.store.Store(Profile) = .{
    .dir = "players",
    .codec = pumpkin.store.toml(Profile),
    .idle = 3,
    .max_size = 4 * 1024 * 1024,
};
```

`max_size` は変更しない限り、各ファイルの読み込みを 16 MiB に制限します。カスタムの `store.Codec(Profile)` は `extension`、`encode` 関数、`decode` 関数を提供します。デコーダーは、エントリと同じだけ生存する渡されたアロケーターで文字列とスライスを確保する必要があります。コーデックを変更しても、既存のファイルは移行されません。

## 文字列とリスト

エントリに保存される文字列やスライスは、エントリと同じだけ生存する必要があります。`allocator` はちょうどその生存期間のメモリを返します:

```zig
const Home = struct { name: []const u8, x: f64, y: f64, z: f64 };
const Profile = struct { homes: []const Home = &.{} };

fn addHome(player: pumpkin.Player, name: []const u8) !void {
    const profile = try profiles.player(player);
    const memory = profiles.allocator(profile);
    const x, const y, const z = player.getPosition();
    const home: Home = .{ .name = try memory.dupe(u8, name), .x = x, .y = y, .z = z };
    profile.homes = try std.mem.concat(memory, Home, &.{ profile.homes, &.{home} });
}
```

そのメモリはエントリが破棄されると解放されます。エントリはコールバックの間に破棄されることがあるので、ポインターを保持せず、毎回のコールバックで参照し直してください。

## その他のキー

`profiles.get(key)` は `overworld` など任意のキーのエントリを返します。キーは英字、数字、`-`、`_`、`.` を含められますが、空にしたり `.` で始めたりできません。これによりストアのフォルダー内に保たれます。`player(p)` はプレイヤーの UUID での `get` です。デフォルトのチェックは `store.isValidKey` としても公開されています。異なるキーを受け付けるには `valid_key` を置き換えます。カスタムチェックは、結果のパスをストアのフォルダー内に保つ必要があります。

`exists(key)` はキーにエントリがあるかを教え、`save(key)` はすぐに書き込み、`flush()` は変更されたすべてのエントリを書き込み、`remove(key)` はエントリとそのファイルを削除します。

オフラインのプレイヤーのエントリは UUID で読めます。ただしサーバーはオンラインのプレイヤーを名前でしか見つけないので、オフラインのプレイヤーを名前で引くプラグインは、自分で名前と UUID の一覧を保持する必要があります。

`examples/store.zig` は参加回数を数え、プレイヤーが `/sethome` で設定し `/home` でテレポートして戻るホームを保持します。

**ファイルがないのに `exists(key)` が真になるのはなぜ？** 新しいキーで `get` を呼び、フィールドを変更せずに `save` を試してください。デフォルト値がキャッシュされ、そのエンコード済みハッシュがすでに基準になっています。保存は同一のバイト列をスキップします。フィールドを変更してもう一度保存すると、ファイルが作成されます。初回訪問を見分ける必要がある場合は、`get` の前に確認し、ファイルアクセスエラーも考慮してください。

## 明示的な保存とキャッシュされたファイル

```zig
fn saveProfile(player: pumpkin.Player) !void {
    const key = pumpkin.uuid.toString(player.getId());
    try profiles.save(key);
}
```

`save(key)` は書き込み失敗を呼び出し元に報告し、このストアにすでに読み込まれているエントリだけを書き込みます。`flush()` と自動保存は、失敗を返さずにログに記録します。失敗したエントリは、別の保存試行のためにダーティーのまま残ります。成功した保存は、プレイヤーのインベントリや別のストアとのトランザクションではありません。

エントリがキャッシュされている間、ディスク上のファイルを変更しても更新されません。ライブのストアファイルを編集する前にプラグインを停止してください。そうしないと次の保存で変更を上書きすることがあります。JSON から TOML に切り替えると読み込むファイルが変わります。古いデータは移行されません。

[金庫の例](./menus#a-vault-with-pages)は、移動の前と閉じるときに現在のメニューをストアデータにスナップショットします。その変更されたデータがディスクに届く時期は、通常の自動保存が引き続き制御します。

## API アップグレード中のデータ

自動保存を有効にする前に、ストアをバックアップし、既知のプレイヤーをコピーでテストしてください。プラグイン名、キー、ディレクトリ、コーデックを安定させてください。ホスト API を変更しても、保存済みのファイルは変換されません。

[タスクの継続](./async)の間は、キーまたは UUID を運んでください。結果を適用する前にエントリを再度取得してください。別のコールバックが古いエントリを変更したり追い出したりしている可能性があります。ストアが管理しているファイルを `pumpkin.files.writeAsync` で同時に書き込むのは避けてください。
