# 從插件 API v0.1 遷移到 v0.2

如果插件只註冊指令，可以先用新 SDK 重新建置。原來的 `player.hasPermission(...)` 等呼叫仍然可用。如果插件監聽事件，請在原始碼中[搜尋 `_event`](#event-names)。每個處理函式通常有兩處要修改。

已經建置成功了？請再檢查[留到以後使用的控制代碼](#saved-handles)。舊程式碼仍能通過編譯，很容易漏掉這項變化。

## 哪個 SDK 版本支援 WIT 0.2？

開啟本地 `pumpkin-api-zig` 中的 `src/bindings/plugin.wit`，確認其中包含 `package pumpkin:plugin@0.2.0;`。

請使用 Zig SDK [`v0.3.0`](https://github.com/Pumpkin-MC/pumpkin-api-zig/tree/v0.3.0) 提供的 `pumpkin:plugin@0.2.0` 綁定。SDK 會自動下載 [zig-wasi-p3](https://github.com/MegalithOfficial/zig-wasi-p3)。

```bash
zig fetch --save "git+https://github.com/Pumpkin-MC/pumpkin-api-zig#v0.3.0"
```

舊的 **Zig 套件標籤 `v0.2.x`** 使用 v0.1 插件 API。如果先前固定了其中一個版本，請更新 `build.zig.zon` 中的相依套件。插件本身的 `metadata.version` 可以保持不變。

如果本機 SDK 目錄和插件目錄位於同一上層目錄下，請用下面這行替換 `.dependencies` 下的 `pumpkin_api_zig` 條目。

```zig
.pumpkin_api_zig = .{ .path = "../pumpkin-api-zig" },
```

使用已釋出的套件時，請按[快速入門](./quick-start)選擇與伺服器 WIT 版本相符的發行版。本文範例使用 Zig 0.17.1、`wasm-tools` 和 [WIT `6b55751`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/commit/6b557513c0804135620e49335b9a092f40a90c58)。

### 建置腳本需要改嗎？

可以繼續使用 `pumpkin_api.addPlugin`。為依賴指定目標平台的 `pumpkin_api.target(b)` 和插件中的 `pumpkin.register` 也無需修改。

如果你自行打包元件，請移除新增 Preview 2 reactor 轉接器的步驟。Zig 的目標平台仍是 `wasm32-wasi`。SDK 會將標準函式庫的 Preview 1 呼叫轉到 WASI Preview 3，伺服器需要支援 Preview 3。

## 事件名去掉了 `_event` 字尾 {#event-names}

請同時修改事件註冊和處理函式的參數型別。

```diff
-pub const events = .{ .player_join_event = joined };
+pub const events = .{ .player_join = joined };

-fn joined(_: pumpkin.Server, ev: *pumpkin.EventData(.player_join_event)) void {
+fn joined(_: pumpkin.Server, ev: *pumpkin.EventData(.player_join)) void {
     std.log.info("{s} joined", .{ev.player.getName()});
 }
```

通過 `pumpkin.on(ctx, .player_join, joined, .{})` 註冊事件時，也要這樣修改。如果直接使用產生的記錄型別，請注意這些型別也已改名。

| v0.1 | v0.2 |
| --- | --- |
| `.player_chat_event` | `.player_chat` |
| `.block_break_event` | `.block_break` |
| `pumpkin.event.PlayerJoinEventData` | `pumpkin.event.PlayerJoinEvent` |

處理函式中建議使用 `pumpkin.EventData(.player_join)`，讓 Zig 根據標籤推斷記錄型別。如果以前用 `switch` 匹配原始事件聯合型別，現在請為每個標籤分別註冊位置理函式。SDK 會從宿主的事件資源中讀取對應的資料。各欄位的定義見 `src/bindings/pumpkin/event.zig`。

## 應該使用哪個指令事件？

如果舊的 `.player_command_send_event` 處理函式會讀取 `ev.command` 或設定 `ev.cancelled`，請將**註冊位置和引數型別**都改成 `.player_command_preprocess`。直接改成 `.player_command_send` 會監聽到另一個事件。

```diff
-pub const events = .{ .player_command_send_event = intercept };
+pub const events = .{ .player_command_preprocess = intercept };

-fn intercept(_: pumpkin.Server, ev: *pumpkin.EventData(.player_command_send_event)) void {
+fn intercept(_: pumpkin.Server, ev: *pumpkin.EventData(.player_command_preprocess)) void {
     if (std.mem.eql(u8, ev.command, "oldspawn")) ev.cancelled = true;
 }
```

在測試伺服器上依次輸入 `/oldspawn` 和 `/oldspawn home`。只有完全匹配的第一條指令會被取消。處理函式收到的指令不含開頭的斜槓。

要隱藏指令提示，請使用 `.player_command_send`。其中的 `ev.commands` 包含傳送給用戶端的指令名稱。可以從中刪除名稱，但新增名稱不會生效。玩家仍可手動輸入隱藏的指令，因此執行指令時也要檢查權限。

### Pumpkin 何時收到修改？

使用預設的 `.blocking = true` 時，SDK 會讀取記錄並呼叫處理函式。函式一回傳，SDK 就會立即寫回記錄，即使內容沒有改動。只需寫入日誌時可用 `.blocking = false` 跳過寫回。稍後執行的任務無法取消指令。

如果測試中要手動構造事件記錄，請給 `.block_break` 補上新增的 `target_world` 欄位。處理 `.player_interact` 時請檢查 `hand`，並在確認 `clicked_face` 有值後再解包。

## 需要檢查的三處呼叫

檢查**指令傳送者**的權限時，去掉伺服器引數。玩家的 `player.hasPermission(node)` 用法不變。

```diff
-const allowed = sender.hasPermission(server, "minecraft:command.gamemode");
+const allowed = sender.hasPermission("minecraft:command.gamemode");
```

`transfer` 現在回傳布林值。回傳真值只表示伺服器已將封包加入傳送佇列，用戶端在到達目標伺服器前仍可能斷開連線。如果只需要傳送請求，請用 `_ =` 明確捨棄結果。

```diff
-player.transfer(host, port);
+const queued = player.transfer(host, port);
+if (!queued) std.log.warn("Transfer failed for {s}", .{player.getName()});
```

儲存世界年齡時請保留符號。如果檔案格式要求 `u64`，請在轉換前決定如何處理負值。

```diff
-const ticks: u64 = world.getWorldAge();
+const ticks: i64 = world.getWorldAge();
```

## `Server.broadcast` 已移除

傳送純文字公告時，只需修改一行程式碼。

```diff
-server.broadcast("Restart in five minutes.");
+pumpkin.msg.broadcast(server, "Restart in five minutes.");
```

要傳送帶有傳送者資訊的聊天訊息，請呼叫 `server.broadcastMessage(message, sender)`。它會接管[兩個文字元件](./text)的所有權。如果插件還執行 TCP 伺服器，請保留 `net.Listener.broadcast`，它仍然負責向已連線的用戶端寫入資料。

## 如何保留事件中的玩家資訊？ {#saved-handles}

玩家加入兩秒後可能已經離線。光靠控制代碼無法判斷玩家是否仍在線上。

呼叫 `ev.player.keep()` 保留原來的 `ev.player` 時，SDK 會用一個新控制代碼寫回事件。用完後請呼叫 `deinit()` 釋放保留的玩家控制代碼。事件中的其他控制代碼仍會移交給 Pumpkin。

把 UUID 傳給定時器，等需要時再查詢玩家。

```zig
fn joined(_: pumpkin.Server, ev: *pumpkin.EventData(.player_join)) void {
    _ = pumpkin.tasks.after(.seconds(2), greet, ev.player.getId());
}

fn greet(server: pumpkin.Server, id: pumpkin.uuid.Uuid) void {
    const player = server.getPlayerByUuid(id) orelse return;
    player.sendSystemMessage(pumpkin.msg.plain("Welcome!"), false);
}
```

試著在這兩秒內斷開連線。`getPlayerByUuid` 會回傳 `null`，任務隨即結束，不會報錯。如果還要儲存聊天訊息的文字內容，請[複製實際的位元組資料](./memory)。複製切片只會複製指標和長度。

### 能在任務中取消事件嗎？

不能。必須在阻塞處理函式回傳前決定是否取消事件。設定 `.blocking = false` 時，Pumpkin 會忽略所有改動。可以把記錄管理操作等後續工作交給任務處理。

### 哪些操作可以留到下一個遊戲刻？

例如，玩家加入時，告訴他是否有權使用 `/gamemode`。把 UUID 傳給任務，在任務中查詢權限。玩家可能已經離線，傳送回覆前要再次查詢。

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

在加入事件的處理函式中呼叫 `scheduleCheck(ev.player)`。分別測試有權限和無權限的情況，再試試在結果回傳前斷開連線。最後一次查詢應回傳 `null`。如果判斷結果必須影響當前事件，請在阻塞處理函式中直接呼叫 `player.hasPermission`。

遇到 `error.Consumed` 時，檢查是否把同一個操作同時交給了 `tasks.then` 和 `wait()`。複製操作後，副本仍共享同一份結果。`http.getAsync` 需要 `http.outbound` 權限，綁定到任務時才開始請求。參見[非同步呼叫](./async)。

## 必須使用非同步呼叫嗎？

不用。如果需要立即判斷指令能否執行，可以繼續使用 `player.hasPermission(node)`。如果兩項檢查彼此獨立，可以[同時發起，再等待結果](./async)。如果可以稍後回覆，請將 UUID 傳給 `tasks.after`，再在任務中呼叫 `tasks.then`。

將網路請求移出指令處理函式時，若只把 `http.get` 放進排程任務，只會推遲阻塞發生的時間。改用 `http.getAsync` 後，任務可以在等待時讓出執行權，並使用宿主的 TLS 設定。該呼叫需要申請 `http.outbound` 權限。[同步用戶端](./networking)仍透過通訊端和 CA 憑證檔案建立連線。

## 其他需要檢查的變化

- 複製**物品**時，用 `item.copy(stack)` 替代手動複製元件的程式碼。如果之後還要使用兩個物品堆，請用 `item.canStack(a, b)`。直接呼叫 `a.isSimilar(b)` 會消耗 `b`。
- 處理**封包**時，請對照重新產生的 Java 版和基岩版型別，檢查各個 `switch` 分支。`ctx.registerJavaVersions` 接收 Java 版的版本值，`ctx.registerBedrockVersions` 接收協議編號。
- 在執行時修改**指令樹**後，呼叫 `ctx.reloadCommandsForEveryone()` 為已上線的玩家重新整理指令。
- 使用 **GameTest** 建置器前，先[檢查註冊結果](./gametest)。某些宿主雖然提供介面，但呼叫時仍會回傳錯誤。

## 插件建置成功，Pumpkin 卻無法載入

建置元件並檢查它的匯入。請將範例中的檔名改為自己的插件檔名。如果已經把插件複製到伺服器，請對 `plugins/` 中的副本再執行一次這兩條 `wasm-tools` 指令。

```bash
zig build
wasm-tools validate zig-out/my-zig-plugin.wasm
wasm-tools component wit zig-out/my-zig-plugin.wasm
```

檢查匯入中是否有 `pumpkin:plugin/event@0.2.0` 和 `wasi:cli/environment@0.3.0` 等介面。如果看到 Pumpkin `@0.1.0`，請檢查 Zig 實際解析出的依賴，以及伺服器上是否仍有舊副本。如果版本正確但 Pumpkin 仍提示 API 版本不符，請比較雙方使用的 WIT 提交。開發版可能在不更改套件版本的情況下修改記錄定義。

更新正在使用的插件前，請備份元件、設定和 `plugins/data/<plugin-name>/`。在測試伺服器上用現有玩家的存檔測試升級流程。保持插件名和[儲存格式](./player-data)不變，以便確認插件讀取了同一份檔案。再次重啟伺服器，檢查新資料是否仍在。如果需要回退，請一起恢復相互匹配的伺服器、插件和資料。
