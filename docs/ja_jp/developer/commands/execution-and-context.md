# 実行とコンテキスト

Pumpkin では、コマンドの実行はコマンドの **物理的な起点** とその **実行時コンテキスト** を分離しています。この設計により、複雑なコマンドルーティング、ディメンションの移動、条件付き実行、およびバニラ準拠の `/execute` チェーンが可能になります。

---

## `CommandSender` と `CommandSource`

`CommandSender` と `CommandSource` の違いを理解することは、Pumpkin でコマンドを開発するための基礎です:

| 属性 | `CommandSender` | `CommandSource` |
| :--- | :--- | :--- |
| **概念** | 物理的な起点とネットワークの宛先 | 可変の実行時実行環境 |
| **可変性** | コマンド実行を通じて不変 | `/execute` の分岐ごとにクローン・変更される |
| **主なフィールド** | 端末ソケット、接続ハンドル | ワールド、位置座標、回転、エンティティ、サイレントフラグ |
| **生成** | ネットワーク接続時または端末入力時にインスタンス化 | `sender.into_source(&server)` で構築 |

### 1. `CommandSender`（物理的な呼び出し元）
コマンドを開始し、その出力を受け取るエンティティまたはソケットを表します:

```rust
pub enum CommandSender {
    Console,
    Player(Arc<Player>),
    CommandBlock(Arc<CommandBlockEntity>, Arc<World>),
    Dummy,
}
```

- **出力先**: `send_message` で整形されたメッセージがどこへルーティングされるか（標準出力、プレイヤーパケット、ブロックエンティティの NBT など）を決定します。
- **固定の権限**: 固定された基本権限を保持します（例: コンソールはレベル 4 のバイパス、コマンドブロックはレベル 2）。

### 2. `CommandSource`（実行環境）
コマンド評価中の可変の実行時状態を表します:

```rust
pub struct CommandSource {
    pub output: CommandSender,
    pub world: Option<Arc<World>>,
    pub entity: Option<Arc<dyn EntityBase>>,
    pub position: Vector3<f64>,
    pub rotation: Vector2<f32>,
    pub name: String,
    pub display_name: TextComponent,
    pub server: Option<Arc<Server>>,
    pub silent: bool,
    pub command_result_taker: ResultValueTaker,
    pub entity_anchor: EntityAnchor,
}
```

送信者は `sender.into_source(&server)` を介して `CommandSource` に変換されます。

---

## `/execute` コマンドとコンテキストのリダイレクト

`/execute` コマンドは、下流のコマンドに制御を渡す前に `CommandSource` のプロパティを操作します。

### 分岐修飾子
- **`as <targets>`**: 位置や回転を変更せずに、`context.source.entity` を対象のエンティティに変更します。
- **`at <targets>`**: `context.source.world`、`position`、`rotation` を対象のエンティティに一致するように更新します。
- **`positioned <pos>`**: `context.source.position` を新しい座標に変更します。
- **`in <dimension>`**: `context.source.world` を指定したディメンション（オーバーワールド、ネザー、ジ・エンド）に変更します。
- **`anchored (feet|eyes)`**: 視線や向きの判定のための座標オフセットを調整します。

### コンテキストのフォークとチェーン
`/execute` が複数のターゲットに一致する場合（例: `/execute as @e run ...`）、`pumpkin-command` は **フォーク** を行います:
1. ディスパッチャーは一致したターゲットごとに実行コンテキストを 1 回フォークします。
2. 子コマンドは、クローンされた `CommandSource` ごとに独立して実行されます。
3. 累積の成功カウントは、すべての実行にわたって集計されます。

---

## 結果値と成功回数

バニラのコマンドは、整数の終了コードと戻り値を通じて結果を返します。

### 戻り値のコールバック
エグゼキューターは `CommandExecutorResult`（`Result<i32, CommandSyntaxError>`）を返します。返される整数は次を意味します:
- **0**: 失敗、または影響を受けたエンティティが 0。
- **> 0**: 影響を受けたエンティティ、変更されたブロック、またはクリアされたアイテムの数。

コマンドブロックの場合、この値はブロックエンティティの `SuccessCount` に永続化されます:

```rust
pub fn set_success_count(&self, count: u32) {
    if let Self::CommandBlock(c, _) = self {
        c.success_count.store(count, Ordering::SeqCst);
    }
}
```

### `/execute store`
`/execute store (result|success) ...` とチェーンすると、Pumpkin は `ReturnValueCallback` を介して戻り値をインターセプトし、スコアボード、ボスバー、またはエンティティの NBT タグに書き込みます。

---

## フィードバックとゲームルールの統合

コマンド送信者への出力の送信は、サーバー設定とワールドのゲームルールによって制御されます:

```rust
context.source.send_feedback(
    TextComponent::text("Command executed successfully!"),
    true, // Broadcast to server operators
);
```

### 出力ルールのマトリクス

| 条件 | フィードバックの挙動 |
| :--- | :--- |
| `silent == true` | 出力が完全に抑制されます。 |
| `send_command_feedback == false` | プレイヤーの送信者は成功フィードバックを受け取りません（エラーは引き続き表示されます）。 |
| `command_block_output == false` | コマンドブロックの実行出力が、オンラインのオペレーターにブロードキャストされません。 |
| `broadcast_console_to_ops == true` | サーバーコンソールのコマンドが、オンラインの OP レベル 2 以上のすべてのプレイヤーにフィードバックのコピーを送信します。 |
