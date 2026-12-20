# ブロック挙動の追加

このガイドでは、Pumpkin でブロックにインタラクティブな挙動を実装する手順を説明します。

---

## 挙動が必要になるのはいつか？

- **非インタラクティブブロック**（例: 石、土、テラコッタ）: カスタム Rust コードは **不要** です。破壊速度、硬度、設置特性は `pumpkin-data` から自動的に導出されます。
- **インタラクティブまたは機能的なブロック**（例: ドア、チェスト、レバー、作物、キャンプファイヤー、TNT）: プレイヤーのクリック、レッドストーン信号、物理ステップ、タイマーティックに応答するために、`BlockBehaviour` トレイトの実装が必要です。

---

## ステップ 1: 挙動構造体を作成する

`crates/pumpkin/src/block/blocks/<category>/<block_name>.rs`（または `crates/pumpkin/src/block/blocks/` 直下）に新しいファイルを作成します。

`#[pumpkin_block(...)]` マクロを使用して、挙動構造体を 1 つ以上のバニラのブロック識別子に関連付けます:

```rust
use std::sync::Arc;
use pumpkin_data::Block;
use pumpkin_data::block_properties::{DoorLikeProperties, Facing};
use pumpkin_macros::pumpkin_block;
use pumpkin_util::math::position::BlockPos;
use crate::block::registry::BlockActionResult;
use crate::block::{
    BlockBehaviour, NormalUseArgs, OnNeighborUpdateArgs, PlacedArgs, UseWithItemArgs,
};
use crate::world::World;

/// Associates this behavior struct with one or multiple block IDs.
#[pumpkin_block([
    "minecraft:oak_door",
    "minecraft:iron_door",
    "minecraft:spruce_door",
    "minecraft:birch_door"
])]
pub struct DoorBlock;

impl BlockBehaviour for DoorBlock {
    fn normal_use(&self, args: NormalUseArgs<'_>) -> BlockActionResult {
        let state_id = args.world.get_block_state(args.location).await;

        // Iron doors require redstone power and cannot be opened manually by hand
        if args.block.id == pumpkin_data::Block::IRON_DOOR.id {
            return BlockActionResult::Pass;
        }

        // Toggle open state
        let is_open = DoorLikeProperties::open(state_id);
        let new_state = DoorLikeProperties::with_open(state_id, !is_open);
        args.world.set_block_state(args.location, new_state).await;

        BlockActionResult::Consume
    }

    fn on_neighbor_update(&self, args: OnNeighborUpdateArgs<'_>) {
        // Handle neighbor redstone signals or support block destruction
    }
}
```

---

## ステップ 2: `BlockBehaviour` フックリファレンス

`BlockBehaviour` トレイトは、バニラのメカニズムを模したライフサイクルフックを公開します:

### プレイヤーとアイテムのインタラクションフック

| フック | シグネチャ | 説明 |
| :--- | :--- | :--- |
| `normal_use` | `(&self, args: NormalUseArgs<'_>) -> BlockActionResult` | 空の手でブロックを右クリックしたときにトリガーされます。 |
| `use_with_item` | `(&self, args: UseWithItemArgs<'_>) -> BlockActionResult` | アイテムを持った状態でブロックを右クリックしたときにトリガーされます。 |
| `get_screen_handler_factory` | `(&self, args: GetScreenHandlerFactoryArgs<'_>) -> Option<Box<dyn ScreenHandlerFactory>>` | UI 画面（チェスト、作業台など）を開くインベントリコンテナファクトリを返します。 |

### ワールドのライフサイクルと物理フック

| フック | シグネチャ | 説明 |
| :--- | :--- | :--- |
| `placed` | `(&self, args: PlacedArgs<'_>)` | ブロックがワールドに設置された直後にトリガーされます。 |
| `broken` | `(&self, args: BrokenArgs<'_>)` | プレイヤーまたはゲームメカニクスによって破壊されたときにトリガーされます。 |
| `on_entity_collision` | `(&self, args: OnEntityCollisionArgs<'_>)` | エンティティがブロックの内部を歩いたり、上に乗ったり、中に落ちたりしたときにトリガーされます。 |
| `on_neighbor_update` | `(&self, args: OnNeighborUpdateArgs<'_>)` | 隣接するブロック状態が更新または破壊されたときにトリガーされます。 |
| `on_projectile_hit` | `(&self, args: OnProjectileHitArgs<'_>)` | 矢、雪玉、その他の発射物がブロックに当たったときにトリガーされます。 |

