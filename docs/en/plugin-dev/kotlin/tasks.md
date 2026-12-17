# Tasks

`PumpkinPlugin.tasks` runs actions after a delay or at a fixed interval. Pumpkin normally runs 20 ticks per second.

```kotlin [src/wasmWasiMain/kotlin/example/ExamplePlugin.kt]
package example

import org.pumpkinmc.plugin.PluginContext
import org.pumpkinmc.plugin.PluginMetadata
import org.pumpkinmc.plugin.PumpkinPlugin
import org.pumpkinmc.api.Logging

class ExamplePlugin : PumpkinPlugin() {
    override fun metadata() = PluginMetadata(
        name = "my-kotlin-plugin",
        version = "0.1.0",
        authors = listOf("Your name"),
        description = "A plugin with a delayed task",
        dependencies = emptyList(),
        permissions = emptyList(),
    )

    override fun onLoad(context: PluginContext): Result<Unit> {
        tasks.afterTicks(20uL) { server ->
            Logging.log(Logging.Level.INFO, "One second has passed")
        }
        return Result.success(Unit)
    }
}
```

The lambda receives `Server.Server`. To try each of the next examples, replace the `tasks.afterTicks(20uL) { ... }` block in `onLoad`. The first example saves the returned `ScheduledTask` and cancels the reminder after 45 ticks, before it can run at tick 100.

```kotlin
val reminder = tasks.afterTicks(100uL) { server ->
    Logging.log(Logging.Level.INFO, "Reminder")
}

tasks.afterTicks(45uL) {
    reminder.cancel()
    Logging.log(Logging.Level.INFO, "Reminder cancelled")
}
```

`cancel()` has no effect after a one-shot task starts or has already been cancelled. The API removes finished handlers and cancels pending tasks on unload. Tasks registered through `tasks` do not require a `handleTask` override.

`repeatEveryTicks` takes a positive period followed by an optional initial delay. By default the delay equals the period. Here the first run has no delay. A separate task cancels the heartbeat after 45 ticks.

```kotlin
val heartbeat = tasks.repeatEveryTicks(periodTicks = 20uL, delayTicks = 0uL) { server ->
    Logging.log(Logging.Level.INFO, "Heartbeat")
}

tasks.afterTicks(45uL) {
    heartbeat.cancel()
    Logging.log(Logging.Level.INFO, "Heartbeat cancelled")
}
```

Cancelling the handle also releases its Kotlin callback. Repeating tasks are cancelled on unload. For direct WIT calls, see the [`scheduler` WIT definition](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/scheduler.wit); the [callback reference](./callbacks#kotlin-callback-layer) lists the operations used by `tasks`.
