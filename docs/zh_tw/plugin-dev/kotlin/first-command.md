# 建立你的第一個指令

為[快速入門](./quick-start)中的插件新增 `/hello`。`commands.register` 會將指令綁定到其 Kotlin 執行回呼。

```kotlin [src/wasmWasiMain/kotlin/example/ExamplePlugin.kt]
package example

import org.pumpkinmc.plugin.PluginContext
import org.pumpkinmc.plugin.PluginMetadata
import org.pumpkinmc.plugin.PumpkinPlugin
import org.pumpkinmc.api.Permission
import org.pumpkinmc.api.Text

class ExamplePlugin : PumpkinPlugin() {
    override fun metadata() = PluginMetadata(
        name = "my-kotlin-plugin",
        version = "0.1.0",
        authors = listOf("Your name"),
        description = "A Kotlin plugin with a command",
        dependencies = emptyList(),
        permissions = emptyList(),
    )

    override fun onLoad(context: PluginContext): Result<Unit> = runCatching {
        context.registerPermission(
            Permission.Permission(
                node = "my-kotlin-plugin:hello",
                description = "Allows using /hello",
                default = Permission.PermissionDefault.Allow,
                children = emptyList(),
            )
        ).getOrThrow()

        commands.register(context, listOf("hello"), "Greets the sender", "my-kotlin-plugin:hello") {
            executes { sender, _, _ ->
                sender.sendMessage(Text.TextComponent.text("Hello from Kotlin!"))
                Result.success(1)
            }
        }
    }
}
```

Pumpkin 要求權限前綴與後設資料中的插件名稱一致。變更插件名稱時，請一併更新 `my-kotlin-plugin:hello`。

`onLoad` 註冊權限和指令。`commands.register` 管理處理器 ID，並將執行請求傳送給 lambda；插件無需重寫 `handleCommand`。

回呼返回 `Result<Int>`；`Result.success(1)` 表示成功。按照快速入門中的說明建置並載入插件。

有關指令建議和底層 WIT 匯出的資訊，請參閱[回呼參考](./callbacks#kotlin-回呼層)。
