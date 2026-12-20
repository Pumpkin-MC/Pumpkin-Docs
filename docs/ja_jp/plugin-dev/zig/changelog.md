# 変更履歴

Zig バインディングとヘルパーの変更を、`pumpkin-api-zig` のバージョンごとにまとめています。これらのバージョンは Pumpkin サーバーのリリースとは別です。リリースが示すプラグイン API のリビジョンは、引き続きサーバーと一致している必要があります。

## 0.3.0

`pumpkin:plugin@0.2.0` 向けにビルドされた Zig SDK リビジョンと、WASI Preview 3 対応のサーバーを使ってください。Zig パッケージの旧タグ `v0.2.0` は API v0.1 を対象にしています。ビルドを確認する方法は[移行ガイド](./migration)で説明しています。

WIT [`6b55751`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/commit/6b557513c0804135620e49335b9a092f40a90c58) · Zig 0.17.1 · WASI 0.3.0

- [イベントタグとブロードキャストを移行](./migration)し、Preview 3 向けに再ビルドします。
- [独立した呼び出しを開始](./async)するか、予約したタスク内で `tasks.then` を使って制御を譲ります。
- [サイズ上限付きの非同期ファイル](./files#async-files)と[ホストが管理する HTTP GET](./networking)を使います。
- 対象サーバーでの [GameTest コールバックの対応](./gametest)を確認します。

## 0.2.1

WIT [`182c4c8`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/commit/182c4c80546d3d4e342100a2f4bd10d2ea37aa95) · `pumpkin:plugin@0.1.0`

## 0.2.0

WIT: [pumpkin-plugin-wit@79cc4f0](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/commit/79cc4f05a7f47e5672169d3bef593855267ec5e2)。

### 新しいヘルパーと例

- [チャットプロンプト](./prompts): 質問をし、数値の回答を解析し、検証をやり直し、クリック可能または入力式の選択肢を提示します。セッションはキャンセル、置き換え、タイムアウト、カスタムテキストとマッチング、取得フィルター、設定可能な選択肢コマンドをサポートします。
- [メニュー](./menus): チェストのように動作する `free` スロットを指定し、既存の `stacks` を配置し、`on_close` 中も含めて `menu.items` で中身を読み取ります。
- [金庫](./menus#a-vault-with-pages): ページ選択、使用スロットの表示、`/vault <page>`、1 から 45 ページで設定可能な容量を備えた個人用ストレージです。容量を減らしても、中身がある上位のページは引き続きアクセスできます。
- メニューの例に `/trash` が追加され、回復の例では送信者を対象とする `/heal` だけの入力を受け付けるようになりました。

### ヘルパーの制御を強化

- [コマンド](./commands): `cmd.bad_argument` で型付き引数のエラーを置き換え、`cmd.failWith` でスタイル付きの失敗を返し、`register_permission` で権限の自動登録をスキップできます。
- [アイテム](./items): デフォルトの斜体を設定し、修飾子 ID を選び、明示的なデータ名前空間を読み書きし、`item.room` でインベントリの空き容量を確認できます。取引に使う前に、記載されているオフハンドの制限を確認してください。
- [設定](./files): ファイル名とは独立に TOML または JSON を選び、ファイルの作成や不足している設定の書き込みを制御し、不明なキーの警告を抑制し、ファイル読み取りの上限を設けられます。TOML ライターは配列内の構造体とタプルをサポートします。
- [プレイヤーデータ](./player-data): JSON のレイアウト、TOML、カスタムコーデックを選び、キーの検証、アイドル時の追い出し、読み取りサイズの上限を設定できます。形式の変更にともなう既存ファイルの移行は行われません。
- [ネットワーク](./networking): 発信用と受け付けた接続用の TCP 受信バッファーを設定し、`http.ca_file` で HTTPS の証明書バンドルを選べます。`/nettest` にカスタムバッファーと長すぎる行のテストが追加されました。

### 修正

- TOML のシリアライズが、配列内の構造体やタプルで失敗しなくなりました。
- 実行時に生成される色ボタンが、名前用の独立した記憶領域を保持するようになりました。

## 0.1.1

WIT: [pumpkin-plugin-wit@75f96e9](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/commit/75f96e9475c44295f346e87531e7508f40057622)。

プラグインが 3 つ以上のイベントを宣言したときに、コンパイル時の分岐クォータの失敗が起きる問題を修正しました。[0.1.0 と 0.1.1 を比較](https://github.com/Pumpkin-MC/pumpkin-api-zig/compare/v0.1.0...v0.1.1)。

## 0.1.0

WIT: [pumpkin-plugin-wit@75f96e9](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/commit/75f96e9475c44295f346e87531e7508f40057622)。

Zig 0.16.0 向けの初回リリースで、プラグインを WebAssembly コンポーネントとしてビルドします:

- 生成されたプラグイン API と `wasi:sockets` バインディング、canonical ABI ランタイム、コールバックリソース管理。
- プラグインビルド、追加の Zig インポート、WASI 互換の C 依存関係のための `addPlugin` と `target`。
- イベント登録、宣言型のコマンドツリー、スタイル付きテキストのヘルパー。
- ロックされたインベントリメニューと、スタックの作成、編集、付与、取得のためのアイテムヘルパー。
- データをコピーしキャンセルを追跡する、遅延タスクと繰り返しタスク。
- TOML と JSON の設定、プレイヤーごとのファイルストア、HTTP/HTTPS と TCP/UDP のネットワーク。
- サンプルプラグイン、サーバー側のネットワーク確認用 `/nettest`、自動ビルドとリリースのワークフロー。

成果物とプラグイン API のリビジョンについては、[0.1.0](https://github.com/Pumpkin-MC/pumpkin-api-zig/releases/tag/v0.1.0)、[0.1.1](https://github.com/Pumpkin-MC/pumpkin-api-zig/releases/tag/v0.1.1)、[0.2.0](https://github.com/Pumpkin-MC/pumpkin-api-zig/releases/tag/v0.2.0) のリリースを参照してください。
