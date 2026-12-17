<script setup>
import ZigRuntime from '../../../.vitepress/components/ZigRuntime.vue'
</script>

# 插件如何運作

## Pumpkin 使用 Preview 3，為何還需要 Preview 1 轉接器？ {#adapter}

假設你已經用 Zig 寫好從檔案讀取重生點的程式碼。用 Zig 0.17.1 編譯到 `wasm32-wasi` 時，標準函式庫可能會要求 `wasi_snapshot_preview1` 的 `fd_read`。Pumpkin 透過 WASI Preview 3 為 API v0.2 插件提供檔案存取。僅選擇編譯目標無法解析這個匯入。

為了讓你能沿用既有程式碼並且只安裝一個 `.wasm` 檔案，我們將轉接器放進插件。建置時，`addPlugin` 使用 [zig-wasi-p3](https://github.com/MegalithOfficial/zig-wasi-p3) 將 Preview 1 的匯入連接至一個小型 WAT 模組。背後的 Zig 程式碼會找到檔案描述元對應的 P3 資源，從其串流讀取內容。伺服器只需提供 P3 檔案系統介面。

<ZigRuntime diagram="build" standard="Zig 標準函式庫" direct="非同步讀取" />

`fd_read` 仍會等待這次讀取完成。若希望 Pumpkin 在此期間處理其他事件，可在排定的任務中把 [`pumpkin.files.readAsync`](./files) 交給 `tasks.then`。這條路徑直接使用 P3 串流。`player.hasPermission` 等遊戲呼叫使用 Pumpkin 自己的 WIT 介面，無需經過轉接器。

### 伺服器能看到哪些介面？

```sh
wasm-tools component wit zig-out/my-zig-plugin.wasm
```

請對實際部署的檔案執行這條指令，檢查是否能看到 `pumpkin:plugin/…@0.2.0` 和 `wasi:…@0.3.0`。具體的匯入取決於你使用的程式碼。在核心模組中看到 `wasi_snapshot_preview1` 很正常。如果指令無法讀取元件，請確認複製的是 `addPlugin` 的輸出。單獨執行 `zig build-exe` 會跳過打包步驟。

## 何時執行回呼？ {#task}

伺服器有多少種附魔？插件載入一個遊戲刻後，Pumpkin 會呼叫排定的 `inspect`。它要求取得附魔 ID 清單，並用 `tasks.then` 註冊 `report`。後一個函式會將 Minecraft 版本和 ID 數量寫入記錄。兩個函式都可以在[範例](./async)中找到。

<ZigRuntime diagram="task" />

若 `inspect` 傳回時清單已就緒，SDK 可以在同一刻執行 `report`。否則 SDK 會傳回 `WAIT` 和需要監聽的控制代碼集合。清單送達後，Pumpkin 再次呼叫 SDK。SDK 還原任務的暫存記憶體，將 ID 和儲存的版本字串傳給 `report`。此時 `inspect` 的區域變數已失效。

## `.blocking` {#events}

玩家正在挖掘鑽石礦。在 [`.block_break` 處理函式](./events)中設定 `ev.cancelled = true` 會保留方塊。設定 `ev.should_drop = false` 則會讓方塊被破壞但不掉落物品。預設情況下，處理函式傳回時 SDK 會寫回所有欄位，即使沒有任何變更。`.blocking = false` 會略過這一步。到了下一刻，`ev` 已失效，也來不及阻止方塊被破壞。

## `onUnload` {#unload}

宣告的指令和事件會在 `onLoad` 之前註冊。卸載時先執行你的 `onUnload`，隨後 SDK 清理 HTTP 資源、關閉網路連線、將快取的資料寫入磁碟，再取消輔助函式建立的任務。在 `onUnload` 中安排的延遲儲存可能永遠不會執行。如果需要報告寫入失敗，請直接在此處呼叫 [`save(key)`](./player-data) 並處理錯誤。

可從以下檔案查看實作。

[`addPlugin`](https://github.com/Pumpkin-MC/pumpkin-api-zig/blob/v0.3.0/build.zig) · [`register`](https://github.com/Pumpkin-MC/pumpkin-api-zig/blob/v0.3.0/src/pumpkin.zig) · [`tasks.zig`](https://github.com/Pumpkin-MC/pumpkin-api-zig/blob/v0.3.0/src/api/tasks.zig) · [`preview1.zig`](https://github.com/MegalithOfficial/zig-wasi-p3/blob/d58e98a14e5da1e9797aed5690735281335b8aaf/src/runtime/preview1.zig)
