# 從插件 API v0.1 遷移到 v0.2

如果你的插件只註冊指令，請先嘗試用新的 SDK 重新建置。`player.hasPermission(...)` 這類呼叫仍然可用。如果你監聽事件，請在原始碼中[搜尋 `_event`](#event-names)。通常每個處理函式會有兩處需要修改。

已經可以順利建置？請檢查[為稍後保留的控制代碼](#saved-handles)。這項變更很容易漏掉，因為舊程式碼仍然可以編譯。

## 我需要哪個 v0.2？

在你擁有的 `pumpkin-api-zig` 副本中開啟 `src/bindings/plugin.wit`。尋找 `package pumpkin:plugin@0.2.0;`。

插件 API `pumpkin:plugin@0.2.0` 對應 Zig SDK `v0.3.0`。此 SDK 會自動引入 [zig-wasi-p3](https://github.com/MegalithOfficial/zig-wasi-p3)。

```bash
zig fetch --save "git+https://github.com/Pumpkin-MC/pumpkin-api-zig#v0.3.0"
```

舊的 **Zig 套件標籤 `v0.2.0` 與 `v0.2.1`** 隨附的是 v0.1 插件 API。如果你在之前的快速入門中固定了其中任一個標籤，請更新 `build.zig.zon` 中的相依套件。插件自身的 `metadata.version` 可以保持不變。

若要在插件旁邊使用本機檢出的副本，請將 `.dependencies` 下的 `pumpkin_api_zig` 項目替換為這一行。

```zig
.pumpkin_api_zig = .{ .path = "../pumpkin-api-zig" },
```

對於已釋出的套件，請依照[快速入門](./quick-start)選擇一個列出你伺服器所用 WIT 修訂版本的釋出版本。此處的範例使用 Zig 0.17.1、`wasm-tools` 與 [WIT `6b55751`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/commit/6b557513c0804135620e49335b9a092f40a90c58)。

### 我需要修改建置腳本嗎？

如果你使用 `pumpkin_api.addPlugin`，請保留它。你也可以保留用於相依套件的 `pumpkin_api.target(b)`，以及插件中的 `pumpkin.register`。

如果你自行封裝元件，請移除加入 Preview 2 reactor 的步驟。Zig 仍以 `wasm32-wasi` 為目標。SDK 現在會將標準函式庫的 Preview 1 呼叫轉接至 WASI Preview 3。你的伺服器需要提供 Preview 3。

## 事件名稱移除了 `_event` 後綴 {#event-names}

請同時變更註冊項目與處理函式參數。

```diff
-pub const events = .{ .player_join_event = joined };
+pub const events = .{ .player_join = joined };

-fn joined(_: pumpkin.Server, ev: *pumpkin.EventData(.player_join_event)) void {
+fn joined(_: pumpkin.Server, ev: *pumpkin.EventData(.player_join)) void {
     std.log.info("{s} joined", .{ev.player.getName()});
 }
```

`pumpkin.on(ctx, .player_join, joined, .{})` 也適用相同的變更。如果你直接使用生成的記錄類型，它們的名稱也變了。

| v0.1 | v0.2 |
| --- | --- |
| `.player_chat_event` | `.player_chat` |
| `.block_break_event` | `.block_break` |
| `pumpkin.event.PlayerJoinEventData` | `pumpkin.event.PlayerJoinEvent` |

在處理函式中請優先使用 `pumpkin.EventData(.player_join)`。Zig 會從標籤推斷記錄類型。如果你過去對原始事件聯集進行 switch，請改為為每個標籤註冊一個處理函式。SDK 會從主機的事件資源讀取相符的酬載。你可以在 `src/bindings/pumpkin/event.zig` 找到各欄位。

## 我應該使用哪個指令事件？

如果你的舊 `.player_command_send_event` 處理函式會檢查 `ev.command` 或設定 `ev.cancelled`，請將註冊項目**和**參數都改為 `.player_command_preprocess`。單純改名為 `.player_command_send` 會得到另一個事件。

```diff
-pub const events = .{ .player_command_send_event = intercept };
+pub const events = .{ .player_command_preprocess = intercept };

-fn intercept(_: pumpkin.Server, ev: *pumpkin.EventData(.player_command_send_event)) void {
+fn intercept(_: pumpkin.Server, ev: *pumpkin.EventData(.player_command_preprocess)) void {
     if (std.mem.eql(u8, ev.command, "oldspawn")) ev.cancelled = true;
 }
```

請在測試伺服器上嘗試這項變更。輸入 `/oldspawn`，然後輸入 `/oldspawn home`。只有完全符合的第一個指令會被取消。處理函式收到的指令不含一般的前導斜線。

若要隱藏提示，請改用 `.player_command_send`。它的 `ev.commands` 包含傳送給用戶端的名稱。你可以移除名稱，但新增名稱不會產生作用。玩家仍然可以輸入被隱藏的指令。請在指令本身中強制檢查權限。

### Pumpkin 何時會看到我的修改？

在預設的 `.blocking = true` 下，SDK 會讀取記錄、呼叫你的處理函式，並在處理函式返回時立即寫回，即使你什麼都沒有修改。使用 `.blocking = false` 時，它會略過 setter。請將此模式用於記錄日誌。稍後的任務無法取消該指令。

如果你在測試中建構事件記錄，請檢查 `.block_break` 新增的 `target_world` 欄位。對於 `.player_interact`，請檢查 `hand`，並只在 `clicked_face` 存在時解包它。

## 三個值得搜尋的呼叫

從**指令傳送者**的權限檢查中移除伺服器參數。玩家的 `player.hasPermission(node)` 呼叫保持不變。

```diff
-const allowed = sender.hasPermission(server, "minecraft:command.gamemode");
+const allowed = sender.hasPermission("minecraft:command.gamemode");
```

`transfer` 現在會返回布林值。結果為 true 表示伺服器已將封包排入佇列。用戶端仍可能在抵達目的地前斷線。如果你只在乎是否送出請求，請用 `_ =` 明確捨棄結果。

```diff
-player.transfer(host, port);
+const queued = player.transfer(host, port);
+if (!queued) std.log.warn("Transfer failed for {s}", .{player.getName()});
```

儲存世界年齡時請使用有符號類型。如果你的檔案格式需要 `u64`，請在轉換前決定如何處理負值。

```diff
-const ticks: u64 = world.getWorldAge();
+const ticks: i64 = world.getWorldAge();
```

## `Server.broadcast` 已被移除

若要發送一般公告，只需要改一行。

```diff
-server.broadcast("Restart in five minutes.");
+pumpkin.msg.broadcast(server, "Restart in five minutes.");
```

若要傳送帶有發送者的聊天訊息，請使用 `server.broadcastMessage(message, sender)`。此呼叫會接管[兩個文字元件](./text)。如果你的插件也執行 TCP 伺服器，請保持 `net.Listener.broadcast` 不變。它仍然會寫入已連線的用戶端。

## 從事件中保留玩家 {#saved-handles}

玩家加入兩秒後，可能已經離線。保留控制代碼並無法告訴你他們是否仍在線上。

如果你用 `ev.player.keep()` 保留原始的 `ev.player`，SDK 會使用新的控制代碼寫回事件。使用完保留的玩家之後，請呼叫 `deinit()`。事件中的其他控制代碼仍會移交給 Pumpkin。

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

試著在這兩秒內斷線。`getPlayerByUuid` 會返回 `null`，任務便會安靜結束。如果你要保留聊天訊息的文字，也請[複製位元組](./memory)。複製切片只會複製其指標與長度。

### 我可以從任務中取消事件嗎？

不行。請在阻塞處理函式返回之前決定是否取消事件。使用 `.blocking = false` 時，Pumpkin 會完全忽略你的修改。請用任務處理之後才會發生的工作，例如記錄一項管理操作。

### 什麼可以等到下一個 tick？

在玩家加入時告訴他是否有權使用 `/gamemode`。將他們的 UUID 傳給任務，並在任務中開始檢查。發送回覆前再次查詢玩家，以防他們已經斷線。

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

在加入處理函式中呼叫 `scheduleCheck(ev.player)`。分別在有權限與沒有權限的情況下測試，接著在回覆前斷線。最後一次查詢應該直接返回 `null`。如果決策必須影響目前的事件，請改在阻塞處理函式中呼叫 `player.hasPermission`。

如果你看到 `error.Consumed`，請檢查是否將同一個操作同時傳給了 `tasks.then` 與 `wait()`。複本會共用結果。呼叫 `http.getAsync` 需要 `http.outbound`，並在附加到任務時才會開始。請參閱[非同步呼叫](./async)。

## 我必須使用非同步嗎？

不。如果你需要答案來決定指令是否能執行，請保留 `player.hasPermission(node)`。當兩項檢查彼此獨立時，請[在等待前同時啟動兩者](./async)。對於可以稍後才到達的回覆，請將 UUID 傳給 `tasks.after`，並在任務內呼叫 `tasks.then`。

如果你正在把 Web 請求從指令中移出，還有一項變更。排程 `http.get` 只會延後阻塞呼叫。`http.getAsync` 可讓任務讓出執行權，並使用主機的 TLS 設定。該路徑需要申請 `http.outbound`。[同步用戶端](./networking)仍然使用通訊端與 CA 檔案。

## 其他需要檢查的變更

- **物品。** 將手動複製元件改為 `item.copy(stack)`。如果你之後還會再次使用兩個物品堆疊，請使用 `item.canStack(a, b)`。原始的 `a.isSimilar(b)` 會消耗 `b`。
- **封包。** 將你的 switch 與重新生成的 Java 與 Bedrock 類型進行比對。`ctx.registerJavaVersions` 接受 Java 版本值。`ctx.registerBedrockVersions` 接受協定編號。
- **指令。** 如果你在執行階段變更指令樹，請呼叫 `ctx.reloadCommandsForEveryone()`，為已在線上的玩家重新整理。
- **GameTest。** 在使用建構器之前[檢查註冊結果](./gametest)。有些主機暴露了該介面，但會返回錯誤。

## 我的插件可以建置，但 Pumpkin 無法載入它

建置元件並檢查其匯入。請使用你插件的檔名。如果你已將它複製到伺服器，請在 `plugins/` 中的副本上執行相同的兩條 `wasm-tools` 指令。

```bash
zig build
wasm-tools validate zig-out/my-zig-plugin.wasm
wasm-tools component wit zig-out/my-zig-plugin.wasm
```

尋找 `pumpkin:plugin/event@0.2.0` 與 `wasi:cli/environment@0.3.0` 等匯入。如果你看到 Pumpkin `@0.1.0`，請檢查 Zig 解析了哪個相依套件，以及伺服器上是否仍留有舊副本。如果版本看起來正確，但 Pumpkin 回報不同的 API 迭代，請比對 WIT 修訂。開發建構可能在不變更套件版本的情況下修改記錄。

在替換可正常運作的安裝之前，請備份元件、設定與 `plugins/data/<plugin-name>/`。在測試伺服器上以現有設定檔嘗試升級。保持插件名稱與[儲存格式](./player-data)不變，以便判斷是否讀取了同一個檔案。再重新啟動一次，並確認新資料仍然保留。如果要退回舊版，請一併還原相符的伺服器、插件與資料。
