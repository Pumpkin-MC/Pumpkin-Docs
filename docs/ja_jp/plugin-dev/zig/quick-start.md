# クイックスタート

このプラグインは、読み込まれたときにコンソールへ 1 行出力し、プレイヤーが参加するたびにもう 1 行出力します。[`pumpkin-api-zig`](https://github.com/Pumpkin-MC/pumpkin-api-zig) でビルドし、1 つの `.wasm` ファイルをサーバーの `plugins` フォルダーにコピーして使います。

すでにプラグインがある場合は、依存関係を変更する前に[移行ガイド](./migration)を参照してください。Zig パッケージの旧タグ `v0.2.0` は今も API v0.1 を対象にしています。

## 前提条件

[Zig](https://ziglang.org/download/) 0.17.1 と [`wasm-tools`](https://github.com/bytecodealliance/wasm-tools) が `PATH` に必要です。`pumpkin:plugin@0.2.0` と WASI Preview 3 に対応した Pumpkin サーバーを使用してください。

## プロジェクトのセットアップ

プラグイン用のディレクトリを作成します:

```bash
mkdir my-zig-plugin
cd my-zig-plugin
zig init
```

プラグイン API `pumpkin:plugin@0.2.0` には Zig SDK `v0.3.0` を使用します。SDK は [zig-wasi-p3](https://github.com/MegalithOfficial/zig-wasi-p3) を自動的に取得します。

```bash
zig fetch --save "git+https://github.com/Pumpkin-MC/pumpkin-api-zig#v0.3.0"
```

[リリース](https://github.com/Pumpkin-MC/pumpkin-api-zig/releases)に、公開されているすべてのバージョンの一覧があります。更新するには、新しいバージョンで同じコマンドを実行します。

生成された `build.zig` をこのビルドスクリプトに置き換えます。

```zig [build.zig]
const std = @import("std");
const pumpkin_api = @import("pumpkin_api_zig");

pub fn build(b: *std.Build) void {
    _ = pumpkin_api.addPlugin(b, b.dependency("pumpkin_api_zig", .{}), .{
        .name = "my-zig-plugin",
        .root_source_file = b.path("src/main.zig"),
    });
}
```

`addPlugin` は `src/main.zig` を `wasm32-wasi` 向けにコンパイルし、API を `pumpkin` モジュールとして利用できるようにし、結果をコンポーネントに変換します。

ローカル開発では、v0.3.0 SDK をプラグインの隣に置きます。生成されたマニフェストの `.dependencies` フィールドを置き換えます。プロジェクト名とフィンガープリントはそのままにしてください。

```zig [build.zig.zon]
.dependencies = .{
    .pumpkin_api_zig = .{ .path = "../pumpkin-api-zig" },
},
```

## プラグインの記述

`src/main.zig` の内容をこのプラグインに置き換えます。

```zig [src/main.zig]
const std = @import("std");
const pumpkin = @import("pumpkin");

pub const std_options: std.Options = .{ .logFn = pumpkin.logFn };

const MyPlugin = struct {
    pub const metadata: pumpkin.Metadata = .{
        .name = "my-zig-plugin",
        .version = "0.1.0",
        .authors = &.{"You"},
        .description = "An example plugin in Zig.",
    };

    pub const events = .{
        .player_join = onJoin,
    };

    pub fn onLoad(_: pumpkin.Context) !void {
        std.log.info("Hello from Zig!", .{});
    }

    fn onJoin(_: pumpkin.Server, ev: *pumpkin.EventData(.player_join)) void {
        std.log.info("{s} joined", .{ev.player.getName()});
    }
};

comptime {
    pumpkin.register(MyPlugin);
}
```

プラグインの構造体を `pumpkin.register` に渡すと、サーバーが呼び出すために必要なものがすべて生成されます。構造体の宣言がプラグインの内容を表します。必須なのは `metadata` だけで、サーバーが表示する名前、バージョン、作成者、説明を保持し、ほかのプラグインへの `dependencies` とプラグインが必要とする `permissions` も列挙できます。これらは[ファイルと設定](./files)で説明しています。`events` は待ち受けるイベントを列挙します。`onLoad` はプラグインのイベントとコマンドが登録された後に実行され、`onUnload` はアンロードされる前に実行されます。

`std_options.logFn` に `pumpkin.logFn` を設定すると、`std.log` の出力がサーバーコンソールに送られます。`std.log.scoped` を使う場合はスコープが先頭に付きます。

API が提供するものは、イベントの `player` も含めてコールバックが戻るまでしか有効ではありません。長く保持する方法は[ハンドルとメモリ](./memory)で説明します。

## ビルドと実行

```bash
zig build
wasm-tools validate zig-out/my-zig-plugin.wasm
cp zig-out/my-zig-plugin.wasm /path/to/pumpkin/plugins/
```

サーバーを起動または再起動すると、ログにプラグインのメッセージが表示されるはずです:

```text
[INFO] Hello from Zig!
```

> [!WARNING]
> 各リリースは、ビルド対象にしたプラグイン API のリビジョンを示しています。サーバーとプラグインには互換性のあるリビジョンが必要で、そうでなければサーバーは `Plugin was built against a different iteration of the API` というエラーでプラグインを拒否します。どちらかを更新する前に [WIT リビジョン](./changelog)を確認してください。

## 例

SDK のチェックアウトで `zig build` を実行すると、これらの例が `zig-out/` にビルドされます。例は依存関係と同じリビジョンのものを使ってください。

| 例 | 内容 |
| --- | --- |
| `examples/async.zig` | 独立した呼び出しと[タスクの継続](./async) |
| `examples/wasitest.zig` | WASI アダプターと非同期ファイルの検査 |
| `examples/realm/` | ショップ、支払い、永続化されるプレイヤーデータ |
| `examples/hello.zig` | イベント、コマンド、スタイル付きテキスト |
| `examples/heal.zig` | `cmd.typed` で読み取るコマンド引数 |
| `examples/menu.zig` | ボタンとフリースロットを備えたインベントリメニュー |
| `examples/prompt.zig` | チャットで答える質問とクリックする選択肢 |
| `examples/vault.zig` | ページ選択、使用量表示、容量を設定できる個人用ストレージ |
| `examples/items.zig` | アイテムの生成、編集、判別、付与と取得 |
| `examples/tasks.zig` | 値を運ぶ遅延タスクと繰り返しタスク |
| `examples/config.zig` | 再読み込みできる TOML 設定ファイル |
| `examples/store.zig` | プレイヤーごとに専用ファイルへ保存されるデータ |
| `examples/https.zig` | `pumpkin.http` を使った Web リクエスト |
| `examples/tcp-server.zig` | チャットを中継する TCP サーバー |
| `examples/udp.zig` | UDP データグラムの受信と応答 |
| `examples/dns.zig` | ホスト名からアドレスを引く |
| `examples/http.zig` | タイムアウト付きの TCP 接続でプレーンな HTTP リクエストを送信 |
| `examples/nettest.zig` | `/nettest` ですべてのネットワーク経路を実行し、それぞれを報告 |

[プラグインの実行の仕組み](./runtime)
