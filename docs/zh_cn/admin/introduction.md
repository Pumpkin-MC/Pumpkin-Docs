# 管理员概述

Pumpkin 是用 Rust 编写的多线程 Minecraft 服务器，旨在降低资源消耗，让更多玩家同时在线。

---

## 服务器管理员核心特性

- **多线程**：Pumpkin 将任务分配给多个 CPU 核心。
- **Wasm 插件**：用 Rust、Python、Kotlin、C#、Go 或 C 编写的插件在沙箱中运行，无需 JVM。
- **原生代理支持**：Pumpkin 支持 Velocity、BungeeCord 和现代代理转发。
- **TOML 配置**：在 `pumpkin.toml` 和各功能对应的 TOML 文件中修改服务器设置。

---

## 管理员指南与主题

根据你要完成的任务选择指南。

- [从 Bukkit / Paper / Spigot 服务器迁移](./migrating-from-bukkit) — 服务器管理、插件、世界存储和性能方面的核心差异。
- [服主与托管服务商指南](./server-hosters) — 为 Pumpkin 适配托管面板、容器、端口分配及生命周期钩子。
- [服务器配置](../config/introduction) — 了解 `pumpkin.toml` 中各配置项的作用。
- [代理设置](../config/proxy) — 配置 BungeeCord 与 Velocity 玩家转发。
- [命令与权限](../config/commands) — 管理游戏内管理员命令与权限。
- [身份验证](../config/authentication) — 配置在线模式、离线模式和 Yggdrasil。
- [故障排除与常见问题](../troubleshooting/common_issues) — 解决端口绑定、内存以及插件加载问题。
