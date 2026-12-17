# 任务

`PumpkinPlugin.tasks` 可在延迟后或按固定间隔执行操作。Pumpkin 通常每秒运行 20 个 tick。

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

Lambda 表达式接收 `Server.Server`。要分别试用下面两个示例，请用对应代码替换 `onLoad` 中的 `tasks.afterTicks(20uL) { ... }`。第一个示例保存返回的 `ScheduledTask`，在第 45 刻取消原定于第 100 刻执行的提醒。

```kotlin
val reminder = tasks.afterTicks(100uL) { server ->
    Logging.log(Logging.Level.INFO, "Reminder")
}

tasks.afterTicks(45uL) {
    reminder.cancel()
    Logging.log(Logging.Level.INFO, "Reminder cancelled")
}
```

一次性任务开始执行或已经取消后，`cancel()` 不会产生效果。API 会移除已完成的处理器，并在插件卸载时取消待执行的任务。通过 `tasks` 注册的任务不需要重写 `handleTask`。

`repeatEveryTicks` 的第一个参数是大于零的重复间隔，第二个参数是可选的初始延迟，默认与重复间隔相同。本例首次执行时没有延迟，另一个任务会在第 45 刻取消心跳任务。

```kotlin
val heartbeat = tasks.repeatEveryTicks(periodTicks = 20uL, delayTicks = 0uL) { server ->
    Logging.log(Logging.Level.INFO, "Heartbeat")
}

tasks.afterTicks(45uL) {
    heartbeat.cancel()
    Logging.log(Logging.Level.INFO, "Heartbeat cancelled")
}
```

取消句柄也会释放其 Kotlin 回调。重复任务会在插件卸载时取消。有关直接 WIT 调用的信息，请参阅 [`scheduler` WIT 定义](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/scheduler.wit)；[回调参考](./callbacks#kotlin-回调层)列出了 `tasks` 使用的操作。
