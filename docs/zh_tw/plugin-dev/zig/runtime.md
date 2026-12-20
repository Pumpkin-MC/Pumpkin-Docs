<script setup>
import ZigRuntime from '../../../.vitepress/components/ZigRuntime.vue'
</script>

# 插件如何執行

## 為何 Pumpkin 使用 Preview 3 還需要 Preview 1 轉接器？ {#adapter}

假設你已經有會從檔案讀取重生點清單的 Zig 程式碼。用 Zig 0.17.1 將它編譯為 `wasm32-wasi` 時，標準函式庫可能會向 `wasi_snapshot_preview1` 要求 `fd_read`。Pumpkin 透過 WASI Preview 3 為 v0.2 插件提供檔案存取。僅變更目標並不會解析這個匯入。

我們將轉接器放進插件中，讓你得以保留那段程式碼並發布單一 `.wasm` 檔案。建置時，`addPlugin` 會使用 [zig-wasi-p3](https://github.com/MegalithOfficial/zig-wasi-p3) 將 Preview 1 的匯入連接到一個小型 WAT 模組。其 Zig 實作會為檔案描述元尋找對應的 P3 檔案資源，並從其串流讀取。伺服器只需要提供 P3 檔案系統介面。

<ZigRuntime diagram="build" standard="Zig 標準函式庫" direct="非同步讀取" />

轉接器會讓呼叫保持同步。`fd_read` 會等待讀取完成。如果你希望 Pumpkin 在檔案載入期間處理其他事件，請在已排程的任務中使用 `tasks.then` 發起 [`pumpkin.files.readAsync` 請求](./files)。這條路徑直接使用 P3 串流。`player.hasPermission` 等遊戲呼叫使用 Pumpkin 自己的 WIT 介面，絕不會經過 Preview 1 轉接器。

### 伺服器會看到什麼？

```sh
wasm-tools component wit zig-out/my-zig-plugin.wasm
```

請對你實際部署的檔案執行這個指令。尋找 `pumpkin:plugin/…@0.2.0` 與 `wasi:…@0.3.0`。實際的匯入取決於你使用的程式碼。在核心模組內看到 `wasi_snapshot_preview1` 是正常現象。如果這個指令無法讀取元件，請確認你複製的是 `addPlugin` 的輸出。直接執行 `zig build-exe` 會跳過封裝。

## 回呼何時執行？ {#task}

這個伺服器有多少種附魔？插件載入後的一個 tick，Pumpkin 會執行一個名為 `inspect` 的排程函式。它要求附魔 ID 清單，並使用 `tasks.then` 註冊 `report`。第二個函式會印出 Minecraft 版本與 ID 數量。這兩個名稱都來自[範例程式碼](./async)。

<ZigRuntime diagram="task" />

如果 `inspect` 返回時清單已經就緒，SDK 可以在同一個 tick 執行 `report`。否則它會返回 `WAIT`，並告訴 Pumpkin 要監看哪些控制代碼。當清單到達時，Pumpkin 會回呼 SDK。SDK 會還原任務的暫存記憶體，並將 ID 與儲存的版本字串傳給 `report`。此時 `inspect` 堆疊上的區域變數已經不存在。

## `.blocking` {#events}

現在考慮一名玩家正在挖掘鑽石礦。在 [`.block_break` 處理函式](./events)中，設定 `ev.cancelled = true` 可讓方塊留在原處，或設定 `ev.should_drop = false` 讓方塊被破壞但不掉落物品。預設情況下，即使沒有任何變更，SDK 仍會在處理函式返回時寫回整筆記錄。使用 `.blocking = false` 會略過這個步驟。安排在下一個 tick 的任務已經太晚，無法阻止方塊被破壞，而且 `ev` 指標已經失效。

## `onUnload` {#unload}

宣告的指令與事件會在 `onLoad` 之前註冊。關閉伺服器時，你的 `onUnload` 會最先執行。接著 SDK 會清理 HTTP、關閉網路資源、寫回儲存資料並取消輔助任務。在 `onUnload` 中排程的延遲儲存可能永遠不會執行。如果你需要回報寫入失敗，請在那裡呼叫 [`save(key)`](./player-data) 並處理其錯誤。

若要追蹤 SDK 中的呼叫，可以從這裡開始。

[`addPlugin`](https://github.com/Pumpkin-MC/pumpkin-api-zig/blob/v0.3.0/build.zig) · [`register`](https://github.com/Pumpkin-MC/pumpkin-api-zig/blob/v0.3.0/src/pumpkin.zig) · [`tasks.zig`](https://github.com/Pumpkin-MC/pumpkin-api-zig/blob/v0.3.0/src/api/tasks.zig) · [`preview1.zig`](https://github.com/MegalithOfficial/zig-wasi-p3/blob/d58e98a14e5da1e9797aed5690735281335b8aaf/src/runtime/preview1.zig)
