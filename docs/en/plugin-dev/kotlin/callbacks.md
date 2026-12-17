# Kotlin Callback Reference

The server calls the exports in the [`plugin` world](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/plugin.wit). This page shows their Kotlin methods and registration APIs. For host imports, see the [interface map](./interfaces).

`pumpkin.pluginClass` names the no-argument `PumpkinPlugin` subclass to instantiate. The API implements `PluginRootFunctions.Exports` and `Metadata`.

## Lifecycle and metadata

| WIT export | Kotlin method | Use |
| --- | --- | --- |
| `init-plugin()` | `open fun initPlugin(): Unit` | Optional startup hook. The bootstrap calls it. |
| `on-load(context)` | `open fun onLoad(context: PluginContext): Result<Unit>` | Register commands, events, or other setup. Defaults to success. |
| `on-unload(context)` | `open fun onUnload(context: PluginContext): Result<Unit>` | Optional cleanup. The bridge also closes managed registrations and tasks. Defaults to success. |
| `metadata.get-metadata()` | `abstract fun metadata(): PluginMetadata` | Required: return name, version, authors, description, dependencies, and permissions. |

`PluginContext` aliases `org.pumpkinmc.api.Context.Context`; `PluginMetadata` aliases `org.pumpkinmc.api.Metadata.PluginMetadata`. The WIT `result<_, string>` returned by lifecycle functions appears as Kotlin `Result<Unit>`.

## Dispatch callbacks

These are the export bridge signatures. `Server.Server` is the server resource. The registration APIs assign handler IDs; direct WIT use requires you to assign them.

| WIT export → Kotlin override | Kotlin parameters and return | Kotlin registration API |
| --- | --- | --- |
| `handle-event` → `handleEvent` | `(eventId: UInt, server: Server.Server, event: Event.Event): Unit` | `events.listen(...)` |
| `handle-command` → `handleCommand` | `(commandId: UInt, sender: Command.CommandSender, server: Server.Server, args: Command.ConsumedArgs): Result<Int>` | `commands.register(...)` |
| `handle-command-suggestion` → `handleCommandSuggestion` | `(handlerId: UInt, sender: Command.CommandSender, server: Server.Server, request: Command.SuggestionRequest): Command.CommandSuggestions` | `argument(...) { suggests { ... } }` |
| `handle-task` → `handleTask` | `(handlerId: UInt, server: Server.Server): Unit` | `tasks.afterTicks(...)` or `tasks.repeatEveryTicks(...)` |
| `handle-ipc-message` → `handleIpcMessage` | `(sender: String, message: List<UByte>): Result<List<UByte>>` | `ipc.onMessage(...)` |
| `handle-ai-goal-can-start` → `handleAiGoalCanStart` | `(goalId: UInt, server: Server.Server, entity: World.Entity): Boolean` | `aiGoals.attach(...)` |
| `handle-ai-goal-should-continue` → `handleAiGoalShouldContinue` | `(goalId: UInt, server: Server.Server, entity: World.Entity): Boolean` | Same registered `AiGoal`. |
| `handle-ai-goal-start` → `handleAiGoalStart` | `(goalId: UInt, server: Server.Server, entity: World.Entity): Unit` | Same registered `AiGoal`. |
| `handle-ai-goal-tick` → `handleAiGoalTick` | `(goalId: UInt, server: Server.Server, entity: World.Entity): Unit` | Same registered `AiGoal`. |
| `handle-ai-goal-stop` → `handleAiGoalStop` | `(goalId: UInt, server: Server.Server, entity: World.Entity): Unit` | Same registered `AiGoal`. |
| `handle-generate-phase` → `handleGeneratePhase` | `(generatorId: UInt, phase: World.GenerationPhase, chunk: World.ChunkBuffer): Unit` | `worldGenerators.install(...)` |

The API supplies default implementations. Override a bridge method only when handling its WIT dispatch directly.

Use IDs below `0x8000_0000u` for manual callbacks. The helpers reserve higher IDs. `handleEvent` borrows its event only for the call. The plugin must neither close nor retain it.

## Kotlin callback layer

Import `org.pumpkinmc.plugin.Events` and add the following code inside `onLoad`. The SDK assigns IDs and releases managed resources on unload.

```kotlin
val listener = events.listen(context, Events.PlayerChatEvent, blocking = true) { _, chat ->
    if (chat.message.contains("spam")) chat.cancelled = true
}
tasks.afterTicks(200uL) { listener.close() }
ipc.onMessage { _, bytes -> bytes }
```

The chat listener runs for 200 ticks. Closing it stops Kotlin dispatch, leaving the host registration until unload. The IPC handler echoes the received bytes. Command executors and IPC handlers accept suspending lambdas.

| Feature | Kotlin helper | WIT operations |
| --- | --- | --- |
| Events | `events.listen(...)`, `events.observe(...)` | `context.register-event`, `handle-event` |
| Commands | `commands.register(...)`, `executes { ... }`, `suggests { ... }` | `command.execute-with-handler-id`, `command-node.suggest-with-handler-id`, `context.register-command` |
| Tasks | `tasks.afterTicks(...)`, `tasks.repeatEveryTicks(...)`, `ScheduledTask.cancel()` | `scheduler.schedule-delayed-task`, `schedule-repeating-task`, `cancel-task` |
| IPC | `ipc.send(...)`, `ipc.onMessage { ... }` | `send-ipc-message`, `handle-ipc-message` |
| AI | `aiGoals.attach(mob, priority, goal)` | `mob.add-custom-ai-goal`, `handle-ai-goal-*` |
| World generation | `worldGenerators.install(world, generator)` | `world.set-chunk-generator`, `handle-generate-phase` |

Implement `org.pumpkinmc.api.GametestCallbacks` for GameTest callbacks. The SDK forwards `invoke-void`, `invoke-test`, `invoke-async-test`, `invoke-block-predicate`, and `invoke-entity-predicate` to that implementation.
