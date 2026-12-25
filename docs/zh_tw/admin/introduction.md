# 管理員概述

歡迎來到面向 Pumpkin 伺服器管理員的**管理員指南**。Pumpkin 是一款使用 Rust 編寫的高效能、多執行緒 Minecraft 伺服器，旨在以極低的資源消耗支援海量併發玩家。

---

## 伺服器管理員核心特性

- **極致多執行緒**：專為現代多核處理器從底層設計打造。
- **WASM 插件架構**：安全、沙箱化的插件執行環境，支援使用 Rust、Java、Python、Kotlin、C#、Go、C、D、Zig 或 TypeScript 開發，無 JVM 開銷。
- **原生跨代理支援**：開箱即用支援 Velocity、BungeeCord 及現代代理轉發。
- **基於 TOML 的設定**：清晰、人類可讀的設定檔案，位於 `pumpkin.toml` 及各特定功能的 TOML 設定檔案中。

---

## 管理員指南與主題

探索以下管理指南：

- [從 Bukkit / Paper / Spigot 伺服器遷移](./migrating-from-bukkit) — 伺服器管理、插件、世界儲存和效能方面的核心差異。
- [啟動選項與世界轉換](./startup-options) — 啟動旗標、世界格式轉換、自動世界升級與崩潰報告。
- [服主與託管服務商指南](./server-hosters) — 為 Pumpkin 適配託管面板、容器、連接埠分配及生命週期鉤子。
- [將 Pumpkin 作為 systemd 服務執行](./systemd-service) — 適用於 Linux 伺服器的安全強化單元檔案：開機自動啟動、乾淨的 `SIGTERM` 關閉、自動重新啟動、記憶體上限和 `journalctl` 日誌記錄。
- [伺服器資料檔案](./data-files) — `data/` 中用於管理員、白名單、封禁和玩家檔案快取的 JSON 檔案。
- [伺服器設定](../config/introduction) — `pumpkin.toml` 設定的詳細分解說明。
- [代理設定](../config/proxy) — 設定 BungeeCord 與 Velocity 玩家轉發。
- [指令與權限](../config/commands) — 管理遊戲內管理員指令與權限。
- [身分驗證](../config/authentication) — 正版線上模式與離線模式以及 Yggdrasil 設定。
- [故障排除與常見問題](../troubleshooting/common_issues) — 解決埠綁定、記憶體以及插件載入問題。
