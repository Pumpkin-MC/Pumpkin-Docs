# アイテムのアーキテクチャとデータコンポーネント

アイテムは、プレイヤーのインベントリ、ホットバー、防具スロット、ワールドのコンテナに保持される可搬なゲームオブジェクトを表します。Pumpkin では、アイテム処理は 2 つの主要サブシステムに分かれています:

1. **静的データレイヤー ([`pumpkin-data`](https://github.com/Pumpkin-MC/Pumpkin/tree/master/crates/pumpkin-data))**: アイテム ID、最大スタックサイズ、最大耐久値、ツールのティア特性、食料の栄養値、データコンポーネントを含む、[`pumpkin-codegen`](/developer/codegen) によって生成されるコンパイル時メタデータ。
2. **動的挙動レイヤー ([`pumpkin::item`](https://github.com/Pumpkin-MC/Pumpkin/tree/master/crates/pumpkin/src/item))**: インタラクティブな右クリックアクション、発射物の射出、摂取時間、弓のチャージ、ブロックとのインタラクションなど、`ItemBehaviour` トレイトを介して処理される挙動。

---

## 静的アイテムとアクション可能なアイテム

| アイテムの種類 | 説明 | 例 | 実行時挙動構造体は必要か？ |
| :--- | :--- | :--- | :--- |
| **パッシブアイテム** | アクティブな右クリック効果を持たないアイテム | `diamond`, `stick`, `iron_ingot`, `feather` | いいえ — スタック、移動、クラフト、ドロップは `pumpkin-inventory` が自動的に処理します。 |
| **標準ブロックアイテム** | 設置可能なブロックに直接対応するアイテム | `stone`, `oak_planks`, `glass` | いいえ — 設置ロジックは対象ブロックのデータを照会します。 |
| **発射物と投擲可能アイテム** | 投げると物理エンティティとしてスポーンするアイテム | `snowball`, `egg`, `ender_pearl`, `splash_potion` | はい — `ItemBehaviour::normal_use` を実装します。 |
| **チャージ／使用時間付きアイテム** | 使用時間やチャージアニメーションを持つアイテム | `bow`, `crossbow`, `spyglass`, `trident` | はい — `get_use_duration`、`on_use_tick`、`on_stopped_using` を実装します。 |
| **ブロックと相互作用するツール** | ワールド内の既存ブロックを変更するアイテム | `hoe`（耕作）、`axe`（樹皮剥ぎ）、`shovel`（土の道作り） | はい — `ItemBehaviour::use_on_block` を実装します。 |

---

## `ItemStack` 構造体

`ItemStack` はインベントリコンテナ内のアイテムのインスタンスを表します。次のものをカプセル化します:

- **`item`**: 静的な [`Item`](https://github.com/Pumpkin-MC/Pumpkin/blob/master/crates/pumpkin-data/src/item.rs) 定義への参照。
- **`item_count`**: 現在のスタック数（$1 \le \text{count} \le \text{max\_stack\_size}$）。
- **データコンポーネント**: アイテムスタックに付与される動的プロパティ（カスタム名、説明文、ダメージ値、エンチャント、ポーション効果）。

```rust
use pumpkin_data::item::Item;
use pumpkin_data::item_stack::ItemStack;

// Create a new item stack
let mut stack = ItemStack::new(1, Item::DIAMOND_SWORD);

// Safely decrement stack count, respecting creative mode
stack.decrement_unless_creative(player.gamemode.load(), 1);
```

---

## データコンポーネントシステム

現代の Minecraft はアイテムのプロパティをモジュール式の **データコンポーネント** で表現します:

| コンポーネント | 役割 | 説明 |
| :--- | :--- | :--- |
| `FoodImpl` | 栄養と飽和度 | 回復する満腹度と飽和度の比率を制御します。 |
| `ConsumableImpl` | 摂取のメカニクス | 摂取時間、サウンド効果、アニメーションの種類を制御します。 |
| `Damageable` | 耐久値 | 現在のダメージポイントを追跡し、最大耐久値に達すると破壊されます。 |
| `UseCooldown` | クールダウングループ | 指定したゲームティック数の間、アイテムの再利用を防ぎます。 |
| `Enchantments` | エンチャントのレベル | 付与されたエンチャントとレベルのキー・バリューマッピング。 |

---

## アイテムレジストリとディスパッチアーキテクチャ

アイテムのインタラクションは [`crates/pumpkin/src/item/registry.rs`](https://github.com/Pumpkin-MC/Pumpkin/blob/master/crates/pumpkin/src/item/registry.rs) の `ItemRegistry` が管理します:

1. **登録**: サーバー起動時に、すべての `ItemBehaviour` の実装が対象の数値アイテム ID とともに登録されます。
2. **インタラクションのルーティング**: クライアントが使用パケット（`CUseItem`、`CUseItemOn`）を送信すると、Pumpkin はクールダウンを評価し、登録された `ItemBehaviour` へ実行をルーティングします。
3. **クールダウンシステム**: プレイヤーはクールダウングループの文字列をキーとするアクティブなクールダウンを追跡します。アイテムがクールダウン中の場合、挙動を呼び出す前にインタラクションがキャンセルされます。

---

## 次のステップ

新しいアイテムのインタラクティブなメカニクスを実装するには、実践ガイドに進んでください:

- **[アイテムの追加](/developer/items/adding-items)**: `ItemMetadata`、`ItemBehaviour` の実装、クールダウンの管理、アイテムの登録についてのステップバイステップの手順。
