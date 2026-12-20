# Kotlin コールバックリファレンス

サーバーは [`plugin` ワールド](https://github.com/Pumpkin-MC/Pumpkin/blob/60b808ec89e05911c7b33aa3f58f78459105bf30/crates/pumpkin-plugin-wit/v0.1/plugin.wit)のエクスポートを呼び出します。このページでは、それらに対応する Kotlin メソッドと登録 API を示します。ホストインポートについては、[インターフェース一覧](./interfaces)を参照してください。

`pumpkin.pluginClass` は、インスタンス化する引数なしの `PumpkinPlugin` サブクラスを指定します。API は `PluginRootFunctions.Exports` と `Metadata` を実装しています。

## ライフサイクルとメタデータ

| WIT エクスポート | Kotlin メソッド | 用途 |
| --- | --- | --- |
| `init-plugin()` | `open fun initPlugin(): Unit` | オプションの起動フック。ブートストラップが呼び出します。 |
| `on-load(context)` | `open fun onLoad(context: PluginContext): Result<Unit>` | コマンドやイベントなどの登録やセットアップ。デフォルトは成功です。 |
| `on-unload(context)` | `open fun onUnload(context: PluginContext): Result<Unit>` | オプションのクリーンアップ。ブリッジは管理対象の登録とタスクも閉じます。デフォルトは成功です。 |
| `metadata.get-metadata()` | `abstract fun metadata(): PluginMetadata` | 必須: name、version、authors、description、dependencies、permissions を返します。 |

`PluginContext` は `pumpkin.Context.Context` のエイリアスで、`PluginMetadata` は `pumpkin.Metadata.PluginMetadata` のエイリアスです。ライフサイクル関数が返す WIT の `result<_, string>` は、Kotlin の `Result<Unit>` として現れます。

## ディスパッチコールバック

これらはエクスポートブリッジのシグネチャです。`Server.Server` はサーバーリソースです。登録 API はハンドラー ID を割り当てます。WIT を直接使用する場合は、自分で割り当てる必要があります。

| WIT エクスポート → Kotlin オーバーライド | Kotlin の引数と戻り値 | Kotlin 登録 API |
| --- | --- | --- |
| `handle-event` → `handleEvent` | `(eventId: UInt, server: Server.Server, event: Event.Event): Event.Event` | `events.listen(...)` |
| `handle-command` → `handleCommand` | `(commandId: UInt, sender: Command.CommandSender, server: Server.Server, args: Command.ConsumedArgs): Result<Int>` | `commands.register(...)` |
| `handle-command-suggestion` → `handleCommandSuggestion` | `(handlerId: UInt, sender: Command.CommandSender, server: Server.Server, request: Command.SuggestionRequest): Command.CommandSuggestions` | `commands.onSuggestions(...)` |
| `handle-task` → `handleTask` | `(handlerId: UInt, server: Server.Server): Unit` | `tasks.afterTicks(...)` または `tasks.everyTicks(...)` |
| `handle-ipc-message` → `handleIpcMessage` | `(sender: String, message: List<UByte>): Result<List<UByte>>` | `ipc.onMessage(...)` |
| `handle-ai-goal-can-start` → `handleAiGoalCanStart` | `(goalId: UInt, server: Server.Server, entity: World.Entity): Boolean` | `aiGoals.register(...)` |
| `handle-ai-goal-should-continue` → `handleAiGoalShouldContinue` | `(goalId: UInt, server: Server.Server, entity: World.Entity): Boolean` | 同じ登録済み `CustomAiGoal` |
| `handle-ai-goal-start` → `handleAiGoalStart` | `(goalId: UInt, server: Server.Server, entity: World.Entity): Unit` | 同じ登録済み `CustomAiGoal` |
| `handle-ai-goal-tick` → `handleAiGoalTick` | `(goalId: UInt, server: Server.Server, entity: World.Entity): Unit` | 同じ登録済み `CustomAiGoal` |
| `handle-ai-goal-stop` → `handleAiGoalStop` | `(goalId: UInt, server: Server.Server, entity: World.Entity): Unit` | 同じ登録済み `CustomAiGoal` |
| `handle-generate-phase` → `handleGeneratePhase` | `(generatorId: UInt, phase: World.GenerationPhase, chunk: World.ChunkBuffer): Unit` | `chunkGenerators.set(...)` |

API はデフォルト実装を提供します。ブリッジメソッドは、その WIT ディスパッチを直接処理する場合のみオーバーライドしてください。

`0x8000_0000u` 未満の生のタスク ID は直接 WIT ハンドラー用に利用できます。タスクヘルパーは上位範囲を所有します。この予約は**タスク**コールバックに適用されます。管理対象 API は ID を Kotlin レイヤー内に保持します。

## Kotlin コールバックレイヤー {#kotlin-callback-layer}

登録メソッドは次のコールバック型を受け入れます:

```kotlin
// Excerpts of the Kotlin API's callback types.
fun interface EventListener {
    fun onEvent(server: Server.Server, event: Event.Event): Event.Event
}

interface EventSubscription {
    fun unregister(): Boolean
}

fun interface CommandExecutor {
    fun execute(
        sender: Command.CommandSender,
        server: Server.Server,
        args: Command.ConsumedArgs,
    ): Result<Int>
}

fun interface SuggestionProvider {
    fun suggest(
        sender: Command.CommandSender,
        server: Server.Server,
        request: Command.SuggestionRequest,
    ): Command.CommandSuggestions
}

fun interface TaskAction {
    fun run(server: Server.Server)
}

fun interface IpcMessageHandler {
    fun onMessage(sender: String, message: List<UByte>): Result<List<UByte>>
}

interface CustomAiGoal {
    fun canStart(server: Server.Server, entity: World.Entity): Boolean
    fun shouldContinue(server: Server.Server, entity: World.Entity): Boolean
    fun start(server: Server.Server, entity: World.Entity)
    fun tick(server: Server.Server, entity: World.Entity)
    fun stop(server: Server.Server, entity: World.Entity)
}

fun interface ChunkGenerator {
    fun generate(phase: World.GenerationPhase, chunk: World.ChunkBuffer)
}
```

コールバックは生成された WIT 型を使用します。イベントリスナーは `Event.Event` を受け取り、返します。1 つの `CustomAiGoal` が 1 つのゴール ID のもとで 5 つのコールバックを実装します。

| 機能 | Kotlin 登録 | WIT 操作 | API の動作 |
| --- | --- | --- | --- |
| イベント | `events.listen(context, type, priority, blocking) { server, event -> event }` は `EventSubscription` を返します | `context.register-event-with-handle`、`context.unregister-event`、`handle-event` | ID を割り当て、イベントをディスパッチし、返されたイベントを保持し、`unregister()` が呼ばれたときにホスト登録を削除します。 |
| コマンド | `commands.register(context, command, permission) { sender, server, args -> Result.success(1) }`、`commands.onSuggestions(node) { sender, server, request -> ... }` | `command.execute-with-handler-id`、`command-node.suggest-with-handler-id`、`context.register-command`、`handle-command`、`handle-command-suggestion` | 実行用と補完用の別々の ID を割り当て、両方のコールバックをディスパッチし、アンロード時に Kotlin ハンドラーを解放します。 |
| タスク | `tasks.afterTicks(delayTicks) { server -> ... }` または `tasks.everyTicks(delayTicks, periodTicks) { server -> ... }` は `ScheduledTask` を返します | `scheduler.schedule-delayed-task`、`schedule-repeating-task`、`cancel-task`、`handle-task` | ハンドラー ID を割り当てて破棄し、ホストタスクをキャンセルし、アンロード時にクリーンアップします。 |
| 受信 IPC | `ipc.onMessage { sender, message -> Result.success(response) }` | `handle-ipc-message` | 単一の受信メッセージコールバックをルーティングします。送信用の `Ipc.sendIpcMessage(...)` は生成されたバインディングを使用します。 |
| カスタム AI ゴール | `aiGoals.register(mob, priority, goal)` は `CustomAiGoal` オブジェクトを受け入れます | `mob.add-custom-ai-goal` と 5 つの `handle-ai-goal-*` エクスポート | 5 つのコールバックすべてに 1 つのゴール ID を与え、同じ Kotlin オブジェクトにディスパッチします。 |
| チャンク生成 | `chunkGenerators.set(world) { phase, chunk -> ... }` | `world.set-chunk-generator` と `handle-generate-phase` | ジェネレーター ID を割り当て、フェーズを Kotlin コールバックにディスパッチします。 |

インベントリ、プレイヤー、ワールド、テキストの操作は生成されたバインディングから利用できます。

WIT のコマンドノードは `require-with-handler-id` を宣言していますが、プラグインワールドには対応する要件コールバックエクスポートがありません。コマンド権限は `context.registerCommand(command, permission)` とサーバーの権限システムを使用します。
