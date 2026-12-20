# 更新日誌

Zig 綁定和輔助函式的變更，按 `pumpkin-api-zig` 版本分組。這些版本獨立於 Pumpkin 伺服器的釋出版本。某個釋出版本所指明的插件 API 修訂仍必須與伺服器相符。

## 0.3.0

請使用為 `pumpkin:plugin@0.2.0` 建構的 Zig SDK 修訂版本，以及支援 WASI Preview 3 的伺服器。舊的 Zig 套件標籤 `v0.2.0` 面向 v0.1 API。[從 v0.1 遷移](./migration)說明如何檢查你的建構。

WIT [`6b55751`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/commit/6b557513c0804135620e49335b9a092f40a90c58) · Zig 0.17.1 · WASI 0.3.0

- [遷移事件標籤和廣播](./migration)，並為 Preview 3 重新建構。
- [發起相互獨立的呼叫](./async)，或在已排程任務中用 `tasks.then` 讓出執行權。
- 使用[有界非同步檔案](./files#async-files)和[由主機管理的 HTTP GET](./networking)。
- 在目標伺服器上檢查 [GameTest 回呼支援](./gametest)。

## 0.2.1

WIT [`182c4c8`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/commit/182c4c80546d3d4e342100a2f4bd10d2ea37aa95) · `pumpkin:plugin@0.1.0`

## 0.2.0

WIT：[pumpkin-plugin-wit@79cc4f0](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/commit/79cc4f05a7f47e5672169d3bef593855267ec5e2)。

### 新增輔助函式和範例

- [聊天提示](./prompts)：提出問題、解析數字答案、重試驗證，並提供可點選或可鍵入的選項。會話支援取消、替換、超時、自訂文字和匹配、捕獲過濾器以及可設定的選項指令。
- [選單](./menus)：將箱子類選單中的欄位標記為 `free`，放入現有的 `stacks`，並透過 `menu.items` 讀取內容，包括在 `on_close` 期間讀取。
- [倉庫](./menus#a-vault-with-pages)：帶頁面選擇的個人儲存，提供已佔用欄位指示、`/vault <page>`，容量可設定為 1 至 45 頁。降低容量後，較高頁面上已佔用的欄位仍可存取。
- 選單範例新增 `/trash`，治療範例現在接受傳送者單獨使用 `/heal`。

### 對輔助函式的更多控制

- [指令](./commands)：透過 `cmd.bad_argument` 替換型別化引數錯誤，透過 `cmd.failWith` 傳回帶樣式的失敗訊息，並透過 `register_permission` 跳過自動權限註冊。
- [物品](./items)：設定預設斜體、選擇修飾符 ID、讀寫顯式資料命名空間，並使用 `item.room` 檢查物品欄容量。將其用於交易前，請先閱讀文件中關於副手的限制。
- [設定](./files)：獨立於檔名選擇 TOML 或 JSON，控制檔案建立和缺失設定的重寫，抑制未知鍵警告，並限制檔案讀取大小。TOML 寫入器支援陣列中的結構體和元組。
- [玩家資料](./player-data)：選擇 JSON 佈局、TOML 或自訂編解碼器；設定鍵驗證、閒置驅逐和讀取大小限制。變更格式不會遷移現有檔案。
- [網路](./networking)：為傳出連線和已接受的連線設定 TCP 接收緩衝區，並透過 `http.ca_file` 選擇 HTTPS 憑證包。`/nettest` 新增了對自訂緩衝區和超長行的覆蓋。

### 修復

- TOML 序列化不再在陣列中的結構體或元組上失敗。
- 執行階段產生的彩色按鈕現在會為其名稱保留各自獨立的後備儲存。

## 0.1.1

WIT：[pumpkin-plugin-wit@75f96e9](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/commit/75f96e9475c44295f346e87531e7508f40057622)。

修正了插件宣告三個或更多事件時發生的編譯期分支配額失敗。[比較 0.1.0 和 0.1.1](https://github.com/Pumpkin-MC/pumpkin-api-zig/compare/v0.1.0...v0.1.1)。

## 0.1.0

WIT：[pumpkin-plugin-wit@75f96e9](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/commit/75f96e9475c44295f346e87531e7508f40057622)。

適用於 Zig 0.16.0 的初始版本，可將插件建構為 WebAssembly 元件：

- 產生的插件 API 和 `wasi:sockets` 綁定，包含規範 ABI 執行階段和回呼資源管理。
- 用於插件建構的 `addPlugin` 和 `target`，支援額外的 Zig 匯入及相容 WASI 的 C 依賴。
- 事件註冊、宣告式指令樹和帶樣式的文字輔助函式。
- 鎖定的物品欄選單，以及用於建構、編輯、給予和收取物品堆疊的物品輔助函式。
- 支援複製資料和取消追蹤的延遲任務與重複任務。
- TOML 和 JSON 設定、按玩家劃分的檔案儲存、HTTP/HTTPS 以及 TCP/UDP 網路。
- 範例插件、用於伺服器端網路檢查的 `/nettest`，以及自動化建構和釋出工作流程。

請參閱 [0.1.0](https://github.com/Pumpkin-MC/pumpkin-api-zig/releases/tag/v0.1.0)、[0.1.1](https://github.com/Pumpkin-MC/pumpkin-api-zig/releases/tag/v0.1.1) 和 [0.2.0](https://github.com/Pumpkin-MC/pumpkin-api-zig/releases/tag/v0.2.0) 釋出頁面，瞭解其建構產物和插件 API 修訂。
