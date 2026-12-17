# 新增方塊行為

本指南介紹如何在 Pumpkin 中為方塊實現互動行為。

---

## 何時需要行為？

- **非互動方塊**（例如石頭、泥土、陶瓦）**：不需要**任何自訂 Rust 程式碼。它們的破壞速度、硬度和放置屬性會自動從 `pumpkin-data` 派生。
- **互動或功能方塊**（例如門、箱子、拉桿、作物、營火、TNT）：需要實現 `BlockBehaviour` trait，以回應玩家點選、紅石訊號、物理步進或計時器 tick 更新。

---

## 第 1 步：建立行為結構

在 `crates/pumpkin-core/src/block/blocks/<category>/<block_name>.rs` 建立檔案，也可以將檔案直接放在 `crates/pumpkin-core/src/block/blocks/` 中。

`doors.rs` 中的標籤涵蓋所有型別的門。呼叫已有的 `toggle_door` 函式即可同時更新門的上下兩半，並播放相應音效。

```rust
use crate::block::{BlockBehaviour, NormalUseArgs, registry::BlockActionResult};
use pumpkin_data::Block;
use pumpkin_macros::pumpkin_block_from_tag;

#[pumpkin_block_from_tag("minecraft:doors")]
pub struct DoorBlock;

impl BlockBehaviour for DoorBlock {
    fn normal_use(&self, args: NormalUseArgs<'_>) -> BlockActionResult {
        if args.block == &Block::IRON_DOOR {
            return BlockActionResult::Pass;
        }
        toggle_door(args.player, args.world, args.position);
        BlockActionResult::Success
    }
}
```

---

## 第 2 步：`BlockBehaviour` 鉤子參考

`BlockBehaviour` trait 提供了一組與原版方塊生命週期對應的鉤子：

### 玩家與物品互動鉤子

| 鉤子 | 簽名 | 說明 |
| :--- | :--- | :--- |
| `normal_use` | `(&self, args: NormalUseArgs<'_>) -> BlockActionResult` | 空手右鍵點選方塊時觸發。 |
| `use_with_item` | `(&self, args: UseWithItemArgs<'_>) -> BlockActionResult` | 手持物品右鍵點選方塊時觸發。 |
| `get_screen_handler_factory` | `(&self, args: GetScreenHandlerFactoryArgs<'_>) -> Option<Box<dyn ScreenHandlerFactory>>` | 返回用於開啟 UI 介面的物品欄容器工廠（例如箱子、工作臺）。 |

### 世界生命週期與物理鉤子

| 鉤子 | 簽名 | 說明 |
| :--- | :--- | :--- |
| `placed` | `(&self, args: PlacedArgs<'_>)` | 方塊放置到世界中後立即觸發。 |
| `broken` | `(&self, args: BrokenArgs<'_>)` | 被玩家或遊戲機制破壞時觸發。 |
| `on_entity_collision` | `(&self, args: OnEntityCollisionArgs<'_>)` | 實體走進、踩到或落入方塊時觸發。 |
| `on_neighbor_update` | `(&self, args: OnNeighborUpdateArgs<'_>)` | 相鄰方塊狀態更新或被破壞時觸發。 |
| `on_projectile_hit` | `(&self, args: OnProjectileHitArgs<'_>)` | 箭、雪球或其他彈射物擊中方塊時觸發。 |

### 紅石與能量鉤子

| 鉤子 | 簽名 | 說明 |
| :--- | :--- | :--- |
| `emits_redstone_power` | `(&self, args: EmitsRedstonePowerArgs<'_>) -> bool` | 宣告方塊是否向相鄰方塊輸出紅石訊號。 |
| `get_weak_redstone_power` | `(&self, args: GetRedstonePowerArgs<'_>) -> u8` | 返回輸出的弱充能等級（0–15）。 |
| `get_strong_redstone_power` | `(&self, args: GetRedstonePowerArgs<'_>) -> u8` | 返回輸出的強直接充能等級（0–15）。 |

### 植物與骨粉鉤子

| 鉤子 | 簽名 | 說明 |
| :--- | :--- | :--- |
| `is_valid_bonemeal_target` | `(&self, args: BonemealArgs<'_>) -> bool` | 檢查是否可以使用骨粉（例如作物尚未完全成熟）。 |
| `is_bonemeal_success` | `(&self, args: BonemealArgs<'_>) -> bool` | 計算骨粉是否成功的隨機機率。 |
| `perform_bonemeal` | `(&self, args: BonemealArgs<'_>)` | 推進生長階段或在相鄰位置生成植物。 |

---

## 第 3 步：修改方塊狀態

`pumpkin_data::block_properties` 中的所有方塊屬性都是強型別的：

```rust
use pumpkin_data::block_properties::WhiteBedLikeProperties;
use pumpkin_world::world::{BlockAccessor, BlockFlags};

let (block, state_id) = world.get_block_and_state_id(pos);
let mut bed = WhiteBedLikeProperties::from_state_id(state_id);
bed.occupied = true;
world.set_block_state(pos, bed.to_state_id(block), BlockFlags::NOTIFY_LISTENERS);
```

---

## 第 4 步：新增方塊實體（Tile Entity）

如果你的方塊需要儲存持久化的自訂狀態（物品欄、自訂文字、計時器）：

1. 在 `crates/pumpkin-core/src/block/entities/` 中建立方塊實體結構：
   ```rust
   use crate::block::entities::BlockEntity;
   use pumpkin_nbt::compound::NbtCompound;
   use pumpkin_util::math::position::BlockPos;

   pub struct CustomBlockEntity {
       pub pos: BlockPos,
       pub counter: i32,
   }

   impl BlockEntity for CustomBlockEntity {
       fn write_nbt(&self, nbt: &mut NbtCompound) {
           nbt.put_int("Counter", self.counter);
       }

       fn from_nbt(nbt: &NbtCompound, pos: BlockPos) -> Self {
           Self { pos, counter: nbt.get_int("Counter").unwrap_or(0) }
       }

       fn resource_location(&self) -> &'static str { "example:counter" }
       fn get_position(&self) -> BlockPos { self.pos }
       fn as_any(&self) -> &dyn std::any::Any { self }
   }
   ```

2. 在 `BlockBehaviour::placed` 中新增方塊實體。若新增實體型別，還需修改 `block/entities/mod.rs`，讓 `block_entity_from_nbt` 能依該型別的 ID 讀取實體，並在 `create_block_entity` 中實作其建立邏輯。範例中的 `example:counter` 是暫用的 ID，註冊對應型別後才能儲存和還原實體。
   ```rust
   fn placed(&self, args: crate::block::PlacedArgs<'_>) {
       let entity = CustomBlockEntity { pos: *args.position, counter: 0 };
       args.world.add_block_entity(std::sync::Arc::new(entity));
   }
   ```

---

## 第 5 步：註冊方塊

1. 在 `crates/pumpkin-core/src/block/blocks/mod.rs` 中匯出你的模組：
   ```rust
   pub mod doors;
   ```

2. 在 `crates/pumpkin-core/src/block/registry.rs` 中註冊行為結構：
   ```rust
   manager.register(DoorBlock);
   ```

啟動時，`manager.register` 會自動讀取 `#[pumpkin_block_from_tag("minecraft:doors")]` 中宣告的方塊 ID，並將互動路由到你的實現。
