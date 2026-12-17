<script setup>
import ZigRuntime from '../../../.vitepress/components/ZigRuntime.vue'
</script>

# How a Plugin Runs

## Why Do We Need a Preview 1 Adapter If Pumpkin Uses Preview 3? {#adapter}

Suppose you already have Zig code that reads a list of spawn points from a file. When you compile it for `wasm32-wasi` with Zig 0.17.1, the standard library can ask for `fd_read` from `wasi_snapshot_preview1`. Pumpkin exposes file access to v0.2 plugins through WASI Preview 3. Changing the target alone leaves that import unresolved.

The plugin bundles the adapter so you can keep your existing code and distribute one `.wasm` file. At build time, `addPlugin` uses [zig-wasi-p3](https://github.com/MegalithOfficial/zig-wasi-p3) to connect Preview 1 imports to a small WAT module. Its Zig implementation looks up the P3 file resource for the descriptor and reads from its stream. The server only needs to provide the P3 filesystem interface.

<ZigRuntime diagram="build" standard="Zig standard library" direct="Async file read" />

The adapter keeps the call synchronous. `fd_read` waits for the read to finish. If you want Pumpkin to handle other events while the file loads, start a [`pumpkin.files.readAsync` request](./files) with `tasks.then` in a scheduled task. That path uses P3 streams directly. Game calls such as `player.hasPermission` use Pumpkin's own WIT interfaces and never pass through the Preview 1 adapter.

### What Does the Server See?

```sh
wasm-tools component wit zig-out/my-zig-plugin.wasm
```

Run this on the file you actually deploy. Look for `pumpkin:plugin/…@0.2.0` and `wasi:…@0.3.0`. The exact imports depend on the code you use. Seeing `wasi_snapshot_preview1` inside a core module is normal. If the command cannot read a component, check that you copied the output of `addPlugin`. A bare `zig build-exe` skips packaging.

## When Does the Callback Run? {#task}

How many enchantments does this server have? One tick after the plugin loads, Pumpkin runs a scheduled function called `inspect`. It asks for the list of enchantment IDs and uses `tasks.then` to register `report`. That second function prints the Minecraft version and the number of IDs. Both names come from the [sample code](./async).

<ZigRuntime diagram="task" />

If the list is ready when `inspect` returns, the SDK can run `report` in the same tick. Otherwise it returns `WAIT` and tells Pumpkin which handles to watch. When the list arrives, Pumpkin calls the SDK back. The SDK restores the task’s temporary memory and passes the IDs and the saved version string to `report`. Local variables on `inspect`’s stack are already gone.

## `.blocking` {#events}

Now consider a player mining diamond ore. In a [`.block_break` handler](./events), set `ev.cancelled = true` to leave the block in place, or set `ev.should_drop = false` to let it break without dropping items. By default the SDK writes the whole record back when the handler returns, even if nothing changed. With `.blocking = false` it skips that step. A task on the next tick is too late to stop the break, and the `ev` pointer has expired.

## `onUnload` {#unload}

Declared commands and events are registered before `onLoad`. On shutdown your `onUnload` runs first. The SDK then cleans up HTTP, closes network resources, flushes stores and cancels helper tasks. A delayed save scheduled in `onUnload` may never run. If you need to report a write failure, call [`save(key)`](./player-data) there and handle its error.

To trace a call in the SDK, start here.

[`addPlugin`](https://github.com/Pumpkin-MC/pumpkin-api-zig/blob/v0.3.0/build.zig) · [`register`](https://github.com/Pumpkin-MC/pumpkin-api-zig/blob/v0.3.0/src/pumpkin.zig) · [`tasks.zig`](https://github.com/Pumpkin-MC/pumpkin-api-zig/blob/v0.3.0/src/api/tasks.zig) · [`preview1.zig`](https://github.com/MegalithOfficial/zig-wasi-p3/blob/d58e98a14e5da1e9797aed5690735281335b8aaf/src/runtime/preview1.zig)
