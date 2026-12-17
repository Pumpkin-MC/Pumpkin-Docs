# Kotlin 回调参考

服务器会调用 [`plugin` world](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/plugin.wit) 中的导出。本页介绍对应的 Kotlin 方法和注册 API。有关宿主导入，请参阅[接口对照表](./interfaces)。

用 `pumpkin.pluginClass` 指定要实例化的 `PumpkinPlugin` 子类。这个子类必须提供无参构造函数。API 实现了 `PluginRootFunctions.Exports` 和 `Metadata`。

## 生命周期和元数据

| WIT 导出 | Kotlin 方法 | 用途 |
| --- | --- | --- |
| `init-plugin()` | `open fun initPlugin(): Unit` | 可选的启动钩子，由引导代码调用。 |
| `on-load(context)` | `open fun onLoad(context: PluginContext): Result<Unit>` | 注册命令、事件或执行其他设置。默认返回成功。 |
| `on-unload(context)` | `open fun onUnload(context: PluginContext): Result<Unit>` | 可选的清理操作。桥接层还会关闭受管理的注册和任务。默认返回成功。 |
| `metadata.get-metadata()` | `abstract fun metadata(): PluginMetadata` | 必需：返回名称、版本、作者、描述、依赖项和权限。 |

`PluginContext` 是 `org.pumpkinmc.api.Context.Context` 的别名；`PluginMetadata` 是 `org.pumpkinmc.api.Metadata.PluginMetadata` 的别名。生命周期函数返回的 WIT `result<_, string>` 在 Kotlin 中表现为 `Result<Unit>`。

## 分发回调

以下是导出桥接层的签名。`Server.Server` 是服务器资源。注册 API 会分配处理器 ID；直接使用 WIT 时，则需要自行分配。

| WIT 导出 → Kotlin 重写方法 | Kotlin 参数和返回值 | Kotlin 注册 API |
| --- | --- | --- |
| `handle-event` → `handleEvent` | `(eventId: UInt, server: Server.Server, event: Event.Event): Unit` | `events.listen(...)` |
| `handle-command` → `handleCommand` | `(commandId: UInt, sender: Command.CommandSender, server: Server.Server, args: Command.ConsumedArgs): Result<Int>` | `commands.register(...)` |
| `handle-command-suggestion` → `handleCommandSuggestion` | `(handlerId: UInt, sender: Command.CommandSender, server: Server.Server, request: Command.SuggestionRequest): Command.CommandSuggestions` | `argument(...) { suggests { ... } }` |
| `handle-task` → `handleTask` | `(handlerId: UInt, server: Server.Server): Unit` | `tasks.afterTicks(...)` 或 `tasks.repeatEveryTicks(...)` |
| `handle-ipc-message` → `handleIpcMessage` | `(sender: String, message: List<UByte>): Result<List<UByte>>` | `ipc.onMessage(...)` |
| `handle-ai-goal-can-start` → `handleAiGoalCanStart` | `(goalId: UInt, server: Server.Server, entity: World.Entity): Boolean` | `aiGoals.attach(...)` |
| `handle-ai-goal-should-continue` → `handleAiGoalShouldContinue` | `(goalId: UInt, server: Server.Server, entity: World.Entity): Boolean` | 同一个已注册的 `AiGoal`。 |
| `handle-ai-goal-start` → `handleAiGoalStart` | `(goalId: UInt, server: Server.Server, entity: World.Entity): Unit` | 同一个已注册的 `AiGoal`。 |
| `handle-ai-goal-tick` → `handleAiGoalTick` | `(goalId: UInt, server: Server.Server, entity: World.Entity): Unit` | 同一个已注册的 `AiGoal`。 |
| `handle-ai-goal-stop` → `handleAiGoalStop` | `(goalId: UInt, server: Server.Server, entity: World.Entity): Unit` | 同一个已注册的 `AiGoal`。 |
| `handle-generate-phase` → `handleGeneratePhase` | `(generatorId: UInt, phase: World.GenerationPhase, chunk: World.ChunkBuffer): Unit` | `worldGenerators.install(...)` |

API 已提供默认实现。只有在你要自行处理 WIT 回调时，才需要重写对应的桥接方法。

手动注册回调时，请使用小于 `0x8000_0000u` 的 ID。辅助方法保留较高的 ID。`handleEvent` 仅在调用期间借用事件，插件不得关闭或保留它。

## Kotlin 回调层

导入 `org.pumpkinmc.plugin.Events`，然后在 `onLoad` 中注册回调。SDK 会分配 ID 并在卸载时释放托管资源。

```kotlin
val listener = events.listen(context, Events.PlayerChatEvent, blocking = true) { _, chat ->
    if (chat.message.contains("spam")) chat.cancelled = true
}
tasks.afterTicks(200uL) { listener.close() }
ipc.onMessage { _, bytes -> bytes }
```

聊天监听器会运行 200 个游戏刻。关闭监听器后，Kotlin 就不再调用对应的处理器，但宿主会保留这项注册，直到插件卸载。IPC 处理器原样返回收到的字节。命令执行器和 IPC 处理器都支持可挂起的 lambda。

| 功能 | Kotlin 辅助方法 | WIT 操作 |
| --- | --- | --- |
| 事件 | `events.listen(...)`, `events.observe(...)` | `context.register-event`, `handle-event` |
| 指令 | `commands.register(...)`, `executes { ... }`, `suggests { ... }` | `command.execute-with-handler-id`, `command-node.suggest-with-handler-id`, `context.register-command` |
| 任务 | `tasks.afterTicks(...)`, `tasks.repeatEveryTicks(...)`, `ScheduledTask.cancel()` | `scheduler.schedule-delayed-task`, `schedule-repeating-task`, `cancel-task` |
| IPC | `ipc.send(...)`, `ipc.onMessage { ... }` | `send-ipc-message`, `handle-ipc-message` |
| AI | `aiGoals.attach(mob, priority, goal)` | `mob.add-custom-ai-goal`, `handle-ai-goal-*` |
| 世界生成 | `worldGenerators.install(world, generator)` | `world.set-chunk-generator`, `handle-generate-phase` |

如需处理 GameTest 回调，请实现 `org.pumpkinmc.api.GametestCallbacks`。SDK 会将 `invoke-void`、`invoke-test`、`invoke-async-test`、`invoke-block-predicate` 和 `invoke-entity-predicate` 转发给该实现。
