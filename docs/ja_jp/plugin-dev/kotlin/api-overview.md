# Kotlin API 概要

[プラグインワールド](https://github.com/Pumpkin-MC/Pumpkin/blob/60b808ec89e05911c7b33aa3f58f78459105bf30/crates/pumpkin-plugin-wit/v0.1/plugin.wit)は、プラグインとサーバー間の呼び出しを定義します。[WIT ソースディレクトリ](https://github.com/Pumpkin-MC/Pumpkin/tree/60b808ec89e05911c7b33aa3f58f78459105bf30/crates/pumpkin-plugin-wit/v0.1)にはインターフェース定義が含まれています。

| 方向 | Kotlin API | プラグインコード |
| --- | --- | --- |
| エクスポート: サーバーからプラグインへの呼び出し | `PumpkinPlugin` コールバックと `PluginMetadata` | `PumpkinPlugin` を継承し、`pumpkin.pluginClass` を設定し、必要なコールバックをオーバーライドします。 |
| インポート: プラグインからサーバーへの呼び出し | `pumpkin.*` 配下の生成型（`Context.Context`、`Inventory.Inventory`、`World.World` など） | 生成されたバインディングを直接呼び出します。 |

[コールバックリファレンス](./callbacks)はエクスポートを Kotlin メソッドに対応付けます。[インターフェース一覧](./interfaces)は生成された名前空間を一覧表示します。

## コールバックの登録

Gradle プラグインは `pumpkin.pluginClass` を使用して `PumpkinPlugin` サブクラスをインスタンス化します。API はライフサイクル呼び出しやメタデータ呼び出しを含む WIT エクスポートを実装しています。

`events`、`commands`、`tasks`、`ipc`、`aiGoals`、`chunkGenerators` を使用してコールバックを登録します。API はハンドラー ID を割り当て、呼び出しをディスパッチします。`events.listen(...)` は `unregister()` を持つ `EventSubscription` を返し、タスクメソッドは `cancel()` を持つ `ScheduledTask` を返します。

直接 WIT を扱うために `PumpkinPlugin` メソッドをオーバーライドすることもできます。`inventory.getItem(slot)` などの生成リソース呼び出しにコールバック登録は不要です。

## 生成されたバインディング

Kotlin ヘルパーはコールバックを管理し、生成されたバインディングはサーバーデータを運びます。たとえば、`Event.Event` はイベントのバリアント、`Command.ConsumedArgs` は解析済みの引数、`Inventory.Inventory` はスロットを操作し、`World.ChunkBuffer` は生成リソースです。

API バージョンが同梱の WIT バインディングを決定します。プラグインとサーバーは互換性のある WIT 契約を使用する必要があります。バインディング内の操作が古いサーバーに存在しない場合があります。IDE の補完では、選択したリリースに含まれるメンバーが表示されます。
