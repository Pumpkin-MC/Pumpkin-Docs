<script setup>
import ZigRuntime from '../../../.vitepress/components/ZigRuntime.vue'
</script>

# 插件如何運作

## Pumpkin 使用 Preview 3，為何還需要 Preview 1 轉接器？ {#adapter}

假設你已經有用 Zig 寫好、從檔案讀取重生點清單的程式碼。用 Zig 0.17.1 編譯到 `wasm32-wasi` 時，標準函式庫可能會要求 `wasi_snapshot_preview1` 的 `fd_read`。Pumpkin 透過 WASI Preview 3 為 API v0.2 插件提供檔案存取。僅更改編譯目標無法解析這個匯入。

為了讓你能沿用既有程式碼並且只發布一個 `.wasm` 檔案，我們將轉接器放進插件。編譯時，`addPlugin` 使用 [zig-wasi-p3](https://github.com/MegalithOfficial/zig-wasi-p3) 將 Preview 1 的匯入連接至一個小型 WAT 模組。其 Zig 實作會找到檔案描述元對應的 P3 資源，並從其串流讀取內容。伺服器只需提供 P3 檔案系統介面。

<ZigRuntime diagram="build" standard="Zig 標準函式庫" direct="非同步讀取" />

轉接器會讓呼叫保持同步。`fd_read` 會等待讀取完成。若希望 Pumpkin 在檔案載入期間處理其他事件，可在排定的任務中搭配 `tasks.then` 發起一個 [`pumpkin.files.readAsync` 請求](./files)。這條路徑直接使用 P3 串流。`player.hasPermission` 等遊戲呼叫使用 Pumpkin 自己的 WIT 介面，絕不會經過 Preview 1 轉接器。

### 伺服器能看到什麼？

```sh
wasm-tools component wit zig-out/my-zig-plugin.wasm
```

在你實際部署的檔案上執行它。尋找 `pumpkin:plugin/…@0.2.0` 和 `wasi:…@0.3.0`。確切的匯入取決於你使用的程式碼。在核心模組內看到 `wasi_snapshot_preview1` 是正常的。如果該指令無法讀取元件，請檢查你複製的是否為 `addPlugin` 的輸出。直接執行 `zig build-exe` 會跳過封裝。

## 何時執行回調？ {#task}

這個伺服器有多少種附魔？插件載入一個遊戲刻後，Pumpkin 會執行一個名為 `inspect` 的排程函數。它要求取得附魔 ID 清單，並使用 `tasks.then` 註冊 `report`。第二個函數會印出 Minecraft 版本和 ID 數量。兩個名稱都來自[範例程式碼](./async)。

<ZigRuntime diagram="task" />

若 `inspect` 返回時清單已就緒，SDK 可以在同一 tick 內執行 `report`。否則 SDK 會返回 `WAIT`，並告訴 Pumpkin 要監看哪些句柄。當清單到達時，Pumpkin 會再次呼叫 SDK。SDK 會還原任務的暫存記憶體，並將 ID 和已儲存的版本字串傳給 `report`。此時 `inspect` 堆疊上的區域變數已經不存在。

## `.blocking` {#events}

現在考慮一個玩家正在挖掘鑽石礦。在 [`.block_break` 處理函數](./events)中，設定 `ev.cancelled = true` 可讓方塊留在原位，或設定 `ev.should_drop = false` 讓方塊被破壞但不掉落物品。預設情況下，處理函數返回時 SDK 會寫回整個記錄，即使沒有任何變更。設定 `.blocking = false` 會略過這一步。安排在下一個 tick 的任務已經太遲，無法阻止破壞，而且 `ev` 指標已經失效。

## `onUnload` {#unload}

宣告的指令和事件會在 `onLoad` 之前註冊。關閉時，你的 `onUnload` 會最先執行。接著 SDK 會清理 HTTP、關閉網絡資源、刷新儲存並取消輔助任務。在 `onUnload` 中安排的延遲儲存可能永遠不會執行。如果你需要報告寫入失敗，請在那裡呼叫 [`save(key)`](./player-data) 並處理其錯誤。

要追蹤 SDK 中的呼叫，可以從這裡開始。

[`addPlugin`](https://github.com/Pumpkin-MC/pumpkin-api-zig/blob/v0.3.0/build.zig) · [`register`](https://github.com/Pumpkin-MC/pumpkin-api-zig/blob/v0.3.0/src/pumpkin.zig) · [`tasks.zig`](https://github.com/Pumpkin-MC/pumpkin-api-zig/blob/v0.3.0/src/api/tasks.zig) · [`preview1.zig`](https://github.com/MegalithOfficial/zig-wasi-p3/blob/d58e98a14e5da1e9797aed5690735281335b8aaf/src/runtime/preview1.zig)
