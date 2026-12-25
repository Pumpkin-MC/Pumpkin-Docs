# 啟動選項與世界轉換

Pumpkin 會從啟動時所在的工作目錄讀取設定與世界。以下選項在伺服器開始接受連線前控制啟動流程。

## 命令列選項 {#command-line-options}

```text
pumpkin [--init-settings] [--convert-world <format>]
```

- **`--init-settings`**（別名 `--initSettings`）：載入 `pumpkin.toml`；檔案不存在時以預設值建立，補齊其中缺少的欄位，然後結束而不啟動伺服器。
- **`--convert-world <format>`**：將 `default_level_name` 指定的世界轉換為 `<format>` 後結束。可用格式為 `pump`、`anvil`（也可使用 `mca`）與 `linear`。此命令會轉換所有維度的 `region/` 與 `entities/` 資料夾，並在成功轉換後刪除原始區域檔案。格式無效時會輸出錯誤並以狀態碼 1 結束。
- 未知參數會被忽略並輸出警告。不需要傳遞 JVM 參數或其他啟動器選項，它們不會影響伺服器。

> [!WARNING] 警告
> `--convert-world` 會就地重寫世界並刪除原始區域檔案。執行前請停止伺服器並備份世界。

## 自動世界升級 {#automatic-world-upgrade}

當世界中包含由受支援的舊版 Minecraft 資料版本（目前為 26.3）儲存的 `.pump` 區塊時，Pumpkin 會在啟動時偵測到它們，並在進行任何修改前詢問：

- `[1]` 備份並轉換（建議）——先將世界壓縮為世界資料夾旁名為 `<世界名稱>-backup-<版本>.zip` 的備份檔案
- `[2]` 不備份直接轉換
- `[3]` 取消並停止伺服器

此提示會從標準輸入讀取回答，因此請在互動式終端機中執行伺服器，或在容器中附加標準輸入。若標準輸入已關閉，Pumpkin 會輸出 `No answer on the console, start the server where you can type to choose` 並停止，不會修改世界。備份失敗也會停止轉換。

由更新版本或支援範圍之外的資料版本儲存的世界會被拒絕。請在載入到 Pumpkin 之前，使用官方 Minecraft 用戶端或匹配版本的原版伺服器將其升級至受支援的版本。版本詳情參見[從 Bukkit 遷移](./migrating-from-bukkit#world-data-storage)。

## 崩潰報告

當 Pumpkin 發生 panic 時，會在控制台輸出 panic 摘要，並將包含回溯、Pumpkin 版本、Minecraft 版本、Rust 版本與系統詳細資訊的完整報告寫入工作目錄下的 `crash-reports/crash-YYYY-MM-DD_HH.MM.SS.txt`。回報崩潰時請附上此檔案，並確保工作目錄可寫入。
