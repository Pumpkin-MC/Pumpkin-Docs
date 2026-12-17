# Kotlin API 概览

[插件的 WIT world](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/plugin.wit)定义了插件与服务器之间的调用。[WIT 源目录](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/tree/6b557513c0804135620e49335b9a092f40a90c58/v0.2)包含接口定义。

| 方向 | Kotlin API | 插件代码 |
| --- | --- | --- |
| 导出：服务器调用插件 | `PumpkinPlugin` 回调和 `PluginMetadata` | 继承 `PumpkinPlugin`，配置 `pumpkin.pluginClass`，并重写所需的回调。 |
| 导入：插件调用服务器 | `org.pumpkinmc.api.*` 下生成的类型，例如 `Context.Context`、`Inventory.Inventory` 和 `World.World` | 直接调用生成的绑定。 |

[回调参考](./callbacks) 列出了各个导出函数对应的 Kotlin 方法。你可以在 [接口对照表](./interfaces) 中查看產生的命名空间。

## 回调注册

Gradle 插件使用 `pumpkin.pluginClass` 实例化你的 `PumpkinPlugin` 子类。API 实现 WIT 导出，包括生命周期和元数据调用。

使用 `events`、`commands`、`tasks`、`ipc`、`aiGoals` 和 `worldGenerators` 注册回调。API 分配处理器 ID 并分发调用。`events.listen(...)` 返回带有 `close()` 的 `EventListener`；任务方法返回带有 `cancel()` 的 `ScheduledTask`。

如果要直接处理 WIT 调用，可以重写 `PumpkinPlugin` 的方法。调用 `inventory.getItem(slot)` 等自动產生的资源方法时，无需注册回调。

## 生成的绑定

Kotlin 辅助方法管理回调，生成的绑定则承载服务器数据。例如，`Event.Event` 是借用的事件资源，`Command.ConsumedArgs` 保存解析后的参数，`Inventory.Inventory` 用于操作槽位，`World.ChunkBuffer` 是生成区块时使用的资源。

Kotlin API 版本决定了插件使用的 WIT 绑定。插件和服务器的 WIT 接口必须兼容。旧版服务器可能缺少某些操作，你可以通过 IDE 的自动补全查看当前 API 版本提供的方法和属性。
