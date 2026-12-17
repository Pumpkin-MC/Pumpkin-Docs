# Kotlin API 概覽

[插件的 WIT world](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/blob/6b557513c0804135620e49335b9a092f40a90c58/v0.2/plugin.wit)定義了插件與伺服器之間的呼叫。[WIT 原始碼目錄](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/tree/6b557513c0804135620e49335b9a092f40a90c58/v0.2)包含介面定義。

| 方向 | Kotlin API | 插件程式碼 |
| --- | --- | --- |
| 匯出：伺服器呼叫插件 | `PumpkinPlugin` 回呼和 `PluginMetadata` | 繼承 `PumpkinPlugin`，設定 `pumpkin.pluginClass`，並重寫所需的回呼。 |
| 匯入：插件呼叫伺服器 | `org.pumpkinmc.api.*` 下生成的型別，例如 `Context.Context`、`Inventory.Inventory` 和 `World.World` | 直接呼叫生成的綁定。 |

[回呼參考](./callbacks) 列出了各個匯出函式對應的 Kotlin 方法。你可以在 [介面對照表](./interfaces) 中檢視產生的命名空間。

## 回呼註冊

Gradle 插件使用 `pumpkin.pluginClass` 實例化你的 `PumpkinPlugin` 子類。API 實現 WIT 匯出，包括生命週期和元資料呼叫。

使用 `events`、`commands`、`tasks`、`ipc`、`aiGoals` 和 `worldGenerators` 註冊回呼。API 分配處理器 ID 並分發呼叫。`events.listen(...)` 返回帶有 `close()` 的 `EventListener`；任務方法返回帶有 `cancel()` 的 `ScheduledTask`。

如果要直接處理 WIT 呼叫，可以重寫 `PumpkinPlugin` 的方法。呼叫 `inventory.getItem(slot)` 等自動產生的資源方法時，不必註冊回呼。

## 生成的綁定

Kotlin 輔助方法管理回呼，生成的綁定則承載伺服器資料。例如，`Event.Event` 是借用的事件資源，`Command.ConsumedArgs` 儲存解析後的引數，`Inventory.Inventory` 用於操作欄位，`World.ChunkBuffer` 是生成區塊時使用的資源。

Kotlin API 版本決定了插件使用的 WIT 綁定。插件和伺服器的 WIT 介面必須相容。舊版伺服器可能缺少某些操作，你可以透過 IDE 的自動補全檢視目前的 API 版本提供的方法和屬性。
