# コマンドのアーキテクチャとディスパッチャー

Pumpkin は、専用の `pumpkin-command` クレートを通じて、**Brigadier** コマンドツリー仕様の高性能な純 Rust 実装を備えています。コマンドの解析、要件の解決、型安全な引数のデシリアライズ、実行の分岐、**Minecraft: Java Edition** と **Minecraft: Bedrock Edition** の両エディション向けのクライアントツリー同期を統合的に扱います。

### コマンド処理パイプライン

Pumpkin で実行されるすべてのコマンドは、次の個別の段階を通過します:

1. **入力の正規化**: 先頭の単一スラッシュを取り除きつつ、プラグインの複数スラッシュの慣習（`//set` など）を保持します。
2. **利用可否のチェック**: サーバー設定で無効化されたコマンドを、標準的な `unknown command` 構文エラーで拒否します。
3. **権限の評価**: 要件（`PermissionLvl` またはカスタムレジストリノード）を実行する送信者に対して検証します。
4. **トークン化と解析**: `StringReader` が `Tree<S>` を再帰的にたどり、リテラルキーワードの一致と型付き引数パラメータの解析を行います。
5. **コンテキストのディスパッチ**: マッチした `CommandExecutor` コールバックを、型付きの `CommandContext<S>` とともに呼び出します。
6. **フィードバックと結果の消費**: クロスプラットフォームの翻訳コンポーネントを整形し、観測者に通知し、終了コードを呼び出し元に書き戻します。

---

## `pumpkin-command` クレート

Pumpkin は、コマンドの解析とツリー表現をメインのサーバーランタイムから切り離し、モジュール式の `pumpkin-command` クレート（`crates/pumpkin-command`）にまとめています。

`pumpkin-command` の主なコンポーネントは次のとおりです:
- **`Tree<S>`**: 接続されたコマンドノード（`AttachedNode`）の、連続したベクターベースのストレージ。
- **`CommandDispatcher<S>`**: 中央のレジストリおよびディスパッチエンジン。生のコマンド文字列を処理し、`StringReader` でトークンを解析し、コマンドツリーをたどり、対象のコールバックを実行します。
- **`ArgumentBuilder`**: Mojang の Brigadier ライブラリを模した流暢なビルダー API（`command`、`literal`、`argument`）。
- **`CommandSource`**: 現在の位置、回転、ディメンション、エンティティ、フィードバック出力ストリームを表す汎用的な実行状態。

---

## コマンドノードの階層

Pumpkin のコマンドはノードの有向グラフとしてモデル化されます。メモリアロケーションを最適化し、構築中の循環参照の問題を避けるため、システムはノードを **デタッチ** 状態と **アタッチ** 状態に分けています:

### 1. デタッチされたノード (`DetachedNode`)
登録前に流暢なビルダー（`CommandArgumentBuilder`、`LiteralArgumentBuilder`、`RequiredArgumentBuilder`）を使って構築されます:
- **`CommandDetachedNode`**: 識別子と説明を持つルートのコマンドエントリポイントを表します。
- **`LiteralDetachedNode`**: サブコマンド分岐のリテラルキーワードを表します（例: `/gamemode creative` の `set`）。
- **`ArgumentDetachedNode`**: `ArgumentType` によって解析される型付きパラメータを表します（例: 座標、エンティティセレクター、整数範囲）。

### 2. アタッチされたノード (`AttachedNode`)
`CommandDispatcher` に登録されると、デタッチされたツリーはインデックス付きの `Tree<S>` 構造に平坦化されます:
```rust
pub enum AttachedNode<S: CommandSource = DummySource> {
    Root(RootAttachedNode<S>),
    Literal(LiteralAttachedNode<S>),
    Argument(ArgumentAttachedNode<S>),
    Command(CommandAttachedNode<S>),
}
```
各アタッチされたノードは次を持ちます:
- **`NodeId`**: 連続したノードアリーナへのゼロコストの型付きインデックス（`NonZero<usize>`）。
- **`children`**: リテラルと子引数のための高速ルックアップマップ（`FxHashMap<String, NodeId>`）。
- **`requirements`**: 送信者がノードを閲覧または実行する権限を持つかを判定する述語。
- **`command`**: このノードで解析が終了したときに呼び出される任意の `CommandExecutor` コールバック。
- **`redirect`**: 別のサブツリーへ戻る、またはリダイレクトする任意の `Redirection` ポインタ（`/execute` で多用されます）。

---

## ディスパッチと実行のパイプライン

コマンドがサーバーに到着すると、`CommandDispatcher::handle_command` がいくつかの段階を通じて処理します:

