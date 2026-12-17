# Adding an Item Behavior

This guide details how to implement custom interactive mechanics for an item in Pumpkin.

---

## When Is an Item Behavior Needed?

- **Passive Items** (e.g., diamonds, gold ingots, sticks): Do **not** require custom Rust code. Their stack sizes, tool categories, and crafting recipes are handled automatically by `pumpkin-data` and `pumpkin-inventory`.
- **Interactive Items** (e.g., snowballs, ender pearls, hoes, bows, potions): Require an implementation of `ItemBehaviour` to handle right-click events, cooldowns, animations, and entity spawns.

---

## Step 1: Define the Item Struct & Metadata

Create a new file under `crates/pumpkin-core/src/item/items/<item_name>.rs` (e.g., `items/snowball.rs`):

```rust
use std::sync::Arc;
use pumpkin_data::{entity::EntityType, item::Item, sound::{Sound, SoundCategory}};
use pumpkin_util::Hand;
use crate::entity::{Entity, EntityBase, player::Player, projectile::snowball::SnowballEntity};
use crate::item::{ItemBehaviour, ItemMetadata};

pub struct SnowBallItem;

impl ItemMetadata for SnowBallItem {
    fn ids() -> Box<[u16]> {
        Box::new([Item::SNOWBALL.id])
    }
}

impl ItemBehaviour for SnowBallItem {
    fn normal_use(&self, item: &Item, player: &Player) {
        let (yaw, pitch) = player.rotation();
        self.normal_use_with_hand(item, player, yaw, pitch, Hand::Right);
    }

    fn normal_use_with_hand(
        &self, _item: &Item, player: &Player, yaw: f32, pitch: f32, hand: Hand,
    ) {
        let mut stack = match hand {
            Hand::Right => player.inventory.held_item(),
            Hand::Left => player.inventory.off_hand_item(),
        };
        if stack.is_empty() || stack.item.id != Item::SNOWBALL.id {
            return;
        }

        let world = player.world();
        let pos = player.position();
        let entity = Entity::new(world.clone(), pos, &EntityType::SNOWBALL);
        let snowball = SnowballEntity::new_shot(entity, player.get_entity());
        snowball.thrown.set_velocity_from(pitch, yaw, 0.0, 1.5, 1.0);
        snowball.set_item_stack(stack.copy_with_count(1));
        if !world.spawn_entity(Arc::new(snowball)) {
            return;
        }
        world.play_sound(Sound::EntitySnowballThrow, SoundCategory::Neutral, &pos);

        stack.decrement_unless_creative(player.gamemode.load(), 1);
        player.inventory.set_stack_in_hand(hand, stack);
    }

    fn as_any(&self) -> &dyn std::any::Any { self }
}
```

---

## Step 2: `ItemBehaviour` Hook Reference

The `ItemBehaviour` trait provides comprehensive hooks for different interaction models:

### Instant Single-Use Hooks

| Hook | Signature | Description |
| :--- | :--- | :--- |
| `normal_use` | `(&self, item: &Item, player: &Player)` | Triggered on right-clicking into open air. |
| `normal_use_with_rotation` | `(&self, item: &Item, player: &Player, yaw: f32, pitch: f32)` | Provides client-reported view angles for precise raycasting and aiming. |
| `normal_use_with_hand` | `(&self, item: &Item, player: &Player, yaw: f32, pitch: f32, hand: Hand)` | Receives the hand and view angles for this use. `Hand::Right` is the main hand. The default implementation calls `normal_use_with_rotation`. |
| `use_on_block` | `(&self, item: &mut ItemStack, player: &Player, location: BlockPos, face: BlockDirection, cursor_pos: Vector3<f32>, block: &Block, server: &Server) -> BlockActionResult` | Triggered when right-clicking a block face (e.g., stripping logs with an axe, tilling farmland with a hoe). |
| `use_on_entity` | `(&self, item: &mut ItemStack, player: &Player, entity: Arc<dyn EntityBase>) -> bool` | Triggered when right-clicking another living entity (e.g., shearing sheep, nametags). |

### Channeled & Timed Hooks

| Hook | Signature | Description |
| :--- | :--- | :--- |
| `get_use_duration` | `(&self) -> i32` | Duration in game ticks required to complete the action (e.g., `32` ticks for food, `72000` ticks for bows). |
| `on_use_tick` | `(&self, stack: &ItemStack, user: &dyn EntityBase, remaining_use_ticks: i32)` | Executed on each tick while right-click is held. |
| `on_stopped_using` | `(&self, stack: &ItemStack, player: &Player)` | Triggered when the player releases right-click (e.g., firing a charged bow). |

---

## Step 3: Durability & Cooldowns

### Decrementing Stacks Safely
Always use `decrement_unless_creative` to ensure survival players consume items while creative players retain them:

```rust
item_stack.decrement_unless_creative(player.gamemode.load(), 1);
```

### Applying Cooldowns
For instant-use items such as Ender Pearls, the item registry automatically applies the `minecraft:use_cooldown` component. Call `start_cooldown` directly only when your code needs to start a cooldown manually. The example uses the item’s registry key as its cooldown group.

```rust
// Start a 20-tick (1-second) cooldown on Ender Pearls
player.start_cooldown(Item::ENDER_PEARL.registry_key.to_string(), 20);
```

---

## Step 4: Registering the Item

1. Export your module in `crates/pumpkin-core/src/item/items/mod.rs`:
   ```rust
   pub mod snowball;
   use snowball::SnowBallItem;
   ```

2. Register the struct in `crates/pumpkin-core/src/item/items/mod.rs`:
   ```rust
   manager.register(SnowBallItem);
   ```

When the server initializes, `manager.register` maps the IDs declared in `ItemMetadata::ids()` to your behavior instance.
