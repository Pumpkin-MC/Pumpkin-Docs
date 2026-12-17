# 遷移概述與架構

為 **Bukkit / Spigot / Paper** 開發插件時，你主要使用 Java 的物件導向模型。遷移到 Pumpkin 後，你可以用多種語言編寫插件，再將其編譯成 **WebAssembly（Wasm）** 元件。

本系列範例適用於 Pumpkin 0.3 和 `pumpkin:plugin@0.2.0`。請按照 [Rust](../rust/creating-project)、[Python](../python/quick-start) 或 [Kotlin](../kotlin/quick-start) 指南設定開發環境。

---

下表對比了 Bukkit/Paper 和 Pumpkin 在插件開發上的主要區別：

| 概念 | Bukkit / Spigot / Paper | Pumpkin |
| :--- | :--- | :--- |
| **語言支援** | Java / Kotlin / Scala（JVM） | Rust, Python, Kotlin, C, TypeScript, Zig |
| **二進位輸出** | `.jar` Java 歸檔檔案 | `.wasm` WebAssembly 元件 |
| **插件描述符** | `plugin.yml` 檔案 | 以程式設計方式定義的 `PluginMetadata` 結構 |
| **生命週期鉤子** | `onEnable()` / `onDisable()` | `async fn on_load(&self, context: Context)` / `async fn on_unload(&self, context: Context)` (Rust) |
| **安全性與隔離** | 不受限制的 JVM 反射 | 沙箱化 Wasm 能力模型 |
| **併發** | 單執行緒 tick 迴圈（`BukkitScheduler`） | 非同步 WIT 回撥和排程任務 |

---

## 詳細遷移主題

根據要遷移的功能，選擇相應的指南：

- [遷移指令](./commands)——從 `getCommand().setExecutor()` 和 `plugin.yml` 過渡到 Brigadier 指令樹。
- [遷移事件](./events)——用 Pumpkin 的阻塞與非阻塞事件系統替換 `@EventHandler` 和 `Listener` 介面。
- [遷移物品欄與 GUI](./inventories)——從 `Bukkit.createInventory()` 遷移到 Pumpkin 容器和視窗處理器。
- [遷移設定與資料](./configuration)——用原生 TOML、JSON 或自訂儲存替換 `getConfig()` / `config.yml`。
