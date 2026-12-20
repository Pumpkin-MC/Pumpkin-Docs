# 排程

插件可以使用 `pumpkin.tasks` 稍後執行程式碼，或按計時器重複執行。這些輔助函式以每秒 20 tick 換算秒與分鐘。任務在遊戲 tick 上執行，因此變更 tick 速率或伺服器延遲會改變它們的實際時間。

## 延遲與重複任務

<!-- #region example -->
```zig
const tasks = pumpkin.tasks;

pub fn onLoad(_: pumpkin.Context) !void {
    _ = tasks.after(.minutes(1), announce, {});
    _ = tasks.every(.minutes(5), autosave, {});
}

fn announce(srv: pumpkin.Server) void {
    pumpkin.msg.broadcast(srv, "The server has been up for a minute.");
}

fn autosave(_: pumpkin.Server) void {
    std.log.info("saving", .{});
}
```
<!-- #endregion example -->

`tasks.after(delay, handler, data)` 會在距今 `delay` 後執行一次處理函式。`tasks.every(period, handler, data)` 會每隔 `period` 執行一次，從現在起算一個週期後開始。`tasks.repeat(delay, period, handler, data)` 作用相同，但第一次會在 `delay` 後執行，因此 `.fromTicks(0)` 會讓它在下一個 tick 開始。

持續時間寫作 `.fromTicks(n)`、`.milliseconds(n)`、`.seconds(n)` 或 `.minutes(n)`。毫秒會進位為完整的 tick。重複週期為零時會被限制為一個 tick。

插件卸載時仍在排程中的任務會被取消，因此插件不必自行清理它們。

`.milliseconds(51)` 會排程兩個 tick。在 20 TPS 下約為 100 毫秒，而較慢的伺服器會花更久。對於要等待三個週期的重複任務，錯過的執行會被略過。如果你要依經過的時間計費，請計算經過的 tick 數，而不是回呼次數。

## 傳值給任務

最後一個參數是任務攜帶的值。排程任務時會複製該值，處理函式會將其作為第二個參數接收：

```zig
fn scheduleTeleport(player: pumpkin.Player) void {
    _ = tasks.after(.seconds(5), teleport, player.getId());
}

fn teleport(srv: pumpkin.Server, id: pumpkin.uuid.Uuid) void {
    const player = srv.getPlayerByUuid(id) orelse return;
    player.sendSystemMessage(pumpkin.msg.plain("Whoosh!"), false);
}
```

請儲存玩家的 UUID，而不是 `Player` 控制代碼。當排程任務的回呼返回時，該控制代碼就會被釋放，如[控制代碼與記憶體](./memory)所述；如果玩家在此期間離開，`getPlayerByUuid` 會返回 `null`。

該值可以是任何類型，例如具有多個欄位的結構。不過，其中的切片不會被複製，因此任務稍後需要的字串必須先複製到 `pumpkin.abi.heap`，並在任務使用完畢後由任務釋放。取消任務會釋放它所保留的值副本，但不會釋放該值所指向的內容；因此如果任務可能在執行前被取消，請在取消它的地方一併釋放字串。因插件卸載而被取消的任務不需要這樣做。

沒有要攜帶值的任務會傳入 `{}`，並只接收伺服器，如上面的 `announce` 所示。

## 變更值與停止任務

處理函式也可以接收指向該值的指標，以及 `tasks.Task` 本身。對值的變更會保留到下一次執行，而 `task.cancel()` 會從任務內部停止任務：

```zig
const Countdown = struct {
    player: pumpkin.uuid.Uuid,
    left: u32,
};

fn startCountdown(player: pumpkin.Player) void {
    _ = tasks.repeat(.fromTicks(0), .seconds(1), tick, Countdown{ .player = player.getId(), .left = 10 });
}

fn tick(srv: pumpkin.Server, countdown: *Countdown, task: tasks.Task) void {
    const player = srv.getPlayerByUuid(countdown.player) orelse return task.cancel();
    if (countdown.left == 0) {
        player.showTitle(pumpkin.msg.fmt(.green, "Go!", .{}));
        return task.cancel();
    }
    player.showTitle(pumpkin.msg.fmt(.gold, "{d}", .{countdown.left}));
    countdown.left -= 1;
}
```

## 從外部取消

`after`、`every` 與 `repeat` 會返回 `Task`，可以保留並在稍後取消：

```zig
var restart: ?tasks.Task = null;

fn scheduleRestart() void {
    restart = tasks.after(.minutes(10), doRestart, {});
}

fn abortRestart() void {
    if (restart) |task| task.cancel();
    restart = null;
}
```

`task.pending()` 會指出任務是否仍在排程中。取消已經執行或已被取消的任務不會有任何作用，因此保留的 `Task` 可以隨時取消。

## 沒有值的任務

`pumpkin.runLater(handler, delay_ticks)` 與 `pumpkin.runEvery(handler, delay_ticks, period_ticks)` 會直接在伺服器的排程器上排程 `fn (pumpkin.Server) void`。它們接受 tick 數，並返回伺服器的原始任務 ID 供 `pumpkin.scheduler.cancelTask` 使用，而不是返回擁有已複製值的 `tasks.Task`。當你需要該值、取消追蹤或輔助函式自動清理時，請優先使用 `pumpkin.tasks`。

`examples/tasks.zig` 包含本頁的倒數計時，以及一個只執行一次的提醒。

## 其他輔助函式使用的超時

提示接受相同的 `tasks.Duration`，例如 `.timeout = .seconds(30)`。儲存會將其用於 `.autosave = .minutes(1)`。使用 `timeout = null` 可讓提示無限期保持開啟，使用 `idle = null` 可讓儲存條目保持快取；這些選項屬於不同的生命週期。

計時器只會改變工作開始的時間。若要讓 Pumpkin 在等待時執行其他回呼，請在排程任務內將待處理的呼叫附加到 `tasks.then`。當一次執行處於暫停狀態時，重複任務會略過 tick。請參閱[非同步呼叫](./async)。
