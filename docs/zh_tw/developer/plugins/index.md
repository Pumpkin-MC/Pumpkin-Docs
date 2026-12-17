# 插件引擎架構

Pumpkin 的插件引擎採用模組化設計，支援多種執行環境，讓不同語言編寫的插件能安全、高效地協同工作。

Pumpkin 0.3 的 Wasm 元件和原生 WIT 動態庫使用 `pumpkin:plugin@0.2.0` 介面。插件管理器還保留了對原生 Rust ABI 插件的相容支援。

---

## 架構概覽

### 架構組成

| 子系統 | 主要 Crate | 職責 |
| :--- | :--- | :--- |
| **插件管理器** | `crates/pumpkin-core/src/plugin` | 生命週期編排（載入、啟用、停用）、事件分派和載入器註冊 |
| **原生載入器** | `crates/pumpkin-wasm-host/src/lib.rs` | 直接載入動態程式庫（`.so`、`.dll`、`.dylib`），用於零開銷 Rust 擴充 |
| **Wasm 載入器** | `crates/pumpkin-wasm-host/src` | 透過 Wasmtime 在沙箱中執行由 Rust、Python、C、Kotlin、Zig 或 TypeScript 編譯而成的元件 |
| **介面規範** | `crates/pumpkin-plugin-wit/v0.2` | 定義型別化函式、型別和主機匯入的 WebAssembly Interface Types（WIT） |
| **安全與驗證** | `crates/pumpkin-wasm-host/src/signature.rs` | 使用 Ed25519 公鑰依照 W3C wasmsign2 規範驗證數位簽章 |

---

## 雙執行模型

| 特性 | 原生插件 | WebAssembly（Wasmtime）插件 |
| :--- | :--- | :--- |
| **副檔名** | `.so`（Linux）、`.dll`（Windows）、`.dylib`（macOS） | `.wasm`（元件模型） |
| **語言** | Rust（動態編譯） | Rust、Python、C、Kotlin、Zig、TypeScript |
| **效能** | 原生 CPU 執行（零開銷） | JIT 編譯，接近原生速度 |
| **沙盒** | 無（在主機位址空間執行） | 記憶體隔離的沙盒執行 |
| **安全與簽名** | 作業系統級權限 | W3C Wasm-Sign 數位簽章驗證 |
| **熱卸載** | 受限（受作業系統共享程式庫約束） | 完全支援記憶體回收 |

---

## 事件生命週期與分派

插件主要透過事件與 Pumpkin 互動：

1. **事件分派**：
   - `let event = server.plugin_manager.fire_blocking(&server, event);`：在目前的執行緒上同步分派事件（例如取消玩家放置方塊或修改封包負載）。
   - 非同步事件執行在非阻塞 Tokio 任務上。
2. **可取消事件**：
   - 處理器可以設定 `event.cancelled = true`，以中止預設遊戲邏輯（例如取消玩家移動、互動或封包處理）。

---

## 插件引擎文件

深入瞭解 Pumpkin 插件系統的內部機制：

- **[新增插件載入器](/zh_tw/developer/plugins/loaders)**：為新的指令碼語言和執行階段實現 `PluginLoader` trait 的分步指南。
- **[Wasm 簽名與驗證](/zh_tw/developer/plugins/wasm-signing)**：Ed25519 數位簽章、W3C `wasmsign2` 自訂節和市集授權驗證的詳細規範。

> [!NOTE] 說明
> 如果你希望開發第三方插件，而不是修改 Pumpkin 內部插件引擎，請查閱 **[插件開發指南](/zh_tw/plugin-dev/introduction)**。
