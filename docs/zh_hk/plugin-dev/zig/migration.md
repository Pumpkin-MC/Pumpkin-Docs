# 從插件 API v0.1 遷移到 v0.2

如果你的插件只註冊指令，請先嘗試用新 SDK 重新構建。`player.hasPermission(...)` 這類呼叫仍然可用。如果你監聽事件，請在原始碼中[搜尋 `_event`](#event-names)。通常每個處理函數會有兩處需要修改。

已經能成功構建？請檢查[為稍後保存的句柄](#saved-handles)。這個變更很容易漏掉，因為舊程式碼仍然可以編譯。

## 我需要哪個 v0.2？

在你本地的 `pumpkin-api-zig` 副本中開啟 `src/bindings/plugin.wit`，尋找 `package pumpkin:plugin@0.2.0;`。

插件 API `pumpkin:plugin@0.2.0` 對應 Zig SDK `v0.3.0`。該 SDK 會自動引入 [zig-wasi-p3](https://github.com/MegalithOfficial/zig-wasi-p3)。

```bash
zig fetch --save "git+https://github.com/Pumpkin-MC/pumpkin-api-zig#v0.3.0"
```

舊的 **Zig 套件標籤 `v0.2.0` 和 `v0.2.1`** 隨附的是 v0.1 插件 API。如果你照之前的快速入門固定了其中任一標籤，請更新 `build.zig.zon` 中的依賴。插件的 `metadata.version` 可以保持不變。

對於與插件相鄰的本地檢出，請將 `.dependencies` 下的 `pumpkin_api_zig` 項目替換為以下行。

```zig
.pumpkin_api_zig = .{ .path = "../pumpkin-api-zig" },
```

對於已發布的套件，請遵循[快速入門](./quick-start)，選擇一個列出你的伺服器所用 WIT 修訂的發布版本。這裡的範例使用 Zig 0.17.1、`wasm-tools` 和 [WIT `6b55751`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/commit/6b557513c0804135620e49335b9a092f40a90c58)。

### 我需要修改構建指令碼嗎？

如果你使用 `pumpkin_api.addPlugin`，請保留它。你也可以保留用於依賴的 `pumpkin_api.target(b)` 以及插件中的 `pumpkin.register`。

如果你自行打包元件，請移除加入 Preview 2 reactor 的步驟。Zig 仍以 `wasm32-wasi` 為目標。SDK 現在會將標準函式庫的 Preview 1 呼叫適配到 WASI Preview 3。你的伺服器需要提供 Preview 3。

## 事件名去掉了 `_event` 後綴 {#event-names}

請同時修改註冊項和處理函數參數。

```diff
-pub const events = .{ .player_join_event = joined };
+pub const events = .{ .player_join = joined };

-fn joined(_: pumpkin.Server, ev: *pumpkin.EventData(.player_join_event)) void {
+fn joined(_: pumpkin.Server, ev: *pumpkin.EventData(.player_join)) void {
     std.log.info("{s} joined", .{ev.player.getName()});
 }
```

`pumpkin.on(ctx, .player_join, joined, .{})` 也需要做同樣的修改。如果你直接使用產生的記錄，它們的名稱也變了。

| v0.1 | v0.2 |
| --- | --- |
| `.player_chat_event` | `.player_chat` |
| `.block_break_event` | `.block_break` |
| `pumpkin.event.PlayerJoinEventData` | `pumpkin.event.PlayerJoinEvent` |

在處理函數中優先使用 `pumpkin.EventData(.player_join)`。Zig 會根據標籤推斷記錄類型。如果你以前對原始事件聯合類型進行 switch，請改為為每個標籤註冊一個處理函數。SDK 會從主機的事件資源中讀取相符的資料。欄位可在 `src/bindings/pumpkin/event.zig` 中找到。

## 應該使用哪個指令事件？

如果你的舊 `.player_command_send_event` 處理函數檢查了 `ev.command` 或設定了 `ev.cancelled`，請將註冊項**和**參數都改為 `.player_command_preprocess`。單純重新命名為 `.player_command_send` 會得到另一個事件。

```diff
-pub const events = .{ .player_command_send_event = intercept };
+pub const events = .{ .player_command_preprocess = intercept };

-fn intercept(_: pumpkin.Server, ev: *pumpkin.EventData(.player_command_send_event)) void {
+fn intercept(_: pumpkin.Server, ev: *pumpkin.EventData(.player_command_preprocess)) void {
     if (std.mem.eql(u8, ev.command, "oldspawn")) ev.cancelled = true;
 }
```

請在測試伺服器上嘗試：輸入 `/oldspawn`，然後輸入 `/oldspawn home`。只有完全符合的第一條指令會被取消。處理函數收到的指令不含通常的前導斜線。

要隱藏指令建議，請改用 `.player_command_send`。它的 `ev.commands` 包含傳送給客戶端的名稱。你可以移除名稱，但新增名稱不會產生效果。玩家仍然可以輸入被隱藏指令。請在指令本身中強制檢查權限。

### Pumpkin 何時看到我的修改？

在預設的 `.blocking = true` 下，SDK 會讀取記錄，呼叫你的處理函數，並在處理函數返回時立即將其寫回，即使你什麼也沒有修改。在 `.blocking = false` 下，它會跳過設定器。請將其用於日誌記錄。稍後的任務無法取消該指令。

如果你在測試中建立事件記錄，請檢查 `.block_break` 新增的 `target_world` 欄位。對於 `.player_interact`，請檢查 `hand`，並且只在 `clicked_face` 存在時再解包它。

## 值得搜尋的三處呼叫

從**指令傳送者**的權限檢查中去掉伺服器參數。玩家的 `player.hasPermission(node)` 呼叫保持不變。

```diff
-const allowed = sender.hasPermission(server, "minecraft:command.gamemode");
+const allowed = sender.hasPermission("minecraft:command.gamemode");
```

`transfer` 現在傳回布林值。傳回 `true` 表示伺服器已將封包排入隊列。客戶端仍可能在抵達目的地前斷線。如果你只關心是否送出了請求，請用 `_ =` 明確捨棄結果。

```diff
-player.transfer(host, port);
+const queued = player.transfer(host, port);
+if (!queued) std.log.warn("Transfer failed for {s}", .{player.getName()});
```

儲存世界年齡時請保持帶正負號的類型。如果你的檔案格式需要 `u64`，請在轉換之前決定如何處理負值。

```diff
-const ticks: u64 = world.getWorldAge();
+const ticks: i64 = world.getWorldAge();
```

## `Server.broadcast` 已被移除

對於普通公告，只需修改一行。

```diff
-server.broadcast("Restart in five minutes.");
+pumpkin.msg.broadcast(server, "Restart in five minutes.");
```

對於帶傳送者的聊天，請使用 `server.broadcastMessage(message, sender)`。該呼叫會接管[兩個文字元件](./text)。如果你的插件還執行 TCP 伺服器，請保留 `net.Listener.broadcast` 不變。它仍然會寫入已連線的客戶端。

## 從事件中保存玩家 {#saved-handles}

玩家加入兩秒後，可能已經離線。保留句柄無法告訴你他們是否仍然連線。

如果你用 `ev.player.keep()` 保留原本的 `ev.player`，SDK 會使用新的句柄寫回事件。用完保留的玩家句柄後，請呼叫 `deinit()`。事件中的其他句柄仍會轉交給 Pumpkin。

請將 UUID 傳給計時器，並在需要時查詢玩家。

```zig
fn joined(_: pumpkin.Server, ev: *pumpkin.EventData(.player_join)) void {
    _ = pumpkin.tasks.after(.seconds(2), greet, ev.player.getId());
}

fn greet(server: pumpkin.Server, id: pumpkin.uuid.Uuid) void {
    const player = server.getPlayerByUuid(id) orelse return;
    player.sendSystemMessage(pumpkin.msg.plain("Welcome!"), false);
}
```

試著在這兩秒內斷線。`getPlayerByUuid` 會返回 `null`，任務會安靜退出。如果你要儲存聊天訊息文字，也請[複製位元組](./memory)。複製切片只會複製其指標和長度。

### 可以從任務中取消事件嗎？

不可以。請在阻塞處理函數返回之前決定是否取消事件。在 `.blocking = false` 時，Pumpkin 會完全忽略你的修改。任務應僅用於之後可以完成的工作，例如記錄一項管理操作。

### 什麼可以等到下一個 tick？

告訴加入的玩家是否有權使用 `/gamemode`。將他們的 UUID 傳給任務，並在任務中開始檢查。在傳送回覆前再次查詢玩家，以防他們已經斷線。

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

在加入處理函數中呼叫 `scheduleCheck(ev.player)`。分別在有權限和無權限的情況下測試，然後在回覆前斷線。最後一次查詢應該只會返回 `null`。對於必須影響目前事件的決定，請在阻塞處理函數中改為呼叫 `player.hasPermission`。

如果你看到 `error.Consumed`，請檢查是否將同一個操作同時傳給了 `tasks.then` 和 `wait()`。副本會共享結果。呼叫 `http.getAsync` 需要 `http.outbound`，並且會在附加到任務時開始。參閱[非同步呼叫](./async)。

## 我必須使用非同步嗎？

不。如果你需要根據結果決定指令能否執行，請保留 `player.hasPermission(node)`。當兩項檢查相互獨立時，[在等待前同時啟動它們](./async)。對於可以稍後到達的回覆，請將 UUID 傳給 `tasks.after`，並在任務內部呼叫 `tasks.then`。

如果你正在把 Web 請求從指令中移出，還有一項修改。排程 `http.get` 只會延後阻塞呼叫。`http.getAsync` 能讓任務讓出執行權，並使用主機的 TLS 設定。該路徑需要申請 `http.outbound`。[同步客戶端](./networking)仍然使用通訊端和 CA 檔案。

## 其他需要檢查的修改

- **物品。** 將手動複製元件替換為 `item.copy(stack)`。如果你之後還會再次使用兩個物品堆疊，請使用 `item.canStack(a, b)`。原始的 `a.isSimilar(b)` 會消耗 `b`。
- **資料包。** 將你的 switch 與重新產生的 Java 和 Bedrock 類型進行比較。`ctx.registerJavaVersions` 接受 Java 版本值。`ctx.registerBedrockVersions` 接受協定號碼。
- **指令。** 如果你在執行時修改指令樹，請呼叫 `ctx.reloadCommandsForEveryone()`，為已在線的玩家重新整理。
- **GameTest。** 在使用構建器之前，請[檢查註冊結果](./gametest)。有些主機會公開該介面，但會返回錯誤。

## 我的插件能構建，但 Pumpkin 無法載入它

構建元件並檢查其匯入。請使用你插件的檔案名稱。如果你已經將它複製到伺服器，請在 `plugins/` 中的副本上執行相同的兩條 `wasm-tools` 指令。

```bash
zig build
wasm-tools validate zig-out/my-zig-plugin.wasm
wasm-tools component wit zig-out/my-zig-plugin.wasm
```

尋找諸如 `pumpkin:plugin/event@0.2.0` 和 `wasi:cli/environment@0.3.0` 的匯入。如果你看到 Pumpkin `@0.1.0`，請檢查 Zig 解析了哪個依賴，以及伺服器上是否仍保留舊副本。如果版本看起來正確，但 Pumpkin 報告不同的 API 迭代，請比較 WIT 修訂。開發構建可能會在不更改套件版本的情況下修改記錄。

在替換可正常運作的安裝之前，請備份元件、設定和 `plugins/data/<plugin-name>/`。在測試伺服器上使用現有設定嘗試升級。保持插件名稱和[儲存格式](./player-data)不變，以便判斷是否讀取了同一個檔案。再次重啟並確認新資料得以保留。如果你回滾，請將相符的伺服器、插件和資料一起還原。
