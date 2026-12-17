# 添加方块行为

本指南介绍如何在 Pumpkin 中为方块实现交互行为。

---

## 何时需要行为？

- **非交互方块**（例如石头、泥土、陶瓦）**：不需要**任何自定义 Rust 代码。它们的破坏速度、硬度和放置属性会自动从 `pumpkin-data` 派生。
- **交互或功能方块**（例如门、箱子、拉杆、作物、营火、TNT）：需要实现 `BlockBehaviour` trait，以响应玩家点击、红石信号、物理步进或计时器 tick 更新。

---

## 第 1 步：创建行为结构体

在 `crates/pumpkin-core/src/block/blocks/<category>/<block_name>.rs` 创建文件，也可以将文件直接放在 `crates/pumpkin-core/src/block/blocks/` 中。

`doors.rs` 中的标签涵盖所有类型的门。调用已有的 `toggle_door` 函数即可同时更新门的上下两半，并播放相应音效。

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

## 第 2 步：`BlockBehaviour` 钩子参考

`BlockBehaviour` trait 提供了一组与原版方块生命周期对应的钩子：

### 玩家与物品交互钩子

| 钩子 | 签名 | 说明 |
| :--- | :--- | :--- |
| `normal_use` | `(&self, args: NormalUseArgs<'_>) -> BlockActionResult` | 空手右键点击方块时触发。 |
| `use_with_item` | `(&self, args: UseWithItemArgs<'_>) -> BlockActionResult` | 手持物品右键点击方块时触发。 |
| `get_screen_handler_factory` | `(&self, args: GetScreenHandlerFactoryArgs<'_>) -> Option<Box<dyn ScreenHandlerFactory>>` | 返回用于打开 UI 界面的物品栏容器工厂（例如箱子、工作台）。 |

### 世界生命周期与物理钩子

| 钩子 | 签名 | 说明 |
| :--- | :--- | :--- |
| `placed` | `(&self, args: PlacedArgs<'_>)` | 方块放置到世界中后立即触发。 |
| `broken` | `(&self, args: BrokenArgs<'_>)` | 被玩家或游戏机制破坏时触发。 |
| `on_entity_collision` | `(&self, args: OnEntityCollisionArgs<'_>)` | 实体走进、踩到或落入方块时触发。 |
| `on_neighbor_update` | `(&self, args: OnNeighborUpdateArgs<'_>)` | 相邻方块状态更新或被破坏时触发。 |
| `on_projectile_hit` | `(&self, args: OnProjectileHitArgs<'_>)` | 箭、雪球或其他弹射物击中方块时触发。 |

### 红石与能量钩子

| 钩子 | 签名 | 说明 |
| :--- | :--- | :--- |
| `emits_redstone_power` | `(&self, args: EmitsRedstonePowerArgs<'_>) -> bool` | 声明方块是否向相邻方块输出红石信号。 |
| `get_weak_redstone_power` | `(&self, args: GetRedstonePowerArgs<'_>) -> u8` | 返回输出的弱充能等级（0–15）。 |
| `get_strong_redstone_power` | `(&self, args: GetRedstonePowerArgs<'_>) -> u8` | 返回输出的强直接充能等级（0–15）。 |

### 植物与骨粉钩子

| 钩子 | 签名 | 说明 |
| :--- | :--- | :--- |
| `is_valid_bonemeal_target` | `(&self, args: BonemealArgs<'_>) -> bool` | 检查是否可以使用骨粉（例如作物尚未完全成熟）。 |
| `is_bonemeal_success` | `(&self, args: BonemealArgs<'_>) -> bool` | 计算骨粉是否成功的随机概率。 |
| `perform_bonemeal` | `(&self, args: BonemealArgs<'_>)` | 推进生长阶段或在相邻位置生成植物。 |

---

## 第 3 步：修改方块状态

`pumpkin_data::block_properties` 中的所有方块属性都是强类型的：

```rust
use pumpkin_data::block_properties::WhiteBedLikeProperties;
use pumpkin_world::world::{BlockAccessor, BlockFlags};

let (block, state_id) = world.get_block_and_state_id(pos);
let mut bed = WhiteBedLikeProperties::from_state_id(state_id);
bed.occupied = true;
world.set_block_state(pos, bed.to_state_id(block), BlockFlags::NOTIFY_LISTENERS);
```

---

## 第 4 步：添加方块实体（Tile Entity）

如果你的方块需要存储持久化的自定义状态（物品栏、自定义文本、计时器）：

1. 在 `crates/pumpkin-core/src/block/entities/` 中创建方块实体结构体：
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

2. 在 `BlockBehaviour::placed` 中添加方块实体。若新增实体类型，还需修改 `block/entities/mod.rs`，让 `block_entity_from_nbt` 能按该类型的 ID 读取实体，并在 `create_block_entity` 中实现其创建逻辑。示例中的 `example:counter` 是占位符，注册对应类型后才能保存和恢复实体。
   ```rust
   fn placed(&self, args: crate::block::PlacedArgs<'_>) {
       let entity = CustomBlockEntity { pos: *args.position, counter: 0 };
       args.world.add_block_entity(std::sync::Arc::new(entity));
   }
   ```

---

## 第 5 步：注册方块

1. 在 `crates/pumpkin-core/src/block/blocks/mod.rs` 中导出你的模块：
   ```rust
   pub mod doors;
   ```

2. 在 `crates/pumpkin-core/src/block/registry.rs` 中注册行为结构体：
   ```rust
   manager.register(DoorBlock);
   ```

启动时，`manager.register` 会自动读取 `#[pumpkin_block_from_tag("minecraft:doors")]` 中声明的方块 ID，并将交互路由到你的实现。
