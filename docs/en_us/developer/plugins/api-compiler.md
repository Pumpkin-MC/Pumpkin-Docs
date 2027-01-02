<script setup>
import ApiCompiler from '../../../.vitepress/components/ApiCompiler.vue'
</script>

# Plugin API Compiler

We write the methods we expose to plugins in Rust. We define events alongside the game code that fires them. The [API compiler](https://github.com/Pumpkin-MC/Pumpkin/tree/e4ed72ac2/tools/pumpkin-api-compiler) reads both and generates the interface a plugin sees and the code Pumpkin needs to implement it.

To try it yourself, [add a function](./api-compiler/adding-a-function) that reads a whole list of UUIDs in one call. The [type mapping reference](./api-compiler/type-mapping) covers the Rust signatures you can use.

## Why we built it

Adding an event to Pumpkin used to involve quite a bit of work after you’d written the event itself.

Take a look at the [old teleport handler](https://github.com/Pumpkin-MC/Pumpkin/blob/6b2666d6f/crates/pumpkin-wasm-host/src/events/player.rs#L524-L560). We already had both positions in `PlayerTeleportEvent`. We listed them again in `event.wit`, then wrote the Rust code to convert each field to WIT and back.

We also kept a table in [context.rs](https://github.com/Pumpkin-MC/Pumpkin/blob/6b2666d6f/crates/pumpkin-wasm-host/src/context.rs#L547) so the server knew which Rust event a plugin meant by `PlayerTeleport`. Over in the Rust SDK, [kinds.rs](https://github.com/Pumpkin-MC/Pumpkin/blob/6b2666d6f/crates/pumpkin-plugin-api/src/events/kinds.rs#L28) listed the methods to read and write it. Every time we added an event we’d open the same set of files.

We wanted to write the event once and have Pumpkin work out the rest from its definition. We also wanted plugins people had already built to keep working.

## Architecture

<ApiCompiler diagram="build" left="Server" right="Rust SDK" />

The compiler reads [methods and resources](./api-compiler/methods) from the `#[api]` declarations in `pumpkin-plugin-host`. It finds [events](./api-compiler/events) by looking for structs that derive `Event` in `pumpkin-core`. We choose which methods a plugin can call. Making a Rust method public in the game code alone won’t expose it to plugins.

Both sets of declarations end up in the same WebAssembly Interface Types (WIT) package. Start with `world plugin` in [plugin.wit](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-plugin-wit/v0.2/plugin.wit). Read the imports and exports from the plugin’s point of view. You import a method from Pumpkin to get a player’s position. You export a callback so Pumpkin can call you when an event fires.

Once the compiler resolves the types in that package, it generates code for each side. That’s why you see `event_bindings.rs` twice in the diagram. The server uses its copy to find the right Rust event. The SDK uses its copy to pick the methods that read and update it.

## Keeping existing plugins working

When we added `yaw`, `pitch` and `cause` to `PlayerTeleportEvent`, plugins were already using `set-player-teleport`. Those plugins could change the destination, but the record they sent back had no room for the new fields.

In the [old host code](https://github.com/Pumpkin-MC/Pumpkin/blob/6b2666d6f/crates/pumpkin-wasm-host/src/events/player.rs#L552-L559), we copied all three values from the current event on every update. Now we mark each field with `#[event(extension = "teleport-details")]`. The compiler generates a [second pair of accessors](./api-compiler/events#teleport) for those fields and leaves the original record alone.

That means a plugin you built before we added camera angles can still change where a player lands without changing which way they face. The same plugin also depends on the [event number staying the same](./api-compiler/compatibility).

## When the compiler runs

Cargo runs the compiler from [build.rs](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-wasm-host/build.rs) when it builds `pumpkin-wasm-host`. That output stays in Cargo’s build directory. We use [`pumpkin-codegen`](./api-compiler/commands#generate) to update the WIT files and the Rust SDK in the repository. By the time Pumpkin loads a plugin, both steps are already done.

[Compiler internals](./api-compiler/internals) follows the UUID example from the Rust syntax tree to the generated host method and the copy of the interface that ships with the SDK.
