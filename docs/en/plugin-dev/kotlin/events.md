# Events

Use `events.observe` in `onLoad` to log each player joining the server.

```kotlin [src/wasmWasiMain/kotlin/example/ExamplePlugin.kt]
package example

import org.pumpkinmc.plugin.PluginContext
import org.pumpkinmc.plugin.PluginMetadata
import org.pumpkinmc.plugin.PumpkinPlugin
import org.pumpkinmc.plugin.Events
import org.pumpkinmc.api.Logging

class ExamplePlugin : PumpkinPlugin() {
    override fun metadata() = PluginMetadata(
        name = "my-kotlin-plugin",
        version = "0.1.0",
        authors = listOf("Your name"),
        description = "A plugin that listens for player joins",
        dependencies = emptyList(),
        permissions = emptyList(),
    )

    override fun onLoad(context: PluginContext): Result<Unit> {
        events.observe(context, Events.PlayerJoinEvent) { _, join ->
            join.player.use { player ->
                join.joinMessage.use {
                    Logging.log(Logging.Level.INFO, "${player.getName()} joined")
                }
            }
        }
        return Result.success(Unit)
    }
}
```

`observe` reads the typed payload without writing it back. The player and message are owned handles, so `use` closes each one. The SDK closes the server handle.

To change an event, use `events.listen(context, Events.PlayerJoinEvent, blocking = true)` and edit the payload in place. The SDK writes it back on successful return. Close discarded handles, keeping the ones you transfer back to Pumpkin open.

Both methods return an `EventListener`. Calling `close()` stops its Kotlin callback. The host registration lasts until the plugin unloads.

See the [event types](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/event.wit) for data fields and the [callback reference](./callbacks#kotlin-callback-layer) for the WIT calls behind `events.listen`.
