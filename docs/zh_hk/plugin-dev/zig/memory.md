# 句柄與記憶體

回調會從插件 API 接收字符串、列表、記錄和句柄。句柄引用存在於伺服器中的物件，例如 `Player`、`World` 或 `ItemStack`。所有這些都會在回調返回時自動清理，因此插件不會意外洩漏記憶體或句柄。

## 物件的生命週期

請把回調結束視為可以使用其資料的最晚時間點。如果你轉移了所有權，句柄可能會更早失效。這些資料包括事件資料、指令參數、API 調用的返回值、`player.getName()` 這類字符串、`server.getAllPlayers()` 這類切片以及句柄。

在回調內部，你可以自由使用所有這些內容。不能做的是把它儲存在全域變數中並在之後的回調中使用，因為到那時記憶體已經被重複使用，句柄也已被釋放。

## 為稍後使用而儲存玩家

如果你用 `ev.player.keep()` 保留了原始的 `ev.player`，SDK 會使用一個全新的句柄來寫回事件。完成對保留玩家的使用後，請調用 `deinit()`。事件中的其他句柄仍會轉移給 Pumpkin。對於延遲訊息，請按 UUID 查找玩家，以防玩家已經斷開連線。

<!-- #region example -->
```zig
var host_id: ?pumpkin.uuid.Uuid = null;

fn onJoin(_: pumpkin.Server, ev: *pumpkin.EventData(.player_join)) void {
    if (host_id == null) host_id = ev.player.getId();
}

fn notify(server: pumpkin.Server) void {
    const id = host_id orelse return;
    const player = server.getPlayerByUuid(id) orelse return;
    player.sendSystemMessage(pumpkin.msg.plain("Ready"), false);
}
```
<!-- #endregion example -->

有些函數會取得傳入句柄的所有權，例如 `player.openGui(gui)`。它們的文件會註明「Consumes」，調用後不應再使用或釋放該句柄。

## 保留資料

來自 API 的字符串和切片位於記憶體 arena 中，每次回調後都會重置。若要保留其中一個，請將其複製到生命週期超過回調的記憶體中。`pumpkin.abi.heap` 就是用於此目的的分配器：

```zig
var last_message: ?[]const u8 = null;

fn onChat(_: pumpkin.Server, ev: *pumpkin.EventData(.player_chat)) void {
    const copy = pumpkin.abi.heap.dupe(u8, ev.message) catch return;
    if (last_message) |old| pumpkin.abi.heap.free(old);
    last_message = copy;
}
```

對於只在回調期間需要的記憶體，請使用 `pumpkin.abi.arena()`。回調返回時，它會與其他所有內容一起重置，因此無需自行釋放。

## API 調用期間的回調

API 調用可能在返回前執行插件的另一個回調。例如，`player.openGui` 會先關閉玩家目前開啟的畫面，這會在 `openGui` 仍在執行時觸發 `inventory_close`。

發生這種情況時，記憶體和句柄仍能保持正確，因為內部回調只會清理它自己接收的內容。但你自己的狀態可能在調用期間發生變化。如果你的某個回調可能在這期間修改你自己的映射或列表，就不要在 API 調用前後一直持有指向該映射或列表內部的指標。

## 輔助函數中的所有權

即使你擁有一個玩家句柄，`player.getName()` 返回的文字也來自當前回調的 arena。如果需要稍後使用，請單獨複製該字符串。把句柄複製到另一個 Zig 變數也不會複製底層伺服器物件。

| 值 | 需要注意的生命週期 |
| --- | --- |
| 任務或回調資料中的 UUID 或整數 | 按值複製。 |
| 任務資料中的切片 | 只複製其指標和長度；其內容必須比任務存活更久。 |
| 選單圖示、提示標籤和訊息片段 | 同步消耗或構建；棧上數組必須在開啟調用返回前保持有效。 |
| `menu.items(player)` | 由選單擁有；在其 `on_close` 回調期間可用。 |
| `config.value` 中的字符串和切片 | 直到安裝另一個解析值或執行 `deinit`，即使載入後寫入預設值失敗也是如此。 |
| `store.allocator(entry)` 分配的記憶體 | 直到該條目被移除或驅逐。在每個回調中重新查找其條目。 |
| HTTP 回應體和通訊端回調資料 | 保留前複製到自有記憶體中。 |

對於需要持久化的選單或提示流程，請儲存 UUID 和應用程式資料，而不是回調句柄。新選單可能在 `menu.open` 返回前調用上一個選單的關閉處理函數，因此只應在開啟新選單後記錄它代表哪個頁面。[倉庫示例](./menus#a-vault-with-pages)採用了這一順序。

插件堆不會在回調後自動重置。所有者使用完畢後，請釋放你分配的記憶體；臨時工作使用 `abi.arena()`，屬於儲存條目的字符串則使用該儲存的分配器。將句柄傳給文件註明會消耗它的 API 後，絕不要再反初始化該句柄。

## 獨立擁有的句柄與掛起的任務

對於獨立擁有的句柄（例如 `ctx.getServer()`），`keep()` 會將其從自動清理中移除。完成後請配以 `deinit()`，如 [TCP 監聽器](./networking#a-tcp-server)所示。這不能延長主機借出的生命週期，也不能複製已消耗的資源。請使用傳入每次任務調用的伺服器。

[非同步任務](./async)會在其自身的後續回調之間保留其 arena。獨立的任務會開始全新的生命週期。絕不要把來自事件的 pending 操作傳給之後的任務。請在任務內部啟動它，並只向 `tasks.then` 傳遞一次。
