<script setup>
import ApiCompiler from '../../../../.vitepress/components/ApiCompiler.vue'
</script>

# Events

A plugin can adjust a player’s knockback by editing `velocity` in a `PlayerVelocityEvent`. The same handler can read `player`, but it can’t redirect the velocity change to somebody else. Both fields appear in the WIT record. Where does Pumpkin make that distinction?

Start with [player_velocity.rs](https://github.com/Pumpkin-MC/Pumpkin/blob/fa70c4b51/crates/pumpkin-core/src/plugin/api/events/player/player_velocity.rs). The compiler reads the event definition from `pumpkin-core`. You don’t need a second definition in `pumpkin-plugin-host`.

::: code-group

```rust [player_velocity.rs]
#[cancellable]
#[derive(Event, Clone)]
#[event(writeback = "selective")]
pub struct PlayerVelocityEvent {
    /// The player involved.
    pub player: Arc<Player>,

    /// The new velocity vector.
    #[event(writable)]
    pub velocity: Vector3<f64>,
}
```

```wit [event.wit]
record player-velocity-event {
    /// The player involved.
    player: player,
    /// The new velocity vector.
    velocity: position,
    cancelled: bool
}
```

:::

Try the WIT tab. `Arc<Player>` becomes a [player handle](./methods#resource). We use the WIT type `position` for the three components of the velocity vector. The last field comes from `#[cancellable]`. If you add `cancelled` to the struct yourself, you’ll get a duplicate field.

## From a handler back to the game {#writeback}

The compiler generates two methods on the [event resource](https://github.com/Pumpkin-MC/Pumpkin/blob/fa70c4b51/crates/pumpkin-plugin-wit/v0.2/event.wit). A handler reads the record with the first and sends its changes back with the second.

```wit [event.wit]
get-player-velocity: func() -> result<player-velocity-event>;
set-player-velocity: func(data: player-velocity-event) -> result;
```

The setter takes the whole record. **Writeback** is the part where the host decides which of those values to copy into the Rust event. In this example `#[event(writable)]` lets the handler change `velocity`. The host keeps the original player. It also accepts `cancelled` because the event is cancellable.

Here’s the end of [Player::fire_velocity_event](https://github.com/Pumpkin-MC/Pumpkin/blob/fa70c4b51/crates/pumpkin-core/src/entity/player.rs#L3363-L3377).

```rust [player.rs]
event = server.plugin_manager.fire_blocking(&server, event);
(!event.cancelled).then_some(event.velocity)
```

If a handler sets the velocity to zero, the caller gets `Some` with a zero vector. If it cancels the event, the caller gets `None`. That difference matters in `send_hurt_velocity`. On cancellation Pumpkin goes back to the movement the client already has.

### Choosing a writeback policy

- **Replace the record.** Omit the event-level `#[event(...)]` attribute. The host rebuilds the event from the returned record. [Defaults](#defaults) and [extension fields](#teleport) have their own rules.
- **Allow cancellation only.** Put `#[event(cancel_only)]` on a cancellable struct. The host only copies back `cancelled`.
- **Choose individual fields.** Put `#[event(writeback = "selective")]` on the struct and `#[event(writable)]` on each field the handler can edit. The host keeps the other fields.

Use `#[cancellable]` whenever the handler should be able to cancel. It’s required for `cancel_only` and optional for selective writeback. A selective event with no `#[event(writable)]` fields and no cancellation flag has no fields a handler can change.

For example, a plugin can stop a player from picking up an arrow. It still needs the arrow’s ID to decide which pickups to allow. [PlayerPickupArrowEvent](https://github.com/Pumpkin-MC/Pumpkin/blob/fa70c4b51/crates/pumpkin-core/src/plugin/api/events/player/player_pickup_arrow.rs) exposes the ID and only accepts changes to `cancelled`.

```rust [player_pickup_arrow.rs]
#[cancellable]
#[derive(Event, Clone)]
#[event(cancel_only)]
pub struct PlayerPickupArrowEvent {
    pub player: Arc<Player>,
    pub arrow_id: i32,
}
```

Pumpkin runs blocking handlers one at a time. If the first handler changes the velocity, the next one reads the updated vector. Once they finish, [the dispatcher](https://github.com/Pumpkin-MC/Pumpkin/blob/fa70c4b51/crates/pumpkin-core/src/plugin/mod.rs#L2416-L2454) gives non-blocking handlers read-only access to the final event.

## Can an older plugin reset the camera angle? {#teleport}

Two plugins handle the same teleport. The first sets the player’s yaw to 90 degrees. The second changes the destination. We built that second plugin before the API exposed camera angles, so the record it sends back has no `yaw` field.

Pumpkin keeps the 90 degrees. The second plugin calls `set-player-teleport`, which only updates the fields in the original record. We put the three newer fields in a separate record by giving them the same extension name in [PlayerTeleportEvent](https://github.com/Pumpkin-MC/Pumpkin/blob/fa70c4b51/crates/pumpkin-core/src/plugin/api/events/player/player_teleport.rs).

::: code-group

```rust [player_teleport.rs]
#[event(extension = "teleport-details")]
pub yaw: Option<f32>,

#[event(extension = "teleport-details")]
pub pitch: Option<f32>,

#[event(extension = "teleport-details")]
pub cause: TeleportCause,
```

```wit [event.wit]
record teleport-details {
    yaw: option<f32>,
    pitch: option<f32>,
    cause: teleport-cause
}
```

:::

<ApiCompiler diagram="teleport" left="Original record" right="Teleport details" />

To change just the yaw, read `teleport-details()`, edit `yaw` and pass the record to `set-teleport-details`. That keeps the pitch and cause you read. Both setters operate on the same Rust event.

Use an extension with the default replacement policy. The compiler rejects extensions on selective and cancellation-only events. Each extension field needs a conversion that works in both directions. For instance, the compiler can split one chunk position into `chunk-x` and `chunk-z` in a base record, but you can’t move that split into an extension with an attribute alone.

## Fields an older record can’t supply {#defaults}

Sometimes the Rust event needs a value that the host can’t reconstruct from the record. There are two ways to give the compiler a fallback. The difference is what the handler gets to read.

::: code-group

```rust [block_ignite.rs]
#[event(hidden = "fire")]
pub igniting_block: &'static Block,

#[event(hidden = "none")]
pub player: Option<Arc<Player>>,
```

```rust [entity_dye.rs]
#[event(default = "white")]
pub color: DyeColor,
```

:::

- `hidden` leaves the field out of WIT. A handler reading [BlockIgniteEvent](https://github.com/Pumpkin-MC/Pumpkin/blob/fa70c4b51/crates/pumpkin-core/src/plugin/api/events/block/block_ignite.rs) sees only `block-pos` and `cancelled`. When the host rebuilds the Rust event from that record, it supplies `Block::FIRE` and `None`.
- `default` keeps the field visible. A handler can read the color in [EntityDyeEvent](https://github.com/Pumpkin-MC/Pumpkin/blob/fa70c4b51/crates/pumpkin-core/src/plugin/api/events/entity/entity_dye.rs). When reconstructing the event, the host uses `DyeColor::White` even if the handler returned a different color.

Neither option saves the previous value for you. If a field must survive a write unchanged, check whether selective writeback or an extension fits the [published contract](./compatibility).

The compiler accepts `"none"` for optional values, `"white"` for the event’s `DyeColor`, and `"air"`, `"fire"`, `"ice"`, `"snow"` or `"water"` for blocks mapped to names. Use at most one `#[event(...)]` on the struct and at most one on each field. These strings are a fixed set, so an arbitrary Rust expression won’t work.

## Adding an event {#adding}

1. Define a struct with named fields under [plugin/api/events](https://github.com/Pumpkin-MC/Pumpkin/tree/fa70c4b51/crates/pumpkin-core/src/plugin/api/events). Import `Event` from `pumpkin_macros` and derive it. If you create a file, declare its module in the parent `mod.rs`. The compiler follows module declarations. Two event structs can’t share a name, even in separate modules.
2. Choose which changes the game will honor. Fire the event where the action happens, check cancellation there and use the values the handler returned. Adding the derive alone won’t fire an event.
3. Run the following commands from the Pumpkin repository. Review the new record, the event kind and the getter and setter in `event.wit`. New kinds go at the end of [the event list](./compatibility). Let the compiler update `abi.lock`.

```sh
cargo run --locked -p pumpkin-codegen -- event-wit-sync
cargo run --locked -p pumpkin-codegen -- api check
cargo run --locked -p pumpkin-codegen -- event-coverage-check
```

Despite its name, `event-wit-sync` also updates the SDK bindings and interfaces generated from the Rust API. Review the diff before committing. Use `event-wit` to print the event interface without writing files.

## My handler runs, but nothing changes {#debug}

Check the setter first, then the code that called the handler. These commands use [jq](https://jqlang.org/) to pick out one event from the compiler’s JSON output.

```sh
cargo run --locked -p pumpkin-codegen -- event-ir-v0.2 |
  jq '.[] | select(.case == "player-velocity") | [.fields[] | [.name, .writable]]'
```

```json
[
  ["player", false],
  ["velocity", true],
  ["cancelled", true]
]
```

If a field is missing, compare that output with `event-ir`. The latter shows the Rust fields before the compiler maps them to WIT. For example, `from` in `PlayerTeleportEvent` appears as `from-position` in the base record, while `yaw` lives in the extension.

```sh
cargo run --locked -p pumpkin-codegen -- event-coverage |
  jq '.PlayerVelocityEvent | {dispatch, returned_fields_used}'
```

`dispatch` points to `fire_velocity_event`. Under `returned_fields_used` you’ll find both `cancelled` and `velocity`. Try the same check with `PlayerItemHeldEvent`. The setter accepts `new-slot`, but [change_selected_slot](https://github.com/Pumpkin-MC/Pumpkin/blob/fa70c4b51/crates/pumpkin-core/src/entity/player.rs#L6603-L6625) checks cancellation and passes the original `slot` to the inventory. Changing `new-slot` won’t redirect that call.

The coverage report scans source code. Its check compares the events with no detected dispatch against [dispatch-gaps.txt](https://github.com/Pumpkin-MC/Pumpkin/blob/fa70c4b51/tools/pumpkin-api-compiler/contracts/dispatch-gaps.txt). To check what happens in game, run a handler that changes the value, then one that cancels the action. As the velocity example shows, those can have quite different results.
