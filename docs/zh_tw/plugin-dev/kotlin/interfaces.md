# Kotlin 介面對照表

[`plugin` world](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/plugin.wit)匯入以下宿主介面。Kotlin 在 `org.pumpkinmc.api` 中提供這些介面；例如，WIT `boss-bar` 會變為 `org.pumpkinmc.api.BossBar`。每個 WIT 連結都會開啟對應的原始定義。

| WIT 定義 | 生成的 Kotlin 名稱空間 | 用途 |
| --- | --- | --- |
| [`logging`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/log.wit) | `Logging` | 伺服器日誌記錄。 |
| [`gui`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/gui.wit) | `Gui` | GUI 資源及其物品欄。 |
| [`scoreboard`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/scoreboard.wit) | `Scoreboard` | 記分板資源。 |
| [`server`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/server.wit) | `Server` | 全域伺服器和玩家查詢。 |
| [`text`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/text.wit) | `Text` | 文字元件。 |
| [`command`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/command.wit) | `Command` | 指令樹、傳送者、引數、執行和建議。`commands` 管理回呼 ID。 |
| [`context`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/context.wit) | `Context` | `Context.Context` 提供註冊功能、伺服器存取及插件資料目錄。 |
| [`i18n`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/i18n.wit) | `I18n` | 翻譯和區域設定支援。 |
| [`scheduler`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/scheduler.wit) | `Scheduler` | 排程和取消延遲任務或重複任務。`PumpkinPlugin.tasks` 管理兩種回呼形式。 |
| [`world`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/world.wit) | `World` | 世界、方塊、實體、區塊和生成。自訂 AI 和生成器會回呼到 `PumpkinPlugin`。 |
| [`entity`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/entity.wit) | `Entity` | 在整個 API 中提供的實體相關型別。 |
| [`boss-bar`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/boss-bar.wit) | `BossBar` | Boss 欄型別和資源。 |
| [`forms`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/forms.wit) | `Forms` | 基岩版表單。 |
| [`java-dialogs`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/java-dialogs.wit) | `JavaDialogs` | Java 版對話方塊。 |
| [`status-effect`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/status-effect.wit) | `StatusEffect` | 狀態效果型別和實例。 |
| [`block-entity`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/block-entity.wit) | `BlockEntity` | 方塊實體型別和資源。 |
| [`ipc`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/ipc.wit) | `Ipc` | 向另一個插件傳送訊息；傳入訊息使用 `handleIpcMessage`。 |
| [`attributes`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/attributes.wit) | `Attributes` | 實體屬性和修飾符。 |
| [`player`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/player.wit) | `Player` | 玩家資源和操作，包括物品欄存取。 |
| [`advancement`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/advancement.wit) | `Advancement` | 進度定義和進展。 |
| [`recipe`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/recipe.wit) | `Recipe` | 配方定義和註冊。 |
| [`inventory`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/inventory.wit) | `Inventory` | 物品欄和玩家物品欄資源操作。 |
| [`datapack`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/datapack.wit) | `Datapack` | 資料包檢查和管理。 |
| [`enchantments`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/enchantments.wit) | `Enchantments` | 附魔型別。 |
| [`damage-types`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/damage-types.wit) | `DamageTypes` | 傷害型別。 |
| [`screens`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/screens.wit) | `Screens` | 介面和容器型別。 |
| [`statistics`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/statistics.wit) | `Statistics` | 玩家統計類別和型別。 |
| [`display`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/display.wit) | `Display` | 展示實體和互動實體。 |
| [`game-rules`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/game-rules.wit) | `GameRules` | 遊戲規則定義和值。 |
| [`game-events`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/game-events.wit) | `GameEvents` | 遊戲事件型別。 |
| [`potions`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/potions.wit) | `Potions` | 藥水型別。 |
| [`entity-statuses`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/entity-statuses.wit) | `EntityStatuses` | 實體狀態和動畫型別。 |
| [`gametest`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/gametest.wit) | `Gametest` | 自動化遊戲測試。 |

