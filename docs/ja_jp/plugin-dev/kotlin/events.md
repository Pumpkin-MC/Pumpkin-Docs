# イベント

`onLoad(context)` から、イベント種別、優先度、ブロッキングフラグ、リスナーを指定して `events.listen` を呼び出します。

```kotlin [src/wasmWasiMain/kotlin/example/ExamplePlugin.kt]
package example

import plugin.PluginContext
import plugin.PluginMetadata
import plugin.PumpkinPlugin
import pumpkin.Event
import pumpkin.Logging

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
        events.listen(
            context,
            Event.EventType.PLAYER_JOIN_EVENT,
            Event.EventPriority.NORMAL,
            true,
        ) { _, event ->
            if (event is Event.Event.PlayerJoinEvent) {
                Logging.log(Logging.Level.INFO, "A player joined")
            }
            event
        }
        return Result.success(Unit)
    }
}
```

`Event.EventType` でイベントを選択します。リスナーは `Event.Event` バリアントを受け取り、変更を加えた場合はそれを返す必要があります。この例では変更せずに返します。

`blocking = true` の場合、Pumpkin はイベントを続行する前にコールバックを待機します。返されたイベントが処理に影響する必要があるときに使用します。API がハンドラー ID を割り当てます。

`events.listen` は `EventSubscription` を返します。`unregister()` は登録を削除した場合は `true` を、登録がすでに存在しない場合は `false` を返します。進行中のコールバックは完了する可能性があります。残りのサブスクリプションはアンロード時に削除されます。

データフィールドについては [イベント種別](https://github.com/Pumpkin-MC/Pumpkin/blob/60b808ec89e05911c7b33aa3f58f78459105bf30/crates/pumpkin-plugin-wit/v0.1/event.wit)を、`events.listen` の背後にある WIT 呼び出しについては [コールバックリファレンス](./callbacks#kotlin-callback-layer)を参照してください。
