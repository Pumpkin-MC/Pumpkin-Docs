# 任務

`PumpkinPlugin.tasks` 可在延遲後或按固定間隔執行操作。Pumpkin 通常每秒執行 20 個 tick。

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

Lambda 運算式接收 `Server.Server`。若要分別測試以下兩個範例，請以對應的程式碼取代 `onLoad` 中的 `tasks.afterTicks(20uL) { ... }`。第一個範例會儲存傳回的 `ScheduledTask`，在第 45 刻取消原訂於第 100 刻執行的提醒。

```kotlin
val reminder = tasks.afterTicks(100uL) { server ->
    Logging.log(Logging.Level.INFO, "Reminder")
}

tasks.afterTicks(45uL) {
    reminder.cancel()
    Logging.log(Logging.Level.INFO, "Reminder cancelled")
}
```

一次性任務開始執行或已經取消後，`cancel()` 不會產生效果。API 會移除已完成的處理器，並在插件卸載時取消待執行的任務。透過 `tasks` 註冊的任務不需要重寫 `handleTask`。

`repeatEveryTicks` 的第一個引數是大於零的重複間隔，第二個引數是可選的初始延遲，預設與重複間隔相同。本例首次執行時沒有延遲，另一個任務會在第 45 刻取消心跳任務。

```kotlin
val heartbeat = tasks.repeatEveryTicks(periodTicks = 20uL, delayTicks = 0uL) { server ->
    Logging.log(Logging.Level.INFO, "Heartbeat")
}

tasks.afterTicks(45uL) {
    heartbeat.cancel()
    Logging.log(Logging.Level.INFO, "Heartbeat cancelled")
}
```

取消控制代碼也會釋放其 Kotlin 回呼。重複任務會在插件卸載時取消。有關直接 WIT 呼叫的資訊，請參閱 [`scheduler` WIT 定義](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/scheduler.wit)；[回呼參考](./callbacks#kotlin-回呼層)列出了 `tasks` 使用的操作。