```rust
pub fn handle_command<'a>(&'a self, source: &S, mut input: &'a str) {
    // 1. Strip single leading slash (preserving double-slash commands like //set)
    if let Some(sliced) = input.strip_prefix('/') {
        let first_token = input.split_whitespace().next().unwrap_or("");
        let sliced_token = sliced.split_whitespace().next().unwrap_or("");
        if !self.has_command(first_token)
            && (self.has_command(sliced_token) || !first_token.starts_with("//"))
        {
            input = sliced;
        }
    }

    // 2. Check disabled commands from configuration
    if self.is_disabled(Self::command_name(input)) {
        let reader = StringReader::new(input);
        Self::send_error_to_source(source, DISPATCHER_UNKNOWN_COMMAND.create(&reader), input);
        return;
    }

    // 3. Parse and execute
    let output = self.execute_input(input, source);
    if let Err(error) = output {
        Self::send_error_to_source(source, error, input);
    }
}
```

### 構文エラーのフォーマット
解析が無効な構文、予期しないトークン、範囲外の引数に遭遇すると、Pumpkin は `CommandSyntaxError` を構築します。コンテキストが利用可能な場合、ディスパッチャーはパーサーが失敗した正確な位置を強調する視覚的なポインタを整形します:

```
Unknown or incomplete command, see below for error
/gamemode creatve<--[HERE]
```

Java Edition クライアントでは、このエラーテキストに `ClickEvent::SuggestCommand` が付与され、プレイヤーがチャット内のエラーをクリックして失敗したコマンドを入力欄にコピーし、素早く編集できます。

---

## デュアルエディションのネットワーク同期

Java Edition 用にのみコマンドグラフをシリアライズするバニラサーバーとは異なり、Pumpkin は登録されたコマンドツリーを Java と Bedrock の両クライアント向けに動的に同期します:

### 1. Java Edition: `CCommands` パケット
プレイヤーが参加するとき、または権限レベルが更新されるとき（`/op` や `/deop` など）、Pumpkin は `CCommands` パケット（`pumpkin_protocol::java::client::play::CCommands`）を構築して送信します:
- `AttachedNode` を `ProtoNode` エントリのフラットな配列に変換します。
- 無効化されたコマンドと、`requirements.evaluate(source)` が `false` を返すノードを除外します。
- 引数パーサー（`brigadier:string`、`brigadier:integer`、`minecraft:entity` など）とクライアント側のサジェスション識別子をシリアライズします。

### 2. Bedrock Edition: `CAvailableCommands` パケット
Bedrock Edition は Brigadier の再帰的なグラフではなく、オーバーロードと列挙の形式を使用します。`client_suggestions.rs` で、Pumpkin は `AttachedNode` ツリーをたどって次を合成します:
- **`CommandData`**: ルートコマンド名、説明、権限フラグ、エイリアス。
- **`OverloadData`**: 実行可能なエンドポイントに至る引数チェーンの平坦化された組み合わせ。
- **`ParamData`**: Bedrock のパラメータ型、ビットフラグ（`ARG_FLAG_VALID`、`ARG_FLAG_ENUM`）、動的に収集された列挙値テーブル。

---

## 共通の実行対象

Pumpkin のコマンドは、さまざまな送信者をまたいで実行できます:

| 送信者 | ソース表現 | 出力先 | デフォルトの権限 |
| :--- | :--- | :--- | :--- |
| **プレイヤー** | `CommandSender::Player(Arc<Player>)` | クライアントのシステムチャットパケット | 権限レベル／権限ファイルから読み込み |
| **サーバーコンソール** | `CommandSender::Console` | 標準出力（`tracing::info!`） | レベル 4（管理者による完全バイパス） |
| **コマンドブロック** | `CommandSender::CommandBlock(Arc<CommandBlockEntity>, Arc<World>)` | NBT の `LastOutput` フィールド | レベル 2 |
| **データパック関数** | 呼び出し元から継承された `CommandSender` | 継承 | 継承 |
| **WASM プラグイン** | WIT の `execute_command` ホスト呼び出しを通じて呼び出し | `ResultDeferrer` 経由で捕捉 | 設定可能 |

---

## コマンドの設定と無効化

Pumpkin では、サーバー管理者が `config/commands.toml`（`CommandsConfig`）を通じて個々のコマンドを無効化できます。コマンドが無効化されると:
1. Java クライアント向けの `CCommands` パケットから除外されます。
2. Bedrock クライアント向けの `CAvailableCommands` パケットから除外されます。
3. タブ補完でそのコマンドが完全に無視されます。
4. コマンドを呼び出そうとすると `DISPATCHER_UNKNOWN_COMMAND` が返されます。
