# 事件

在 `onLoad` 中透過 `events.observe` 記錄每位加入伺服器的玩家。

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

`observe` 只讀取對應型別的事件資料。玩家和訊息都是插件擁有的控制代碼，`use` 會分別關閉它們。SDK 會關閉伺服器控制代碼。

如需修改事件，請使用 `events.listen(context, Events.PlayerJoinEvent, blocking = true)` 並直接修改事件資料。回呼成功返回後，SDK 會寫回資料。請關閉丟棄的控制代碼，並保留要交還給 Pumpkin 的控制代碼。

這兩個方法均返回 `EventListener`。呼叫 `close()` 可停止 Kotlin 回呼，宿主端的註冊會保留到插件卸載。

有關資料欄位，請參閱[事件型別](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/event.wit)；有關 `events.listen` 背後的 WIT 呼叫，請參閱[回呼參考](./callbacks#kotlin-回呼層)。
