# Kotlin 回呼參考

伺服器會呼叫 [`plugin` world](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/plugin.wit) 中的匯出。本頁介紹對應的 Kotlin 方法和註冊 API。有關宿主匯入，請參閱[介面對照表](./interfaces)。

用 `pumpkin.pluginClass` 指定要實例化的 `PumpkinPlugin` 子類別。這個子類別必須提供無參數建構函式。API 實作了 `PluginRootFunctions.Exports` 和 `Metadata`。

## 生命週期和後設資料

| WIT 匯出 | Kotlin 方法 | 用途 |
| --- | --- | --- |
| `init-plugin()` | `open fun initPlugin(): Unit` | 可選的啟動鉤子，由引導程式碼呼叫。 |
| `on-load(context)` | `open fun onLoad(context: PluginContext): Result<Unit>` | 註冊指令、事件或執行其他設定。預設返回成功。 |
| `on-unload(context)` | `open fun onUnload(context: PluginContext): Result<Unit>` | 可選的清理操作。橋接層還會關閉受管理的註冊和任務。預設返回成功。 |
| `metadata.get-metadata()` | `abstract fun metadata(): PluginMetadata` | 必需：返回名稱、版本、作者、描述、依賴項和權限。 |

`PluginContext` 是 `org.pumpkinmc.api.Context.Context` 的別名；`PluginMetadata` 是 `org.pumpkinmc.api.Metadata.PluginMetadata` 的別名。生命週期函式返回的 WIT `result<_, string>` 在 Kotlin 中表現為 `Result<Unit>`。

## 分發回呼

以下是匯出橋接層的簽名。`Server.Server` 是伺服器資源。註冊 API 會分配處理器 ID；直接使用 WIT 時，則需要自行分配。

| WIT 匯出 → Kotlin 重寫方法 | Kotlin 引數和返回值 | Kotlin 註冊 API |
| --- | --- | --- |
| `handle-event` → `handleEvent` | `(eventId: UInt, server: Server.Server, event: Event.Event): Unit` | `events.listen(...)` |
| `handle-command` → `handleCommand` | `(commandId: UInt, sender: Command.CommandSender, server: Server.Server, args: Command.ConsumedArgs): Result<Int>` | `commands.register(...)` |
| `handle-command-suggestion` → `handleCommandSuggestion` | `(handlerId: UInt, sender: Command.CommandSender, server: Server.Server, request: Command.SuggestionRequest): Command.CommandSuggestions` | `argument(...) { suggests { ... } }` |
| `handle-task` → `handleTask` | `(handlerId: UInt, server: Server.Server): Unit` | `tasks.afterTicks(...)` 或 `tasks.repeatEveryTicks(...)` |
| `handle-ipc-message` → `handleIpcMessage` | `(sender: String, message: List<UByte>): Result<List<UByte>>` | `ipc.onMessage(...)` |
| `handle-ai-goal-can-start` → `handleAiGoalCanStart` | `(goalId: UInt, server: Server.Server, entity: World.Entity): Boolean` | `aiGoals.attach(...)` |
| `handle-ai-goal-should-continue` → `handleAiGoalShouldContinue` | `(goalId: UInt, server: Server.Server, entity: World.Entity): Boolean` | 同一個已註冊的 `AiGoal`。 |
| `handle-ai-goal-start` → `handleAiGoalStart` | `(goalId: UInt, server: Server.Server, entity: World.Entity): Unit` | 同一個已註冊的 `AiGoal`。 |
| `handle-ai-goal-tick` → `handleAiGoalTick` | `(goalId: UInt, server: Server.Server, entity: World.Entity): Unit` | 同一個已註冊的 `AiGoal`。 |
| `handle-ai-goal-stop` → `handleAiGoalStop` | `(goalId: UInt, server: Server.Server, entity: World.Entity): Unit` | 同一個已註冊的 `AiGoal`。 |
| `handle-generate-phase` → `handleGeneratePhase` | `(generatorId: UInt, phase: World.GenerationPhase, chunk: World.ChunkBuffer): Unit` | `worldGenerators.install(...)` |

API 已提供預設實作。只有在你要自行處理 WIT 回呼時，才需要重寫對應的橋接方法。

手動註冊回呼時，請使用小於 `0x8000_0000u` 的 ID。輔助方法保留較高的 ID。`handleEvent` 僅在呼叫期間借用事件，插件不得關閉或保留它。

## Kotlin 回呼層

匯入 `org.pumpkinmc.plugin.Events`，然後在 `onLoad` 中註冊回呼。SDK 會分配 ID 並在卸載時釋放託管資源。

```kotlin
val listener = events.listen(context, Events.PlayerChatEvent, blocking = true) { _, chat ->
    if (chat.message.contains("spam")) chat.cancelled = true
}
tasks.afterTicks(200uL) { listener.close() }
ipc.onMessage { _, bytes -> bytes }
```

聊天監聽器會執行 200 個遊戲刻。關閉監聽器後，Kotlin 就不再呼叫對應的處理器，但宿主會保留這項註冊，直到插件卸載。IPC 處理器原樣傳回收到的位元組。指令執行器和 IPC 處理器都支援可暫停的 lambda。

| 功能 | Kotlin 輔助方法 | WIT 操作 |
| --- | --- | --- |
| 事件 | `events.listen(...)`, `events.observe(...)` | `context.register-event`, `handle-event` |
| 指令 | `commands.register(...)`, `executes { ... }`, `suggests { ... }` | `command.execute-with-handler-id`, `command-node.suggest-with-handler-id`, `context.register-command` |
| 任務 | `tasks.afterTicks(...)`, `tasks.repeatEveryTicks(...)`, `ScheduledTask.cancel()` | `scheduler.schedule-delayed-task`, `schedule-repeating-task`, `cancel-task` |
| IPC | `ipc.send(...)`, `ipc.onMessage { ... }` | `send-ipc-message`, `handle-ipc-message` |
| AI | `aiGoals.attach(mob, priority, goal)` | `mob.add-custom-ai-goal`, `handle-ai-goal-*` |
| 世界生成 | `worldGenerators.install(world, generator)` | `world.set-chunk-generator`, `handle-generate-phase` |

如需處理 GameTest 回呼，請實現 `org.pumpkinmc.api.GametestCallbacks`。SDK 會將 `invoke-void`、`invoke-test`、`invoke-async-test`、`invoke-block-predicate` 和 `invoke-entity-predicate` 轉發給該實現。
