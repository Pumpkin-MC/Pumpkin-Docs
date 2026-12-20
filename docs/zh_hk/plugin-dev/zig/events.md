# 事件

伺服器會為遊戲中發生的大多數事情觸發事件：玩家加入、聊天、破壞方塊、死亡。插件可以監聽其中任何一個事件，查看事件、修改事件或取消事件。

## 監聽事件

事件列在 `pub const events` 中，左側是事件名稱，右側是處理函數：

<!-- #region example -->
```zig [src/main.zig]
const std = @import("std");
const pumpkin = @import("pumpkin");

const MyPlugin = struct {
    pub const metadata: pumpkin.Metadata = .{
        .name = "my-zig-plugin",
        .version = "0.1.0",
    };

    pub const events = .{
        .player_join = onJoin,
        .player_chat = onChat,
        .block_break = onBreak,
    };

    fn onJoin(_: pumpkin.Server, ev: *pumpkin.EventData(.player_join)) void {
        std.log.info("{s} joined", .{ev.player.getName()});
    }

    fn onChat(_: pumpkin.Server, ev: *pumpkin.EventData(.player_chat)) void {
        if (std.mem.find(u8, ev.message, "spoiler") != null) ev.cancelled = true;
    }

    fn onBreak(_: pumpkin.Server, ev: *pumpkin.EventData(.block_break)) void {
        ev.should_drop = false;
    }
};

comptime {
    pumpkin.register(MyPlugin);
}
```
<!-- #endregion example -->

每個處理函數接收伺服器和一個指向事件的指標。`pumpkin.EventData(.player_chat)` 是該事件資料的類型，因此編譯器知道它有哪些欄位，拼錯事件名稱就無法通過編譯。事件及其欄位會生成到 `pumpkin.event` 中，在 `pumpkin.EventData(.` 上使用程式碼補全是瀏覽它們的快捷方式。

## 修改和取消事件

預設情況下，SDK 會讀取本地的事件記錄，然後在你的處理函數返回時把整條記錄寫回。[非阻塞處理函數](./runtime#events)會跳過這一步。大多數事件都有 `cancelled` 欄位。設定它會阻止事件發生：上面的聊天訊息永遠不會被發送，被取消的方塊破壞會讓方塊留在原處。其他欄位的工作方式相同。上面的 `onBreak` 處理函數允許方塊被破壞，但阻止其掉落任何物品；`player_join` 有一個可以替換的 `join_message`。

## 優先順序和阻塞

可以透過將處理函數與 `pumpkin.EventOptions` 配對來為其指定選項：

```zig
pub const events = .{
    .player_chat = .{ onChat, pumpkin.EventOptions{ .priority = .high } },
    .player_join = .{ onJoin, pumpkin.EventOptions{ .blocking = false } },
};
```

`priority` 是 `.highest`、`.high`、`.normal`、`.low` 和 `.lowest` 之一，預設為 `.normal`。

`blocking` 決定伺服器是否等待處理函數。預設情況下會等待，這正是處理函數能夠修改或取消事件的原因。非阻塞處理函數不會讓伺服器等待，但它所做的任何更改都會被丟棄，因此只適合僅觀察事件的處理函數，例如記錄日誌或統計。

## 在執行階段註冊處理函數

`pub const events` 中的處理函數會在 `onLoad` 執行之前註冊。若要稍後註冊，或僅在某種條件下註冊，請使用插件上下文調用 `pumpkin.on`：

```zig
pub fn onLoad(ctx: pumpkin.Context) !void {
    pumpkin.on(ctx, .player_death, onDeath, .{});
}

fn onDeath(_: pumpkin.Server, ev: *pumpkin.EventData(.player_death)) void {
    std.log.info("{s} died", .{ev.player.getName()});
}
```

最後一個參數接受相同的 `EventOptions`。

`examples/hello.zig` 會監聽事件並修改加入訊息。

## 輔助函數使用的事件

除了宣告自己的事件外，還要在 `onLoad` 中初始化輔助函數：

```zig
pub fn onLoad(ctx: pumpkin.Context) !void {
    pumpkin.menu.listen(ctx);
    try pumpkin.prompt.listen(ctx, .{});
}
```

`menu.listen` 處理物品欄點選、選單關閉和玩家離開。`prompt.listen` 處理聊天和離開，並註冊可點選選項背後的指令。它們不會取代 `pub const events` 中的處理函數。請讓提示的聊天處理函數保持阻塞，這樣捕獲的答案才能在廣播之前被取消；非阻塞處理函數無法讓答案保持私密。

事件值仍具有[回調生命週期](./memory)。請複製需要保留的文字，並把玩家的 UUID 傳給[任務](./scheduling)，而不是儲存事件指標或其 `Player` 句柄。

## v0.2 中的事件資源

`events` 和 `pumpkin.on` 都使用借用的資源。SDK 會讀取類型化記錄、調用處理函數，並為阻塞式註冊寫回記錄。如果你用 `ev.player.keep()` 保留了原始的 `ev.player`，SDK 會使用一個全新的句柄來寫回事件。完成對保留玩家的使用後，請調用 `deinit()`。事件中的其他句柄仍會轉移給 Pumpkin。

對於延遲通知，請複製玩家的 UUID，並在新任務中使用 `server.getPlayerByUuid`。[遷移指南](./migration#saved-handles)展示了這兩個回調。在排程任何依賴這些修改的工作之前，請先完成事件修改。
