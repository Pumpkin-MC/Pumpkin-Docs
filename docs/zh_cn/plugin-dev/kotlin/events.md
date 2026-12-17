# 事件

在 `onLoad` 中通过 `events.observe` 记录每位加入服务器的玩家。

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

`observe` 只读取对应类型的事件数据。玩家和消息都是插件拥有的句柄，`use` 会分别关闭它们。SDK 会关闭服务器句柄。

如需修改事件，请使用 `events.listen(context, Events.PlayerJoinEvent, blocking = true)` 并直接修改事件数据。回调成功返回后，SDK 会写回数据。请关闭丢弃的句柄，并保留要交还给 Pumpkin 的句柄。

这两个方法均返回 `EventListener`。调用 `close()` 可停止 Kotlin 回调，宿主端的注册会保留到插件卸载。

有关数据字段，请参阅[事件类型](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/event.wit)；有关 `events.listen` 背后的 WIT 调用，请参阅[回调参考](./callbacks#kotlin-回调层)。
