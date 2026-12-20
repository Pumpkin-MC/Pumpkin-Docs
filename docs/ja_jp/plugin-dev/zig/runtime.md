<script setup>
import ZigRuntime from '../../../.vitepress/components/ZigRuntime.vue'
</script>

# プラグインの実行の仕組み

## Pumpkin は Preview 3 を使うのに、なぜ Preview 1 アダプターが必要なのでしょうか？ {#adapter}

スポーン地点の一覧をファイルから読み取る Zig コードがすでにあるとします。Zig 0.17.1 で `wasm32-wasi` 向けにコンパイルすると、標準ライブラリが `wasi_snapshot_preview1` の `fd_read` を要求することがあります。Pumpkin は v0.2 プラグインに WASI Preview 3 経由でファイルアクセスを提供します。ターゲットを変えるだけでは、このインポートは未解決のままです。

そのコードを残し、`.wasm` ファイル 1 つで配布できるよう、アダプターをプラグインの中に置きました。ビルド時に `addPlugin` が [zig-wasi-p3](https://github.com/MegalithOfficial/zig-wasi-p3) を使って Preview 1 のインポートを小さな WAT モジュールに接続します。その Zig 実装は、記述子に対応する P3 ファイルリソースを探し、そのストリームから読み取ります。サーバーは P3 ファイルシステムインターフェースを提供するだけで済みます。

<ZigRuntime diagram="build" standard="Zig 標準ライブラリ" direct="非同期ファイルの読み取り" />

アダプターは呼び出しを同期のままにします。`fd_read` は読み取りが終わるまで待ちます。ファイルの読み込み中に Pumpkin へほかのイベントを処理させたい場合は、予約したタスク内で [`pumpkin.files.readAsync` リクエスト](./files)を `tasks.then` で開始してください。この経路は P3 ストリームを直接使います。`player.hasPermission` のようなゲームの呼び出しは Pumpkin 独自の WIT インターフェースを使い、Preview 1 アダプターを通りません。

### サーバーからは何が見えますか？

```sh
wasm-tools component wit zig-out/my-zig-plugin.wasm
```

実際に配置するファイルに対して実行してください。`pumpkin:plugin/…@0.2.0` と `wasi:…@0.3.0` を探してください。正確なインポートは使用するコードによって異なります。コアモジュール内に `wasi_snapshot_preview1` が見えるのは正常です。コマンドがコンポーネントを読めない場合は、`addPlugin` の出力をコピーしたか確認してください。`zig build-exe` だけではパッケージ化が行われません。

## コールバックはいつ実行されますか？ {#task}

このサーバーにはエンチャントがいくつあるでしょうか。プラグインの読み込みから 1 ティック後、Pumpkin は `inspect` という予約された関数を実行します。この関数はエンチャント ID の一覧を要求し、`tasks.then` で `report` を登録します。2 番目の関数は Minecraft のバージョンと ID の数を出力します。どちらの名前も[サンプルコード](./async)から来ています。

<ZigRuntime diagram="task" />

`inspect` が戻ったときに一覧が準備できていれば、SDK は同じティック内で `report` を実行できます。そうでなければ `WAIT` を返し、監視するハンドルを Pumpkin に伝えます。一覧が届くと、Pumpkin は SDK を呼び出し戻します。SDK はタスクの一時メモリを復元し、ID と保存されたバージョン文字列を `report` に渡します。`inspect` のスタック上のローカル変数はすでに存在しません。

## `.blocking` {#events}

次に、プレイヤーがダイヤモンド鉱石を掘っている状況を考えます。[`.block_break` ハンドラー](./events)で `ev.cancelled = true` を設定するとブロックがその場に残り、`ev.should_drop = false` を設定するとアイテムを落とさずに破壊されます。デフォルトでは、SDK はハンドラーが戻ったときに、何も変わっていなくてもレコード全体を書き戻します。`.blocking = false` の場合はこの手順をスキップします。次のティックのタスクでは破壊を止めるには遅すぎ、`ev` ポインターもすでに無効になっています。

## `onUnload` {#unload}

宣言したコマンドとイベントは `onLoad` の前に登録されます。シャットダウン時には、まず `onUnload` が実行されます。その後 SDK が HTTP をクリーンアップし、ネットワークリソースを閉じ、ストアをフラッシュし、ヘルパータスクをキャンセルします。`onUnload` 内で予約した遅延保存は、実行されないことがあります。書き込みの失敗を報告する必要がある場合は、その場で [`save(key)`](./player-data) を呼び出し、そのエラーを処理してください。

SDK 内の呼び出しを追うには、ここから始めてください。

[`addPlugin`](https://github.com/Pumpkin-MC/pumpkin-api-zig/blob/v0.3.0/build.zig) · [`register`](https://github.com/Pumpkin-MC/pumpkin-api-zig/blob/v0.3.0/src/pumpkin.zig) · [`tasks.zig`](https://github.com/Pumpkin-MC/pumpkin-api-zig/blob/v0.3.0/src/api/tasks.zig) · [`preview1.zig`](https://github.com/MegalithOfficial/zig-wasi-p3/blob/d58e98a14e5da1e9797aed5690735281335b8aaf/src/runtime/preview1.zig)
