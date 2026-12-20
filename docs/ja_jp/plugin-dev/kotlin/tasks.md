# タスク

`PumpkinPlugin.tasks` は遅延後または固定間隔でアクションを実行します。Pumpkin は通常 1 秒あたり 20 ティック実行します。

```kotlin [src/wasmWasiMain/kotlin/example/ExamplePlugin.kt]
package example

import plugin.PluginContext
import plugin.PluginMetadata
import plugin.PumpkinPlugin
import pumpkin.Logging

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

ラムダは `Server.Server` を受け取ります。保留中のアクションをキャンセルするには、返された `ScheduledTask` を保存します:

```kotlin
val reminder = tasks.afterTicks(100uL) { server ->
    Logging.log(Logging.Level.INFO, "Reminder")
}

// Call from another callback if the reminder is no longer needed.
reminder.cancel()
```

`cancel()` は、単発タスクが開始された後、またはすでにキャンセルされている場合は効果がありません。API は終了したハンドラーを削除し、アンロード時に保留中のタスクをキャンセルします。`tasks` で登録されたタスクに `handleTask` のオーバーライドは不要です。

`everyTicks` は初期遅延と繰り返し間隔を受け取ります:

```kotlin
val heartbeat = tasks.everyTicks(0uL, 20uL) { server ->
    Logging.log(Logging.Level.INFO, "A second has passed")
}

// Call from another callback when the repeating work is no longer needed.
heartbeat.cancel()
```

ハンドルをキャンセルすると、その Kotlin コールバックも解放されます。繰り返しタスクはアンロード時にキャンセルされます。WIT を直接呼び出す場合は [`scheduler` WIT 定義](https://github.com/Pumpkin-MC/Pumpkin/blob/60b808ec89e05911c7b33aa3f58f78459105bf30/crates/pumpkin-plugin-wit/v0.1/scheduler.wit)を参照してください。`tasks` が使用する操作は [コールバックリファレンス](./callbacks#kotlin-callback-layer)に記載されています。
