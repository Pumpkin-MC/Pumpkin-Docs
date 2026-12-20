# 從插件 API v0.1 遷移到 v0.2

如果插件只註冊了幾個命令，更新相依套件後先試著編譯。原來的 `player.hasPermission(...)` 仍然可用。監聽事件的插件通常要改兩個地方：事件註冊和處理函式的參數。

## 先確認你用的是哪個 v0.2

插件 API `pumpkin:plugin@0.2.0` 對應 Zig SDK `v0.3.0`。Zig 會自動下載 [zig-wasi-p3](https://github.com/MegalithOfficial/zig-wasi-p3)。

```bash
zig fetch --save "git+https://github.com/Pumpkin-MC/pumpkin-api-zig#v0.3.0"
```

打開 SDK 的 `src/bindings/plugin.wit`，找到 `package pumpkin:plugin@0.2.0;`。Zig 包的舊標籤 `v0.2.1` 仍然使用 API v0.1。插件自己的 `metadata.version` 可以保持不變。

這裡使用 Zig 0.17.1、`wasm-tools`、[WIT 6b55751](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/commit/6b557513c0804135620e49335b9a092f40a90c58) 和支持 WASI Preview 3 的伺服器。開發版即使包名相同，WIT 定義也可能不同。

## 替換相依套件

如果 SDK 和插件在同一父目錄下，只需替換 `build.zig.zon` 中 `.dependencies` 下的這一項。使用發布版時，按[快速入門](./quick-start)選擇對應的標籤。

```zig
.pumpkin_api_zig = .{ .path = "../pumpkin-api-zig" },
```

`pumpkin_api.addPlugin`、`pumpkin_api.target(b)` 和 `pumpkin.register` 保持不變。Zig 仍然以 `wasm32-wasi` 為目標。SDK 負責將標準函式庫的 Preview 1 呼叫轉到 Preview 3。只有自己打包元件的插件才需要移除舊的 Preview 2 轉接器。

## 事件名去掉了 `_event`

```diff
-pub const events = .{ .player_join_event = joined };
+pub const events = .{ .player_join = joined };

-fn joined(_: pumpkin.Server, ev: *pumpkin.EventData(.player_join_event)) void {
+fn joined(_: pumpkin.Server, ev: *pumpkin.EventData(.player_join)) void {
     std.log.info("{s} joined", .{ev.player.getName()});
 }
```

透過 `pumpkin.on` 註冊的事件也要改。原來直接引用 `PlayerJoinEventData` 的地方改用 `PlayerJoinEvent`。其他欄位可以在 `src/bindings/pumpkin/event.zig` 中查到。

## 哪個事件可以攔截玩家輸入的指令？

如果你原本在 `.player_command_send_event` 讀取 `ev.command` 或設定 `ev.cancelled`，請把註冊處與參數型別都改成 `.player_command_preprocess`。只刪掉 `_event` 會監聽到另一個事件。

```diff
-pub const events = .{ .player_command_send_event = intercept };
+pub const events = .{ .player_command_preprocess = intercept };

-fn intercept(_: pumpkin.Server, ev: *pumpkin.EventData(.player_command_send_event)) void {
+fn intercept(_: pumpkin.Server, ev: *pumpkin.EventData(.player_command_preprocess)) void {
     if (std.mem.eql(u8, ev.command, "oldspawn")) ev.cancelled = true;
 }
```

在測試伺服器依序輸入 `/oldspawn` 和 `/oldspawn home`。只有第一條會被取消。處理函式收到的指令不含一般開頭的斜線。

要隱藏指令提示，請在 `.player_command_send` 從 `ev.commands` 移除名稱。伺服器會忽略新增的名稱。玩家仍可手動輸入隱藏的指令，因此執行時仍要檢查權限。

### 伺服器何時收到修改？

預設的 `.blocking = true` 會讓 SDK 讀取紀錄，並在處理函式返回時立即寫回，即使沒有變更。只需記錄活動時可用 `.blocking = false` 略過寫回。稍後執行的工作無法取消指令。

自行建立測試資料時，請替 `.block_break` 補上 `target_world`。處理 `.player_interact` 時請檢查 `hand`，並在使用 `clicked_face` 前確認它有值。

## 三處呼叫方式的變更

檢查 `CommandSender` 的權限時移除伺服器參數。玩家的 `player.hasPermission(node)` 用法不變。

```diff
-const allowed = sender.hasPermission(server, "minecraft:command.gamemode");
+const allowed = sender.hasPermission("minecraft:command.gamemode");
```

`transfer` 現在回傳布林值。`true` 表示封包已排入傳送佇列。玩家抵達目的地前仍可能斷線。若不需要結果，請用 `_ =` 明確捨棄。

```diff
-player.transfer(host, port);
+const queued = player.transfer(host, port);
+if (!queued) std.log.warn("Transfer failed for {s}", .{player.getName()});
```

世界年齡現在以帶正負號的整數表示。如果檔案格式要求 `u64`，請先處理負值再轉換。

```diff
-const ticks: u64 = world.getWorldAge();
+const ticks: i64 = world.getWorldAge();
```

## 如何替換 `server.broadcast`

```diff
-server.broadcast("Restart in five minutes.");
+pumpkin.msg.broadcast(server, "Restart in five minutes.");
```

`pumpkin.msg.broadcast` 傳送系統訊息。如果要顯示傳送者，請使用 `server.broadcastMessage(message, sender)`。它會接管兩個文字元件。不要批量替換所有的 `.broadcast(`，TCP 監聽器的 `net.Listener.broadcast` 仍然有效。

## 為甚麼延遲傳送的歡迎訊息會失敗？

如果用 `ev.player.keep()` 保留原本的玩家控制代碼，SDK 會用新的控制代碼寫回事件。用完後請呼叫 `deinit()` 釋放保留的控制代碼。其他控制代碼仍會交還 Pumpkin。延遲傳送訊息時，建議用 UUID 重新查詢玩家，因為玩家可能已經離線。

```zig
fn joined(_: pumpkin.Server, ev: *pumpkin.EventData(.player_join)) void {
    _ = pumpkin.tasks.after(.seconds(2), greet, ev.player.getId());
}

fn greet(server: pumpkin.Server, id: pumpkin.uuid.Uuid) void {
    const player = server.getPlayerByUuid(id) orelse return;
    player.sendSystemMessage(pumpkin.msg.plain("Welcome!"), false);
}
```

兩秒內玩家可能已經退出，此時直接返回即可。需要保留聊天內容時，請複製字串本身。`.blocking = false` 會丟棄事件修改。要攔截訊息，必須在原來的阻塞處理函式中決定。耗時的查詢可以交給[非同步任務](./async)。

### 哪些操作可以等到下一個遊戲刻？

玩家加入時，告訴他是否有權使用 `/gamemode`。將 UUID 傳給任務，在任務中查詢權限。玩家可能已經離線，傳送訊息前要再次查找。

```zig
fn scheduleCheck(player: pumpkin.Player) void {
    _ = pumpkin.tasks.after(.fromTicks(1), checkPermission, player.getId());
}

fn checkPermission(server: pumpkin.Server, id: pumpkin.uuid.Uuid) void {
    const player = server.getPlayerByUuid(id) orelse return;
    const pending = player.hasPermissionAsync("minecraft:command.gamemode");
    pumpkin.tasks.then(pending, reply, .{ .server = server, .id = id });
}

fn reply(allowed: bool, data: anytype) void {
    const player = data.server.getPlayerByUuid(data.id) orelse return;
    const text = if (allowed) "You can use /gamemode" else "You do not have permission to use /gamemode";
    player.sendSystemMessage(pumpkin.msg.plain(text), false);
}
```

在加入事件中呼叫 `scheduleCheck(ev.player)`。分別測試有權限與無權限的情況，再試著在結果回來前離線。最後一次查詢會回傳 `null`。若要阻止目前的事件，請在阻塞處理函式中直接呼叫 `player.hasPermission`。

遇到 `error.Consumed` 時，請確認是否同時把同一個操作交給 `tasks.then` 與 `wait()`。複製操作仍會共用結果。`http.getAsync` 需要 `http.outbound` 權限，繫結到工作時才開始請求。參閱[非同步呼叫](./async)。

## 還有哪些程式碼需要檢查？

- `item.copy` 和 `item.canStack` 保留原來的物品控制代碼。直接呼叫 `a.isSimilar(b)` 會消耗 `b`。
- 如果插件處理封包，請核對 Java 和 Bedrock 型別。執行時修改命令樹後，呼叫 `ctx.reloadCommandsForEveryone()`。
- 使用 [GameTest](./gametest) 時檢查註冊結果。測試升級前備份元件、設定和 `plugins/data/<plugin-name>/`，保持插件名和儲存格式不變。

## 伺服器仍然載入舊版？

```bash
zig build
wasm-tools validate zig-out/my-zig-plugin.wasm
wasm-tools component wit zig-out/my-zig-plugin.wasm
```

查看匯入的 `pumpkin:plugin/event@0.2.0` 和 `wasi:cli/environment@0.3.0`。如果仍顯示舊版本，請核對相依套件和實際複製到 `plugins/` 的檔案。在測試伺服器上修改一條訊息，試試在歡迎訊息發出前退出，再重新啟動一次確認玩家資料仍在。需要回退時，一起恢復伺服器、插件和資料。
