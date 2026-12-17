# Adding a Block Behavior

This guide walks through implementing interactive behavior for a block in Pumpkin.

---

## When Is a Behavior Needed?

- **Non-Interactive Blocks** (e.g., stone, dirt, terracotta): Do **not** require any custom Rust code. Their breaking speeds, hardness, and placement properties are automatically derived from `pumpkin-data`.
- **Interactive or Functional Blocks** (e.g., doors, chests, levers, crops, campfires, TNT): Require an implementation of the `BlockBehaviour` trait to respond to player clicks, redstone signals, physics steps, or timer ticks.

---

## Step 1: Create the Behavior Struct

Create a new file under `crates/pumpkin-core/src/block/blocks/<category>/<block_name>.rs` (or directly in `crates/pumpkin-core/src/block/blocks/`).

In `doors.rs`, the tag covers all door types. The existing `toggle_door` helper updates both halves and plays the appropriate sound.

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

## Step 2: `BlockBehaviour` Hook Reference

The `BlockBehaviour` trait exposes lifecycle hooks modeled on vanilla mechanics:

### Player & Item Interaction Hooks

| Hook | Signature | Description |
| :--- | :--- | :--- |
| `normal_use` | `(&self, args: NormalUseArgs<'_>) -> BlockActionResult` | Triggered when right-clicking the block with an empty hand. |
| `use_with_item` | `(&self, args: UseWithItemArgs<'_>) -> BlockActionResult` | Triggered when right-clicking the block while holding an item. |
| `get_screen_handler_factory` | `(&self, args: GetScreenHandlerFactoryArgs<'_>) -> Option<Box<dyn ScreenHandlerFactory>>` | Returns an inventory container factory to open a UI screen (e.g., Chests, Crafting Tables). |

### World Lifecycle & Physics Hooks

| Hook | Signature | Description |
| :--- | :--- | :--- |
| `placed` | `(&self, args: PlacedArgs<'_>)` | Triggered immediately after the block is placed in the world. |
| `broken` | `(&self, args: BrokenArgs<'_>)` | Triggered when broken by a player or game mechanics. |
| `on_entity_collision` | `(&self, args: OnEntityCollisionArgs<'_>)` | Triggered when an entity walks inside, steps on, or falls into the block. |
| `on_neighbor_update` | `(&self, args: OnNeighborUpdateArgs<'_>)` | Triggered when an adjacent block state updates or is destroyed. |
| `on_projectile_hit` | `(&self, args: OnProjectileHitArgs<'_>)` | Triggered when an arrow, snowball, or projectile strikes the block. |

### Redstone & Power Hooks

| Hook | Signature | Description |
| :--- | :--- | :--- |
| `emits_redstone_power` | `(&self, args: EmitsRedstonePowerArgs<'_>) -> bool` | Declares whether the block emits redstone power to neighbors. |
| `get_weak_redstone_power` | `(&self, args: GetRedstonePowerArgs<'_>) -> u8` | Returns emitted weak power level (0–15). |
| `get_strong_redstone_power` | `(&self, args: GetRedstonePowerArgs<'_>) -> u8` | Returns emitted strong direct power level (0–15). |

### Foliage & Bonemeal Hooks

| Hook | Signature | Description |
| :--- | :--- | :--- |
| `is_valid_bonemeal_target` | `(&self, args: BonemealArgs<'_>) -> bool` | Checks if bone meal can be applied (e.g., crop not fully grown). |
| `is_bonemeal_success` | `(&self, args: BonemealArgs<'_>) -> bool` | Evaluates random chance roll for bone meal success. |
| `perform_bonemeal` | `(&self, args: BonemealArgs<'_>)` | Advances growth stages or spawns adjacent flora. |

---

## Step 3: Modifying Block States

All block properties are strongly typed in `pumpkin_data::block_properties`:

```rust
use pumpkin_data::block_properties::WhiteBedLikeProperties;
use pumpkin_world::world::{BlockAccessor, BlockFlags};

let (block, state_id) = world.get_block_and_state_id(pos);
let mut bed = WhiteBedLikeProperties::from_state_id(state_id);
bed.occupied = true;
world.set_block_state(pos, bed.to_state_id(block), BlockFlags::NOTIFY_LISTENERS);
```

---

## Step 4: Adding a Block Entity (Tile Entity)

If your block needs to store persistent custom state (inventories, custom text, timers):

1. Create a block entity struct in `crates/pumpkin-core/src/block/entities/`:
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

2. Attach the entity in `BlockBehaviour::placed`. For a new type, also handle its ID in `block_entity_from_nbt` and its creation in `create_block_entity` in `block/entities/mod.rs`. The placeholder `example:counter` needs a registered type before it can be saved and restored.
   ```rust
   fn placed(&self, args: crate::block::PlacedArgs<'_>) {
       let entity = CustomBlockEntity { pos: *args.position, counter: 0 };
       args.world.add_block_entity(std::sync::Arc::new(entity));
   }
   ```

---

## Step 5: Registering the Block

1. Export your module in `crates/pumpkin-core/src/block/blocks/mod.rs`:
   ```rust
   pub mod doors;
   ```

2. Register the behavior struct in `crates/pumpkin-core/src/block/registry.rs`:
   ```rust
   manager.register(DoorBlock);
   ```

At startup, `manager.register` automatically reads the block IDs declared in `#[pumpkin_block_from_tag("minecraft:doors")]` and routes interactions to your implementation.