### レッドストーンと電力のフック

| フック | シグネチャ | 説明 |
| :--- | :--- | :--- |
| `emits_redstone_power` | `(&self, state_id: BlockStateId) -> bool` | ブロックが隣接ブロックにレッドストーン電力を放出するかどうかを宣言します。 |
| `get_weak_redstone_power` | `(&self, ...) -> u8` | 放出される弱い電力レベル（0〜15）を返します。 |
| `get_strong_redstone_power` | `(&self, ...) -> u8` | 放出される強い直接電力レベル（0〜15）を返します。 |

### 植物と骨粉のフック

| フック | シグネチャ | 説明 |
| :--- | :--- | :--- |
| `is_valid_bonemeal_target` | `(&self, args: BonemealArgs<'_>) -> bool` | 骨粉を適用できるか（作物が完全に成長していない場合など）を検査します。 |
| `is_bonemeal_success` | `(&self, args: BonemealArgs<'_>) -> bool` | 骨粉の成功に関するランダム判定を評価します。 |
| `perform_bonemeal` | `(&self, args: BonemealArgs<'_>)` | 成長段階を進めるか、隣接する植物をスポーンさせます。 |

---

## ステップ 3: ブロック状態を変更する

すべてのブロックプロパティは `pumpkin_data::block_properties` で型付きになっています:

```rust
use pumpkin_data::block_properties::{BedLikeProperties, Part};

// 1. Read typed properties from the numeric BlockStateId
let part = BedLikeProperties::part(state_id); // Part::Head or Part::Foot
let is_occupied = BedLikeProperties::occupied(state_id);

// 2. Generate a new BlockStateId with updated properties
let updated_state = BedLikeProperties::with_occupied(state_id, true);

// 3. Commit the updated state to the world
world.set_block_state(pos, updated_state).await;
```

---

## ステップ 4: ブロックエンティティ（タイルエンティティ）を追加する

ブロックが永続的なカスタム状態（インベントリ、カスタムテキスト、タイマー）を保存する必要がある場合:

1. `crates/pumpkin/src/block/entities/` にブロックエンティティ構造体を作成します:
   ```rust
   use pumpkin_util::math::position::BlockPos;
   use crate::block::entities::BlockEntity;

   pub struct CustomBlockEntity {
       pub pos: BlockPos,
       pub custom_counter: u32,
   }

   impl BlockEntity for CustomBlockEntity {
       fn to_nbt(&self) -> pumpkin_nbt::compound::NbtCompound {
           let mut compound = pumpkin_nbt::compound::NbtCompound::new();
           compound.put_int("Counter", self.custom_counter as i32);
           compound
       }

       fn from_nbt(&mut self, tag: &pumpkin_nbt::compound::NbtCompound) {
           if let Some(val) = tag.get_int("Counter") {
               self.custom_counter = val as u32;
           }
       }

       fn tick(&mut self, world: &std::sync::Arc<crate::world::World>, pos: &BlockPos) {
           // Periodic logic per game tick
       }
   }
   ```

2. `BlockBehaviour` でブロックエンティティを関連付けます:
   ```rust
   impl BlockBehaviour for CustomBlock {
       fn create_block_entity(&self, pos: BlockPos) -> Option<Arc<Mutex<dyn BlockEntity>>> {
           Some(Arc::new(Mutex::new(CustomBlockEntity::new(pos))))
       }
   }
   ```

---

## ステップ 5: ブロックを登録する

1. `crates/pumpkin/src/block/blocks/mod.rs` でモジュールをエクスポートします:
   ```rust
   pub mod doors;
   ```

2. `crates/pumpkin/src/block/registry.rs` で挙動構造体を登録します:
   ```rust
   manager.register(DoorBlock);
   ```

起動時に、`manager.register` は `#[pumpkin_block(...)]` で宣言されたブロック ID を自動的に読み取り、インタラクションを実装へルーティングします。
