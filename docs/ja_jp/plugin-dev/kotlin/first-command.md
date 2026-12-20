# 最初のコマンドを作成する

[クイックスタート](./quick-start)のプラグインに `/hello` を追加します。`commands.register` がコマンドを Kotlin の実行コールバックにバインドします。

```kotlin [src/wasmWasiMain/kotlin/example/ExamplePlugin.kt]
package example

import plugin.PluginContext
import plugin.PluginMetadata
import plugin.PumpkinPlugin
import pumpkin.Command
import pumpkin.Permission
import pumpkin.Text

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
                node = "example:hello",
                description = "Allows using /hello",
                default = Permission.PermissionDefault.Allow,
                children = emptyList(),
            )
        ).getOrThrow()

        val command = Command.Command(
            names = listOf("hello"),
            description = "Greets the sender",
        )
        commands.register(context, command, "example:hello") { sender, _, _ ->
            sender.sendMessage(Text.TextComponent.text("Hello from Kotlin!"))
            Result.success(1)
        }
        Unit
    }
}
```

`onLoad` は権限とコマンドを登録します。`commands.register` がハンドラー ID を管理し、実行をラムダに送るため、プラグインは `handleCommand` をオーバーライドしません。

コールバックは `Result<Int>` を返します。`Result.success(1)` は成功を示します。プラグインのビルドと読み込みはクイックスタートの説明に従ってください。

補完候補と基盤となる WIT エクスポートについては、[コールバックリファレンス](./callbacks#kotlin-callback-layer)を参照してください。
