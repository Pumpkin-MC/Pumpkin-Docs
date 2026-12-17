# 管理員概述

Pumpkin 是用 Rust 編寫的多執行緒 Minecraft 伺服器，目標是降低資源消耗，讓更多玩家同時上線。

---

## 伺服器管理員核心特性

- **多執行緒**：Pumpkin 將工作分配給多個 CPU 核心。
- **Wasm 插件**：用 Rust、Python、Kotlin、C#、Go 或 C 編寫的插件在沙箱中執行，無需 JVM。
- **原生代理支援**：Pumpkin 支援 Velocity、BungeeCord 和現代代理轉發。
- **TOML 設定**：在 `pumpkin.toml` 和各功能對應的 TOML 檔案中修改伺服器設定。

---

## 管理員指南與主題

依照你要完成的工作選擇指南。

- [從 Bukkit / Paper / Spigot 伺服器遷移](./migrating-from-bukkit) — 伺服器管理、插件、世界儲存和效能方面的核心差異。
- [服主與託管服務商指南](./server-hosters) — 為 Pumpkin 適配託管面板、容器、連接埠分配及生命週期鉤子。
- [伺服器設定](../config/introduction) — 瞭解 `pumpkin.toml` 中各設定項目的作用。
- [代理設定](../config/proxy) — 設定 BungeeCord 與 Velocity 玩家轉發。
- [指令與權限](../config/commands) — 管理遊戲內管理員指令與權限。
- [身分驗證](../config/authentication) — 設定線上模式、離線模式和 Yggdrasil。
- [故障排除與常見問題](../troubleshooting/common_issues) — 解決埠綁定、記憶體以及插件載入問題。
