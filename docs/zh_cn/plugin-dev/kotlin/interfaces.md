# Kotlin 接口对照表

[`plugin` world](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/plugin.wit)导入以下宿主接口。Kotlin 在 `org.pumpkinmc.api` 中提供这些接口；例如，WIT `boss-bar` 会变为 `org.pumpkinmc.api.BossBar`。每个 WIT 链接都会打开其源定义。

| WIT 定义 | 生成的 Kotlin 命名空间 | 用途 |
| --- | --- | --- |
| [`logging`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/log.wit) | `Logging` | 服务器日志记录。 |
| [`gui`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/gui.wit) | `Gui` | GUI 资源及其物品栏。 |
| [`scoreboard`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/scoreboard.wit) | `Scoreboard` | 记分板资源。 |
| [`server`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/server.wit) | `Server` | 全局服务器和玩家查询。 |
| [`text`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/text.wit) | `Text` | 文本组件。 |
| [`command`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/command.wit) | `Command` | 命令树、发送者、参数、执行和建议。`commands` 管理回调 ID。 |
| [`context`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/context.wit) | `Context` | `Context.Context` 提供注册功能、服务器访问和插件数据目录。 |
| [`i18n`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/i18n.wit) | `I18n` | 翻译和区域设置支持。 |
| [`scheduler`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/scheduler.wit) | `Scheduler` | 调度和取消延迟任务或重复任务。`PumpkinPlugin.tasks` 管理两种回调形式。 |
| [`world`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/world.wit) | `World` | 世界、方块、实体、区块和生成。自定义 AI 和生成器会回调到 `PumpkinPlugin`。 |
| [`entity`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/entity.wit) | `Entity` | 在整个 API 中提供的实体相关类型。 |
| [`boss-bar`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/boss-bar.wit) | `BossBar` | Boss 栏类型和资源。 |
| [`forms`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/forms.wit) | `Forms` | 基岩版表单。 |
| [`java-dialogs`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/java-dialogs.wit) | `JavaDialogs` | Java 版对话框。 |
| [`status-effect`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/status-effect.wit) | `StatusEffect` | 状态效果类型和实例。 |
| [`block-entity`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/block-entity.wit) | `BlockEntity` | 方块实体类型和资源。 |
| [`ipc`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/ipc.wit) | `Ipc` | 向另一个插件发送消息；传入消息使用 `handleIpcMessage`。 |
| [`attributes`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/attributes.wit) | `Attributes` | 实体属性和修饰符。 |
| [`player`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/player.wit) | `Player` | 玩家资源和操作，包括物品栏访问。 |
| [`advancement`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/advancement.wit) | `Advancement` | 进度定义和进展。 |
| [`recipe`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/recipe.wit) | `Recipe` | 配方定义和注册。 |
| [`inventory`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/inventory.wit) | `Inventory` | 物品栏和玩家物品栏资源操作。 |
| [`datapack`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/datapack.wit) | `Datapack` | 数据包检查和管理。 |
| [`enchantments`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/enchantments.wit) | `Enchantments` | 魔咒类型。 |
| [`damage-types`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/damage-types.wit) | `DamageTypes` | 伤害类型。 |
| [`screens`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/screens.wit) | `Screens` | 界面和容器类型。 |
| [`statistics`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/statistics.wit) | `Statistics` | 玩家统计类别和类型。 |
| [`display`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/display.wit) | `Display` | 展示实体和交互实体。 |
| [`game-rules`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/game-rules.wit) | `GameRules` | 游戏规则定义和值。 |
| [`game-events`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/game-events.wit) | `GameEvents` | 游戏事件类型。 |
| [`potions`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/potions.wit) | `Potions` | 药水类型。 |
| [`entity-statuses`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/entity-statuses.wit) | `EntityStatuses` | 实体状态和动画类型。 |
| [`gametest`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/gametest.wit) | `Gametest` | 自动化游戏测试。 |

