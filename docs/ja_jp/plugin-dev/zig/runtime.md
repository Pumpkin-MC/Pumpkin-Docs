<script setup>
import ZigRuntime from '../../../.vitepress/components/ZigRuntime.vue'
</script>

# プラグインの実行の仕組み

## Pumpkin は Preview 3 を使うのに、なぜ Preview 1 アダプターが必要なのか？ {#adapter}

スポーン地点をファイルから読む Zig コードがあるとします。Zig 0.17.1 で `wasm32-wasi` 向けにビルドすると、標準ライブラリは `wasi_snapshot_preview1` の `fd_read` を要求することがあります。Pumpkin は API v0.2 のプラグインに WASI Preview 3 経由でファイル操作を提供します。ターゲットを選ぶだけではこのインポートを解決できません。

既存のコードを使い続け、`.wasm` ファイル一つで配布できるように、アダプターをプラグインに組み込みました。ビルド時に `addPlugin` が [zig-wasi-p3](https://github.com/MegalithOfficial/zig-wasi-p3) を使って Preview 1 のインポートを小さな WAT モジュールに接続します。その先の Zig コードがファイル記述子に対応する P3 リソースを探し、ストリームから読み取ります。

<ZigRuntime diagram="build" standard="Zig 標準ライブラリ" direct="非同期の読み込み" />

`fd_read` は引き続き読み込みの完了を待ちます。その間に Pumpkin が別のイベントを処理できるようにするには、予約したタスク内で [`pumpkin.files.readAsync`](./files) を `tasks.then` に渡します。この経路は P3 ストリームを直接使います。`player.hasPermission` のようなゲームの操作は Pumpkin 独自の WIT インターフェースを使うので、アダプターを通りません。

### サーバーから見えるインターフェースは？

```sh
wasm-tools component wit zig-out/my-zig-plugin.wasm
```

サーバーにコピーしたファイルで確認してください。使った機能に応じて `pumpkin:plugin/…@0.2.0` や `wasi:…@0.3.0` が表示されます。内部モジュールに `wasi_snapshot_preview1` が残るのは正常です。コンポーネントとして読めない場合は `zig-out/` にある `addPlugin` の出力を確認してください。

## コールバックはいつ動くか {#task}

サーバーには何種類のエンチャントがあるでしょうか。プラグインのロードから1ティック後、Pumpkin は予約された `inspect` を呼びます。この関数はエンチャント ID の一覧を要求し、`tasks.then` で `report` を登録します。`report` は Minecraft のバージョンと ID の数をログに出力します。両方の関数を[サンプル](./async)で確認できます。

<ZigRuntime diagram="task" />

`inspect` が戻ったときに一覧が届いていれば、同じティック内で `report` を実行できます。まだなら SDK は `WAIT` と監視対象のハンドル集合を返します。一覧が届くと Pumpkin は再び SDK を呼びます。SDK はタスクの一時メモリを復元し、ID と保存しておいたバージョン文字列を `report` に渡します。`inspect` のローカル変数はもう使えません。

## `.blocking` {#events}

プレイヤーがダイヤモンド鉱石を採掘しています。[`.block_break` ハンドラー](./events)で `ev.cancelled = true` にすると鉱石が残ります。`ev.should_drop = false` にするとブロックは壊れますがアイテムは落ちません。通常はハンドラーが戻ると SDK が変更の有無にかかわらず全フィールドを書き戻します。`.blocking = false` ではこの処理を省きます。次のティックには `ev` は無効で、破壊を止めるには遅すぎます。

## `onUnload` {#unload}

宣言したコマンドとイベントは `onLoad` の前に登録されます。終了時はまず `onUnload` が実行され、その後 SDK が HTTP とネットワークのリソースを解放し、保存を試み、タスクをキャンセルします。次のティックに予約した保存は実行されない場合があります。[`save(key)`](./player-data) のエラーをその場で確認してください。

実装を追う場合は以下を参照してください。

[`addPlugin`](https://github.com/Pumpkin-MC/pumpkin-api-zig/blob/v0.3.0/build.zig) · [`register`](https://github.com/Pumpkin-MC/pumpkin-api-zig/blob/v0.3.0/src/pumpkin.zig) · [`tasks.zig`](https://github.com/Pumpkin-MC/pumpkin-api-zig/blob/v0.3.0/src/api/tasks.zig) · [`preview1.zig`](https://github.com/MegalithOfficial/zig-wasi-p3/blob/d58e98a14e5da1e9797aed5690735281335b8aaf/src/runtime/preview1.zig)
