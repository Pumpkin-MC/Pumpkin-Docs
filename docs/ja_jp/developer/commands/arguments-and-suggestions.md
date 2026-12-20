# 引数の型とサジェスション

Pumpkin は `pumpkin-command` とメインの `pumpkin` サーバークレートを通じて、型安全なコマンド引数の包括的なスイートを提供します。引数は生のトークンストリームを構造化された Rust 型にデシリアライズし、範囲を検証し、クライアントにタブ補完の候補を提供します。

---

## 標準の引数型

引数パーサーは [`ArgumentType<S>`](https://github.com/Pumpkin-MC/Pumpkin/blob/master/crates/pumpkin-command/src/argument_types/argument_type.rs) トレイトを実装します。コマンドビルダーで利用できる組み込み型は次のとおりです:

### 1. プリミティブとスカラー型

| 引数の型 | インポートパス | デシリアライズ後の型 | 説明 |
| :--- | :--- | :--- | :--- |
| **`IntegerArgumentType`** | `...::core::integer` | `i32` | オプションの `[min, max]` 範囲を持つ標準的な 32 ビット整数。 |
| **`FloatArgumentType`** | `...::core::float` | `f32` | 範囲を持つ 32 ビット浮動小数点数。 |
| **`DoubleArgumentType`** | `...::core::double` | `f64` | 範囲を持つ 64 ビット浮動小数点数。 |
| **`LongArgumentType`** | `...::core::long` | `i64` | 範囲を持つ 64 ビット整数。 |
| **`BoolArgumentType`** | `...::core::bool` | `bool` | 真偽値（`true` または `false`）。 |
| **`StringArgumentType`** | `...::core::string` | `String` | 引用ルールに基づく文字列トークン。 |

#### 文字列引数の挙動
- **`StringArgumentType::Word`**: 空白を含まない単一の単語を解析します。
- **`StringArgumentType::Quotable`**: 単一の単語、または引用符で囲まれたフレーズ（`"hello world"`）を解析します。
- **`StringArgumentType::Greedy`**: 入力ストリームの残りの文字をすべて消費します（`/say` や `/me` のようなチャット／ブロードキャストコマンドに最適）。

---

## 座標引数型

Minecraft の座標は、絶対位置、相対オフセット（`~`）、ローカルのキャレット方向（`^`）をサポートします:

```rust
use crate::command::argument_builder::argument;
use crate::command::argument_types::coordinates::block_pos::BlockPosArgumentType;
use crate::command::argument_types::coordinates::vec3::Vec3ArgumentType;

// Block position (integer BlockPos)
argument("pos", BlockPosArgumentType)

// Precise entity coordinates (f64 Vector3)
argument("location", Vec3ArgumentType)
```

### 解析された座標の取得
エグゼキューター内では、座標引数は [`CommandSource`](https://github.com/Pumpkin-MC/Pumpkin/blob/master/crates/pumpkin/src/command/context/command_source.rs) 内の送信者の現在位置と向きに対して相対オフセットを解決します:

```rust
// Extracts centered f64 coordinates (handling ~ and ^ relative to sender)
let pos: Vector3<f64> = Vec3ArgumentType::get_coordinates(context, "location")?;

// Extracts integer block position
let block_pos: BlockPos = BlockPosArgumentType::get_block_pos(context, "pos")?;
```

---

## エンティティセレクター (`EntityArgumentType`)

エンティティセレクターを使うと、プレイヤーやコマンドブロックはプレイヤー名、UUID、またはバニラのターゲットセレクター（`@p`、`@r`、`@a`、`@e`、`@s`）を使ってエンティティを対象にできます。

Pumpkin では、エンティティセレクターは [`EntityArgumentType`](https://github.com/Pumpkin-MC/Pumpkin/blob/master/crates/pumpkin/src/command/argument_types/entity.rs) を通じてアクセスします:

```rust
pub enum EntityArgumentType {
    /// Matches exactly one player
    Player,
    /// Matches zero or more players
    Players,
    /// Matches exactly one entity
    Entity,
    /// Matches zero or more entities
    Entities,
}
```

### エグゼキューターでの解決

```rust
// 1. Target single player
let player: Arc<Player> = EntityArgumentType::get_player(context, "target")?;

// 2. Target multiple players
let players: Vec<Arc<Player>> = EntityArgumentType::get_players(context, "targets")?;

// 3. Target single living entity or mob
let entity: Arc<dyn EntityBase> = EntityArgumentType::get_entity(context, "target")?;

// 4. Target multiple entities
let entities: Vec<Arc<dyn EntityBase>> = EntityArgumentType::get_entities(context, "targets")?;
```

### サポートされるセレクター構文
Pumpkin のエンティティセレクターパーサー（`crates/pumpkin/src/command/argument_types/entity_selector/`）は次を解析・検証します:
- `@p`: 実行座標に最も近いプレイヤー。
- `@r`: ランダムなプレイヤー。
- `@a`: オンラインのすべてのプレイヤー。
- `@e`: 読み込まれたワールドチャンク内のすべてのエンティティ。
- `@s`: 実行しているエンティティ（`context.source.entity`）。
- **角括弧内の引数**: `@e[type=zombie,distance=..10,limit=5,sort=nearest]` のようなフィルタークエリ。

---

## レジストリとゲームメカニクスの型

Pumpkin は Minecraft のデータ型向けに特化した引数パーサーを提供します:

- **`GameModeArgumentType`**: `survival`、`creative`、`adventure`、`spectator`、または数値 ID の `0`〜`3` を解決します。
- **`BlockArgumentType`**: ブロック識別子とブロック状態を解析します（例: `minecraft:chest[facing=north]`）。
- **`ItemArgumentType`**: アイテム識別子とオプションのデータコンポーネントを解析します（例: `minecraft:diamond_sword`）。
- **`NbtArgumentType`**: SNBT（Stringified NBT）タグを Pumpkin の NBT 表現に解析します。
- **`TimeArgumentType`**: 接尾辞付きの時間指定を解析します（例: `10s`、`20t`、`1d`）。

---

## サジェスションプロバイダーとタブ補完

引数は [`SuggestionProvider`](https://github.com/Pumpkin-MC/Pumpkin/blob/master/crates/pumpkin-command/src/suggestion/mod.rs) トレイトを使って、接続中のプレイヤーに動的なタブ補完の候補を提供できます:

```rust
use crate::command::context::command_context::CommandContext;
use crate::command::suggestion::provider::SuggestionProvider;
use pumpkin_command::suggestion::suggestions::{Suggestions, SuggestionsBuilder};

struct CustomSuggestionProvider;

impl SuggestionProvider for CustomSuggestionProvider {
    fn suggest(
        &self,
        context: &CommandContext,
        mut builder: SuggestionsBuilder,
    ) -> Suggestions {
        // Retrieve already typed token prefix
        let remaining = builder.remaining();

        let candidates = ["alpha", "bravo", "charlie"];
        for candidate in candidates {
            if candidate.starts_with(remaining) {
                builder.suggest(candidate);
            }
        }

        builder.build()
    }
}
```

### 引数にサジェスションを関連付ける
`RequiredArgumentBuilder` の `.suggests(...)` メソッドを使用します:

```rust
argument("code", StringArgumentType::Word)
    .suggests(CustomSuggestionProvider)
    .executes(MyExecutor)
```

### クライアントの補完プロトコル
- **Java Edition**: プレイヤーが `Tab` を押すと、クライアントは `ServerboundCommandSuggestion` パケットを送信します。Pumpkin は `CommandDispatcher` 内でカーソル位置を照合し、対象ノードの `SuggestionProvider` を実行して、補完範囲とツールチップを含む `ClientboundCommandSuggestions` で応答します。
- **Bedrock Edition**: リテラルと列挙の候補オプションは、`CAvailableCommands` パケット内で動的な列挙値テーブルとしてあらかじめシリアライズされます。