## WIT 名称对应的 Kotlin 定义

生成的 Kotlin 名称和类型遵循 WIT 定义：

| WIT | Kotlin |
| --- | --- |
| `context` 资源 `context` | `Context.Context`；手写 API 还为它定义了别名 `PluginContext` |
| `inventory` 资源 `inventory` | `Inventory.Inventory` |
| `event` 资源 `event` | `Event.Event` |
| `world` 资源 `world` | `World.World` |
| `u8`、`u16`、`u32`、`u64` | `UByte`、`UShort`、`UInt`、`ULong` |
| `s32`、`bool`、`string` | `Int`、`Boolean`、`String` |
| `list<u8>`、`option<T>` | `List<UByte>`、可空的 `T?` |
| `result<T, E>` | 生成的调用边界处为 Kotlin `Result<T>` |

WIT `get-item: func(slot: u32) -> option<item-stack>` 变为 `inventory.getItem(slot: UInt): ItemStack.ItemStack?`。IDE 补全会显示你的 API 版本中的成员。

以下操作将生成的 WIT 调用与 Kotlin 注册 API 连接起来：

| WIT 操作 | 生成的 Kotlin 调用 | Kotlin API |
| --- | --- | --- |
| `context.register-event` | `context.registerEvent(id, type, priority, blocking)` | `events.listen(...)` 或 `events.observe(...)` |
| `command.execute-with-handler-id` 和 `context.register-command` | 先调用 `command.executeWithHandlerId(id)`，再调用 `context.registerCommand(command, permission)` | `commands.register(...)` |
| `command-node.suggest-with-handler-id` | `node.suggestWithHandlerId(id)` | `argument(...) { suggests { ... } }` |
| `scheduler.schedule-delayed-task` | `Scheduler.scheduleDelayedTask(id, delayTicks)` | `tasks.afterTicks(...)` |
| `scheduler.schedule-repeating-task` 和 `cancel-task` | `Scheduler.scheduleRepeatingTask(id, delayTicks, periodTicks)` 和 `Scheduler.cancelTask(taskId)` | `tasks.repeatEveryTicks(...)` 和 `ScheduledTask.cancel()` |
| `mob.add-custom-ai-goal` | `mob.addCustomAiGoal(priority, goalId)` | `aiGoals.attach(...)` |
| `world.set-chunk-generator` | `world.setChunkGenerator(generatorId)` | `worldGenerators.install(...)` |
| `ipc.send-ipc-message` | `Ipc.sendIpcMessage(recipient, message)` | 传出 IPC；接收方使用 `ipc.onMessage(...)` |

Kotlin API 会为其注册方法分配处理器 ID。通过生成的绑定直接调用时，需要自行管理这些 ID。

## 共享类型接口

这些接口定义宿主导入和插件导出使用的类型。它们不是 `plugin` world 中单独的导入：

| WIT 定义 | Kotlin 命名空间 |
| --- | --- |
| [`common`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/common.wit)、[`uuid`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/uuid.wit) | `Common`、`Uuid` |
| [`biomes`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/biomes.wit)、[`sounds`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/sounds.wit)、[`particles`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/particles.wit) | `Biomes`、`Sounds`、`Particles` |
| [`java-packets`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/java-packets.wit)、[`bedrock-packets`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/bedrock-packets.wit) | `JavaPackets`、`BedrockPackets` |
| [`item-stack`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/item-stack.wit)、[`data-components`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/data-components.wit) | `ItemStack`、`DataComponents` |
| [`permission`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/permission.wit)、[`event`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/event.wit)、[`metadata`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/metadata.wit)、[`entity-types`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/entity-types.wit) | `Permission`、`Event`、`Metadata`、`EntityTypes` |

`Inventory.Inventory.getItem` 和 `setItem` 等资源方法不需要回调或处理器 ID。[回调参考](./callbacks)介绍了需要它们的操作。
