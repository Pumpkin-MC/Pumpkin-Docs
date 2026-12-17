# 迁移概述与架构

为 **Bukkit / Spigot / Paper** 开发插件时，你主要使用 Java 的面向对象模型。迁移到 Pumpkin 后，你可以用多种语言编写插件，再将其编译成 **WebAssembly（Wasm）** 组件。

本系列示例适用于 Pumpkin 0.3 和 `pumpkin:plugin@0.2.0`。请按照 [Rust](../rust/creating-project)、[Python](../python/quick-start) 或 [Kotlin](../kotlin/quick-start) 指南配置开发环境。

---

下表对比了 Bukkit/Paper 和 Pumpkin 在插件开发上的主要区别：

| 概念 | Bukkit / Spigot / Paper | Pumpkin |
| :--- | :--- | :--- |
| **语言支持** | Java / Kotlin / Scala（JVM） | Rust, Python, Kotlin, C, TypeScript, Zig |
| **二进制输出** | `.jar` Java 归档文件 | `.wasm` WebAssembly 组件 |
| **插件描述符** | `plugin.yml` 文件 | 以编程方式定义的 `PluginMetadata` 结构体 |
| **生命周期钩子** | `onEnable()` / `onDisable()` | `async fn on_load(&self, context: Context)` / `async fn on_unload(&self, context: Context)` (Rust) |
| **安全性与隔离** | 不受限制的 JVM 反射 | 沙箱化 Wasm 能力模型 |
| **并发** | 单线程 tick 循环（`BukkitScheduler`） | 异步 WIT 回调和调度任务 |

---

## 详细迁移主题

根据要迁移的功能，选择相应的指南：

- [迁移命令](./commands)——从 `getCommand().setExecutor()` 和 `plugin.yml` 过渡到 Brigadier 命令树。
- [迁移事件](./events)——用 Pumpkin 的阻塞与非阻塞事件系统替换 `@EventHandler` 和 `Listener` 接口。
- [迁移物品栏与 GUI](./inventories)——从 `Bukkit.createInventory()` 迁移到 Pumpkin 容器和窗口处理器。
- [迁移配置与数据](./configuration)——用原生 TOML、JSON 或自定义存储替换 `getConfig()` / `config.yml`。
