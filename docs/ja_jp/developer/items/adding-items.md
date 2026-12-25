# アイテム挙動の追加

このガイドでは、Pumpkin でアイテムにカスタムのインタラクティブなメカニクスを実装する方法を詳述します。

---

## アイテム挙動が必要になるのはいつか？

- **パッシブアイテム**（例: ダイヤモンド、金インゴット、棒）: カスタム Rust コードは **不要** です。スタックサイズ、ツールカテゴリ、クラフトレシピは `pumpkin-data` と `pumpkin-inventory` が自動的に処理します。
- **インタラクティブアイテム**（例: 雪玉、エンダーパール、クワ、弓、ポーション）: 右クリックイベント、クールダウン、アニメーション、エンティティのスポーンを処理するために `ItemBehaviour` の実装が必要です。

---

## ステップ 1: アイテム構造体とメタデータを定義する

`crates/pumpkin/src/item/items/<item_name>.rs`（例: `items/snowball.rs`）に新しいファイルを作成します:

```rust
use std::sync::Arc;
use pumpkin_data::entity::EntityType;
use pumpkin_data::item::Item;
use pumpkin_data::sound::{Sound, SoundCategory};
use crate::entity::Entity;
use crate::entity::player::Player;
use crate::entity::projectile::snowball::SnowballEntity;
use crate::item::{ItemBehaviour, ItemMetadata};

pub struct SnowBallItem;

// 1. Declare the associated numeric Item ID(s)
impl ItemMetadata for SnowBallItem {
    fn ids() -> Box<[u16]> {
        [Item::SNOWBALL.id].into()
    }
}

// 2. Implement the interaction behavior
impl ItemBehaviour for SnowBallItem {
    fn normal_use(&self, _item: &Item, player: &Player) {
        let position = player.position();
        let world = player.world();

        // Play throw sound effect
        world.play_sound(
            Sound::EntitySnowballThrow,
            SoundCategory::Neutral,
            &position,
        );

        // Construct and launch the projectile entity
        let entity = Entity::new(world.clone(), position, &EntityType::SNOWBALL);
        let snowball = SnowballEntity::new_shot(entity, player.get_entity());
        let (yaw, pitch) = player.rotation();
        snowball.thrown.set_velocity_from(pitch, yaw, 0.0, 1.5, 1.0);
        world.spawn_entity(Arc::new(snowball));

        // Safely decrement held item unless in Creative mode
        let mut held = player.inventory.held_item();
        held.decrement_unless_creative(player.gamemode.load(), 1);
        player.inventory.set_held_item(held);
    }
}
```

---

## ステップ 2: `ItemBehaviour` フックリファレンス

`ItemBehaviour` トレイトは、さまざまなインタラクションモデル向けの包括的なフックを提供します:

### 即時単回使用フック

| フック | シグネチャ | 説明 |
| :--- | :--- | :--- |
| `normal_use` | `(&self, item: &Item, player: &Player)` | 何もない空間に向かって右クリックしたときにトリガーされます。 |
| `normal_use_with_rotation` | `(&self, item: &Item, player: &Player, yaw: f32, pitch: f32)` | 精密なレイキャストと照準のために、クライアントから報告された視線角度を提供します。 |
| `use_on_block` | `(&self, item: &mut ItemStack, player: &Player, location: BlockPos, face: BlockDirection, cursor_pos: Vector3<f32>, block: &Block, server: &Server) -> BlockActionResult` | ブロックの面を右クリックしたときにトリガーされます（例: 斧で原木の樹皮を剥ぐ、クワで耕地を耕す）。 |
| `use_on_entity` | `(&self, item: &mut ItemStack, player: &Player, entity: Arc<dyn EntityBase>)` | 他の生物エンティティを右クリックしたときにトリガーされます（例: 羊の毛刈り、名札の使用）。 |

### チャージと時間経過のフック

| フック | シグネチャ | 説明 |
| :--- | :--- | :--- |
| `get_use_duration` | `(&self) -> i32` | アクションを完了するために必要なゲームティック数（例: 食料は `32` ティック、弓は `72000` ティック）。 |
| `on_use_tick` | `(&self, stack: &ItemStack, player: &Player, remaining_use_ticks: i32)` | 右クリックを押し続けている間、毎ティック実行されます。 |
| `on_stopped_using` | `(&self, stack: &ItemStack, player: &Player)` | プレイヤーが右クリックを離したときにトリガーされます（例: チャージした弓を放つ）。 |

---

## ステップ 3: 耐久値とクールダウン

### スタックを安全に減らす
サバイバルのプレイヤーはアイテムを消費し、クリエイティブのプレイヤーは保持するように、必ず `decrement_unless_creative` を使用してください:

```rust
item_stack.decrement_unless_creative(player.gamemode.load(), 1);
```

### クールダウンを適用する
アクションの連打を防ぐには（例: エンダーパール、コーラスフルーツ）:

```rust
// Start a 20-tick (1-second) cooldown on Ender Pearls
player.start_cooldown(Item::ENDER_PEARL.registry_key.to_string(), 20);
```

---

## ステップ 4: アイテムを登録する

1. `crates/pumpkin/src/item/items/mod.rs` でモジュールをエクスポートします:
   ```rust
   pub mod snowball;
   ```

2. `crates/pumpkin/src/item/registry.rs` で構造体を登録します:
   ```rust
   items.register(SnowBallItem);
   ```

サーバーの初期化時に、`items.register` は `ItemMetadata::ids()` で宣言された ID を挙動インスタンスにマッピングします。
