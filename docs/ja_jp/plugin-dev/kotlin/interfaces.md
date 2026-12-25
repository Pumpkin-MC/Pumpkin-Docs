# Kotlin インターフェース一覧

[`plugin` ワールド](https://github.com/Pumpkin-MC/Pumpkin/blob/60b808ec89e05911c7b33aa3f58f78459105bf30/crates/pumpkin-plugin-wit/v0.1/plugin.wit)はこれらのホストインターフェースをインポートします。Kotlin はそれらを `pumpkin` で公開します。たとえば WIT の `boss-bar` は `pumpkin.BossBar` になります。各 WIT リンクはソース定義を開きます。

| WIT 定義 | 生成された Kotlin 名前空間 | 用途 |
| --- | --- | --- |
| [`logging`](https://github.com/Pumpkin-MC/Pumpkin/blob/60b808ec89e05911c7b33aa3f58f78459105bf30/crates/pumpkin-plugin-wit/v0.1/log.wit) | `Logging` | サーバーログ。 |
| [`gui`](https://github.com/Pumpkin-MC/Pumpkin/blob/60b808ec89e05911c7b33aa3f58f78459105bf30/crates/pumpkin-plugin-wit/v0.1/gui.wit) | `Gui` | GUI リソースとそのインベントリ。 |
| [`scoreboard`](https://github.com/Pumpkin-MC/Pumpkin/blob/60b808ec89e05911c7b33aa3f58f78459105bf30/crates/pumpkin-plugin-wit/v0.1/scoreboard.wit) | `Scoreboard` | スコアボードリソース。 |
| [`server`](https://github.com/Pumpkin-MC/Pumpkin/blob/60b808ec89e05911c7b33aa3f58f78459105bf30/crates/pumpkin-plugin-wit/v0.1/server.wit) | `Server` | グローバルなサーバーとプレイヤーの検索。 |
| [`text`](https://github.com/Pumpkin-MC/Pumpkin/blob/60b808ec89e05911c7b33aa3f58f78459105bf30/crates/pumpkin-plugin-wit/v0.1/text.wit) | `Text` | テキストコンポーネント。 |
| [`command`](https://github.com/Pumpkin-MC/Pumpkin/blob/60b808ec89e05911c7b33aa3f58f78459105bf30/crates/pumpkin-plugin-wit/v0.1/command.wit) | `Command` | コマンドツリー、送信者、引数、実行、補完。`commands` がコールバック ID を管理します。 |
| [`context`](https://github.com/Pumpkin-MC/Pumpkin/blob/60b808ec89e05911c7b33aa3f58f78459105bf30/crates/pumpkin-plugin-wit/v0.1/context.wit) | `Context` | `Context.Context` の登録、サーバーアクセス、プラグインのデータフォルダー。 |
| [`i18n`](https://github.com/Pumpkin-MC/Pumpkin/blob/60b808ec89e05911c7b33aa3f58f78459105bf30/crates/pumpkin-plugin-wit/v0.1/i18n.wit) | `I18n` | 翻訳とロケールのサポート。 |
| [`scheduler`](https://github.com/Pumpkin-MC/Pumpkin/blob/60b808ec89e05911c7b33aa3f58f78459105bf30/crates/pumpkin-plugin-wit/v0.1/scheduler.wit) | `Scheduler` | 遅延タスクと繰り返しタスク、およびキャンセル。`PumpkinPlugin.tasks` が両方のコールバック形式を管理します。 |
| [`world`](https://github.com/Pumpkin-MC/Pumpkin/blob/60b808ec89e05911c7b33aa3f58f78459105bf30/crates/pumpkin-plugin-wit/v0.1/world.wit) | `World` | ワールド、ブロック、エンティティ、チャンク、生成。カスタム AI とジェネレーターは `PumpkinPlugin` を呼び出し返します。 |
| [`entity`](https://github.com/Pumpkin-MC/Pumpkin/blob/60b808ec89e05911c7b33aa3f58f78459105bf30/crates/pumpkin-plugin-wit/v0.1/entity.wit) | `Entity` | API 全体で公開されるエンティティ関連の型。 |
| [`boss-bar`](https://github.com/Pumpkin-MC/Pumpkin/blob/60b808ec89e05911c7b33aa3f58f78459105bf30/crates/pumpkin-plugin-wit/v0.1/boss-bar.wit) | `BossBar` | ボスバーの型とリソース。 |
| [`forms`](https://github.com/Pumpkin-MC/Pumpkin/blob/60b808ec89e05911c7b33aa3f58f78459105bf30/crates/pumpkin-plugin-wit/v0.1/forms.wit) | `Forms` | Bedrock フォーム。 |
| [`java-dialogs`](https://github.com/Pumpkin-MC/Pumpkin/blob/60b808ec89e05911c7b33aa3f58f78459105bf30/crates/pumpkin-plugin-wit/v0.1/java-dialogs.wit) | `JavaDialogs` | Java Edition のダイアログ。 |
| [`status-effect`](https://github.com/Pumpkin-MC/Pumpkin/blob/60b808ec89e05911c7b33aa3f58f78459105bf30/crates/pumpkin-plugin-wit/v0.1/status-effect.wit) | `StatusEffect` | ステータス効果の型とインスタンス。 |
| [`block-entity`](https://github.com/Pumpkin-MC/Pumpkin/blob/60b808ec89e05911c7b33aa3f58f78459105bf30/crates/pumpkin-plugin-wit/v0.1/block-entity.wit) | `BlockEntity` | ブロックエンティティの型とリソース。 |
| [`ipc`](https://github.com/Pumpkin-MC/Pumpkin/blob/60b808ec89e05911c7b33aa3f58f78459105bf30/crates/pumpkin-plugin-wit/v0.1/ipc.wit) | `Ipc` | 別のプラグインにメッセージを送信します。受信メッセージは `handleIpcMessage` を使用します。 |
| [`attributes`](https://github.com/Pumpkin-MC/Pumpkin/blob/60b808ec89e05911c7b33aa3f58f78459105bf30/crates/pumpkin-plugin-wit/v0.1/attributes.wit) | `Attributes` | エンティティの属性と修飾子。 |
| [`player`](https://github.com/Pumpkin-MC/Pumpkin/blob/60b808ec89e05911c7b33aa3f58f78459105bf30/crates/pumpkin-plugin-wit/v0.1/player.wit) | `Player` | プレイヤーリソースと操作（インベントリアクセスを含む）。 |
| [`advancement`](https://github.com/Pumpkin-MC/Pumpkin/blob/60b808ec89e05911c7b33aa3f58f78459105bf30/crates/pumpkin-plugin-wit/v0.1/advancement.wit) | `Advancement` | 進捗の定義と進行状況。 |
| [`recipe`](https://github.com/Pumpkin-MC/Pumpkin/blob/60b808ec89e05911c7b33aa3f58f78459105bf30/crates/pumpkin-plugin-wit/v0.1/recipe.wit) | `Recipe` | レシピの定義と登録。 |
| [`inventory`](https://github.com/Pumpkin-MC/Pumpkin/blob/60b808ec89e05911c7b33aa3f58f78459105bf30/crates/pumpkin-plugin-wit/v0.1/inventory.wit) | `Inventory` | インベントリとプレイヤーインベントリのリソース操作。 |
| [`datapack`](https://github.com/Pumpkin-MC/Pumpkin/blob/60b808ec89e05911c7b33aa3f58f78459105bf30/crates/pumpkin-plugin-wit/v0.1/datapack.wit) | `Datapack` | データパックの検査と管理。 |
| [`enchantments`](https://github.com/Pumpkin-MC/Pumpkin/blob/60b808ec89e05911c7b33aa3f58f78459105bf30/crates/pumpkin-plugin-wit/v0.1/enchantments.wit) | `Enchantments` | エンチャントの型。 |
| [`damage-types`](https://github.com/Pumpkin-MC/Pumpkin/blob/60b808ec89e05911c7b33aa3f58f78459105bf30/crates/pumpkin-plugin-wit/v0.1/damage-types.wit) | `DamageTypes` | ダメージの型。 |
| [`screens`](https://github.com/Pumpkin-MC/Pumpkin/blob/60b808ec89e05911c7b33aa3f58f78459105bf30/crates/pumpkin-plugin-wit/v0.1/screens.wit) | `Screens` | 画面とコンテナの型。 |
| [`statistics`](https://github.com/Pumpkin-MC/Pumpkin/blob/60b808ec89e05911c7b33aa3f58f78459105bf30/crates/pumpkin-plugin-wit/v0.1/statistics.wit) | `Statistics` | プレイヤー統計のカテゴリと型。 |
| [`display`](https://github.com/Pumpkin-MC/Pumpkin/blob/60b808ec89e05911c7b33aa3f58f78459105bf30/crates/pumpkin-plugin-wit/v0.1/display.wit) | `Display` | ディスプレイエンティティとインタラクションエンティティ。 |
| [`game-rules`](https://github.com/Pumpkin-MC/Pumpkin/blob/60b808ec89e05911c7b33aa3f58f78459105bf30/crates/pumpkin-plugin-wit/v0.1/game-rules.wit) | `GameRules` | ゲームルールの定義と値。 |
| [`game-events`](https://github.com/Pumpkin-MC/Pumpkin/blob/60b808ec89e05911c7b33aa3f58f78459105bf30/crates/pumpkin-plugin-wit/v0.1/game-events.wit) | `GameEvents` | ゲームイベントの型。 |
| [`potions`](https://github.com/Pumpkin-MC/Pumpkin/blob/60b808ec89e05911c7b33aa3f58f78459105bf30/crates/pumpkin-plugin-wit/v0.1/potions.wit) | `Potions` | ポーションの型。 |
| [`entity-statuses`](https://github.com/Pumpkin-MC/Pumpkin/blob/60b808ec89e05911c7b33aa3f58f78459105bf30/crates/pumpkin-plugin-wit/v0.1/entity-statuses.wit) | `EntityStatuses` | エンティティのステータスとアニメーションの型。 |

## WIT 名を Kotlin 定義として

生成された Kotlin の名前と型は WIT 定義に従います:

| WIT | Kotlin |
| --- | --- |
| `context` リソース `context` | `Context.Context`。手書き API では `PluginContext` というエイリアスもあります |
| `inventory` リソース `inventory` | `Inventory.Inventory` |
| `event` バリアント `event` | `Event.Event` |
| `world` リソース `world` | `World.World` |
| `u8`, `u16`, `u32`, `u64` | `UByte`, `UShort`, `UInt`, `ULong` |
| `s32`, `bool`, `string` | `Int`, `Boolean`, `String` |
| `list<u8>`, `option<T>` | `List<UByte>`, nullable `T?` |
| `result<T, E>` | 生成された呼び出し境界で Kotlin の `Result<T>` |

WIT `register-event-with-handle` は `context.registerEventWithHandle(handlerId, eventType, priority, blocking)` になり、`ULong` を返します。WIT `get-item: func(slot: u32) -> option<item-stack>` は `inventory.getItem(slot: UInt): ItemStack.ItemStack?` になります。IDE の補完には、使用中の API バージョンのメンバーが表示されます。

これらの操作は生成された WIT 呼び出しを Kotlin 登録 API に接続します:

| WIT 操作 | 生成された Kotlin 呼び出し | Kotlin API |
| --- | --- | --- |
| `context.register-event-with-handle` と `unregister-event` | `context.registerEventWithHandle(id, type, priority, blocking)` と `context.unregisterEvent(registrationId)` | `events.listen(...)` と `EventSubscription.unregister()` |
| `command.execute-with-handler-id` と `context.register-command` | `command.executeWithHandlerId(id)` の後に `context.registerCommand(command, permission)` | `commands.register(...)` |
| `command-node.suggest-with-handler-id` | `node.suggestWithHandlerId(id)` | `commands.onSuggestions(...)` |
| `scheduler.schedule-delayed-task` | `Scheduler.scheduleDelayedTask(id, delayTicks)` | `tasks.afterTicks(...)` |
| `scheduler.schedule-repeating-task` と `cancel-task` | `Scheduler.scheduleRepeatingTask(id, delayTicks, periodTicks)` と `Scheduler.cancelTask(taskId)` | `tasks.everyTicks(...)` と `ScheduledTask.cancel()` |
| `mob.add-custom-ai-goal` | `mob.addCustomAiGoal(priority, goalId)` | `aiGoals.register(...)` |
| `world.set-chunk-generator` | `world.setChunkGenerator(generatorId)` | `chunkGenerators.set(...)` |
| `ipc.send-ipc-message` | `Ipc.sendIpcMessage(recipient, message)` | 送信 IPC。受信側は `ipc.onMessage(...)` を使用します |

Kotlin API は登録メソッド用のハンドラー ID を割り当てます。生成されたバインディングを直接呼び出す場合は、それらの ID を自分で管理する必要があります。

## 共有型インターフェース

これらのインターフェースは、ホストインポートとプラグインエクスポートで使用される型を定義します。`plugin` ワールドの個別のインポートではありません:

| WIT 定義 | Kotlin 名前空間 |
| --- | --- |
| [`common`](https://github.com/Pumpkin-MC/Pumpkin/blob/60b808ec89e05911c7b33aa3f58f78459105bf30/crates/pumpkin-plugin-wit/v0.1/common.wit)、[`uuid`](https://github.com/Pumpkin-MC/Pumpkin/blob/60b808ec89e05911c7b33aa3f58f78459105bf30/crates/pumpkin-plugin-wit/v0.1/uuid.wit) | `Common`、`Uuid` |
| [`biomes`](https://github.com/Pumpkin-MC/Pumpkin/blob/60b808ec89e05911c7b33aa3f58f78459105bf30/crates/pumpkin-plugin-wit/v0.1/biomes.wit)、[`sounds`](https://github.com/Pumpkin-MC/Pumpkin/blob/60b808ec89e05911c7b33aa3f58f78459105bf30/crates/pumpkin-plugin-wit/v0.1/sounds.wit)、[`particles`](https://github.com/Pumpkin-MC/Pumpkin/blob/60b808ec89e05911c7b33aa3f58f78459105bf30/crates/pumpkin-plugin-wit/v0.1/particles.wit) | `Biomes`、`Sounds`、`Particles` |
| [`java-packets`](https://github.com/Pumpkin-MC/Pumpkin/blob/60b808ec89e05911c7b33aa3f58f78459105bf30/crates/pumpkin-plugin-wit/v0.1/java-packets.wit)、[`bedrock-packets`](https://github.com/Pumpkin-MC/Pumpkin/blob/60b808ec89e05911c7b33aa3f58f78459105bf30/crates/pumpkin-plugin-wit/v0.1/bedrock-packets.wit) | `JavaPackets`、`BedrockPackets` |
| [`item-stack`](https://github.com/Pumpkin-MC/Pumpkin/blob/60b808ec89e05911c7b33aa3f58f78459105bf30/crates/pumpkin-plugin-wit/v0.1/item-stack.wit)、[`data-components`](https://github.com/Pumpkin-MC/Pumpkin/blob/60b808ec89e05911c7b33aa3f58f78459105bf30/crates/pumpkin-plugin-wit/v0.1/data-components.wit) | `ItemStack`、`DataComponents` |
| [`permission`](https://github.com/Pumpkin-MC/Pumpkin/blob/60b808ec89e05911c7b33aa3f58f78459105bf30/crates/pumpkin-plugin-wit/v0.1/permission.wit)、[`event`](https://github.com/Pumpkin-MC/Pumpkin/blob/60b808ec89e05911c7b33aa3f58f78459105bf30/crates/pumpkin-plugin-wit/v0.1/event.wit)、[`metadata`](https://github.com/Pumpkin-MC/Pumpkin/blob/60b808ec89e05911c7b33aa3f58f78459105bf30/crates/pumpkin-plugin-wit/v0.1/metadata.wit)、[`entity-types`](https://github.com/Pumpkin-MC/Pumpkin/blob/60b808ec89e05911c7b33aa3f58f78459105bf30/crates/pumpkin-plugin-wit/v0.1/entity-types.wit) | `Permission`、`Event`、`Metadata`、`EntityTypes` |

`Inventory.Inventory.getItem` や `setItem` などのリソースメソッドには、コールバックやハンドラー ID は不要です。それらを必要とする操作については、[コールバックリファレンス](./callbacks)で説明しています。