## WIT 名稱對應的 Kotlin 定義

生成的 Kotlin 名稱和型別遵循 WIT 定義：

| WIT | Kotlin |
| --- | --- |
| `context` 資源 `context` | `Context.Context`；在手寫 API 中也別名為 `PluginContext` |
| `inventory` 資源 `inventory` | `Inventory.Inventory` |
| `event` 資源 `event` | `Event.Event` |
| `world` 資源 `world` | `World.World` |
| `u8`、`u16`、`u32`、`u64` | `UByte`、`UShort`、`UInt`、`ULong` |
| `s32`、`bool`、`string` | `Int`、`Boolean`、`String` |
| `list<u8>`、`option<T>` | `List<UByte>`、可空的 `T?` |
| `result<T, E>` | 生成的呼叫邊界處為 Kotlin `Result<T>` |

WIT `get-item: func(slot: u32) -> option<item-stack>` 變為 `inventory.getItem(slot: UInt): ItemStack.ItemStack?`。IDE 自動完成會顯示你的 API 版本中的成員。

下表列出 WIT 呼叫與 Kotlin 註冊 API 的對應關係。

| WIT 操作 | 生成的 Kotlin 呼叫 | Kotlin API |
| --- | --- | --- |
| `context.register-event` | `context.registerEvent(id, type, priority, blocking)` | `events.listen(...)` 或 `events.observe(...)` |
| `command.execute-with-handler-id` 和 `context.register-command` | 先呼叫 `command.executeWithHandlerId(id)`，再呼叫 `context.registerCommand(command, permission)` | `commands.register(...)` |
| `command-node.suggest-with-handler-id` | `node.suggestWithHandlerId(id)` | `argument(...) { suggests { ... } }` |
| `scheduler.schedule-delayed-task` | `Scheduler.scheduleDelayedTask(id, delayTicks)` | `tasks.afterTicks(...)` |
| `scheduler.schedule-repeating-task` 和 `cancel-task` | `Scheduler.scheduleRepeatingTask(id, delayTicks, periodTicks)` 和 `Scheduler.cancelTask(taskId)` | `tasks.repeatEveryTicks(...)` 和 `ScheduledTask.cancel()` |
| `mob.add-custom-ai-goal` | `mob.addCustomAiGoal(priority, goalId)` | `aiGoals.attach(...)` |
| `world.set-chunk-generator` | `world.setChunkGenerator(generatorId)` | `worldGenerators.install(...)` |
| `ipc.send-ipc-message` | `Ipc.sendIpcMessage(recipient, message)` | 傳出 IPC；接收方使用 `ipc.onMessage(...)` |

Kotlin API 會為其註冊方法分配處理器 ID。透過生成的綁定直接呼叫時，需要自行管理這些 ID。

## 共享型別介面

這些介面定義宿主匯入和插件匯出使用的型別。它們不是 `plugin` world 中單獨的匯入：

| WIT 定義 | Kotlin 名稱空間 |
| --- | --- |
| [`common`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/common.wit)、[`uuid`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/uuid.wit) | `Common`、`Uuid` |
| [`biomes`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/biomes.wit)、[`sounds`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/sounds.wit)、[`particles`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/particles.wit) | `Biomes`、`Sounds`、`Particles` |
| [`java-packets`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/java-packets.wit)、[`bedrock-packets`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/bedrock-packets.wit) | `JavaPackets`、`BedrockPackets` |
| [`item-stack`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/item-stack.wit)、[`data-components`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/data-components.wit) | `ItemStack`、`DataComponents` |
| [`permission`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/permission.wit)、[`event`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/event.wit)、[`metadata`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/metadata.wit)、[`entity-types`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/entity-types.wit) | `Permission`、`Event`、`Metadata`、`EntityTypes` |

`Inventory.Inventory.getItem` 和 `setItem` 等資源方法不需要回呼或處理器 ID。[回呼參考](./callbacks)介紹了需要它們的操作。
