<script setup>
import ApiCompiler from '../../../../.vitepress/components/ApiCompiler.vue'
</script>

# Events

When Pumpkin fires an event, a WebAssembly handler can read a copy of its fields. Applying the handler’s changes to the Rust event is called writeback.

## Can an older plugin overwrite the camera angle? {#teleport}

Suppose a plugin changes the direction a player will face after a teleport. The next plugin only knows about the player, the two positions and the cancellation flag. It reads the event, decides to allow the teleport and writes its copy back. Does the player still face the direction the first plugin chose?

Yes. Look at the last three fields of [PlayerTeleportEvent](https://github.com/Pumpkin-MC/Pumpkin/blob/955d6f395/crates/pumpkin-core/src/plugin/api/events/player/player_teleport.rs).

```rust [player_teleport.rs]
#[event(extension = "teleport-details")]
pub yaw: Option<f32>,
#[event(extension = "teleport-details")]
pub pitch: Option<f32>,
#[event(extension = "teleport-details")]
pub cause: TeleportCause,
```

<ApiCompiler diagram="teleport" left="Original record" right="Teleport details" />

The second plugin calls `set-player-teleport`. That setter never touches `yaw`, `pitch` or `cause`. To change any of those, read the extra record with `teleport-details()` and pass it back to `set-teleport-details`. Both setters update the same Rust event.

## Writable fields {#writeback}

The compiler finds events by looking for the `Event` derive in `pumpkin-core`. By default the handler can write the exposed record back. Add `#[event(cancel_only)]` to a cancellable event if the only change you want to accept is cancellation.

For finer control, use `#[event(writeback = "selective")]` on the struct and `#[event(writable)]` on each field the handler can change. A cancellable event still accepts changes to `cancelled`.

```sh
cargo run --locked -p pumpkin-codegen -- event-coverage
```

Search the output for your event. `dispatch` lists the calls the compiler found. Use `returned_fields_used` to find where Pumpkin reads the result. If a handler changes a value and nothing happens in game, check the code after `fire_blocking`. It may still be using the original local variable.
