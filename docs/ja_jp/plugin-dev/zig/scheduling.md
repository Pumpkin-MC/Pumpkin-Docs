# スケジュール

プラグインは `pumpkin.tasks` を使い、後でコードを実行したり、タイマーで繰り返し実行したりできます。各ヘルパーは 20 ティック毎秒として秒と分を変換します。タスクはゲームのティックで実行されるので、ティックレートの変更やサーバーの遅延は実時間のタイミングを変えます。

## 遅延タスクと繰り返しタスク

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

`tasks.after(delay, handler, data)` は、今から `delay` 後にハンドラーを 1 回実行します。`tasks.every(period, handler, data)` は、今から 1 期間後に始めて `period` ごとに実行します。`tasks.repeat(delay, period, handler, data)` も同じですが、初回は `delay` 後に実行するので、`.fromTicks(0)` は次のティックで開始します。

期間は `.fromTicks(n)`、`.milliseconds(n)`、`.seconds(n)`、`.minutes(n)` で書きます。ミリ秒は整数ティックに切り上げられます。繰り返しの期間が 0 の場合は、1 ティックに制限されます。

プラグインのアンロード時にまだ予約されているタスクはキャンセルされるので、プラグイン自身が後始末する必要はありません。

`.milliseconds(51)` は 2 ティックを予約します。20 TPS では約 100 ms で、遅いサーバーではそれより長くかかります。3 期間待つ繰り返しタスクでは、逃した実行はスキップされます。経過時間で課金する場合は、コールバックの回数ではなく経過ティックを数えてください。

## タスクに値を渡す

最後の引数は、タスクが持ち歩く値です。タスクの予約時にコピーされ、ハンドラーは 2 番目のパラメーターとして受け取ります:

```zig
fn scheduleTeleport(player: pumpkin.Player) void {
    _ = tasks.after(.seconds(5), teleport, player.getId());
}

fn teleport(srv: pumpkin.Server, id: pumpkin.uuid.Uuid) void {
    const player = srv.getPlayerByUuid(id) orelse return;
    player.sendSystemMessage(pumpkin.msg.plain("Whoosh!"), false);
}
```

`Player` ハンドルではなく、プレイヤーの UUID を保存してください。ハンドルはタスクを予約したコールバックが戻るときに解放されます（[ハンドルとメモリ](./memory)で説明しています）。プレイヤーがその間に退出していれば、`getPlayerByUuid` は `null` を返します。

値は複数のフィールドを持つ構造体など、任意の型にできます。ただし内部のスライスはコピーされないので、タスクが後で必要とする文字列は先に `pumpkin.abi.heap` にコピーし、タスクが使い終わったときに解放する必要があります。タスクをキャンセルすると値のコピーは解放されますが、値が指す先は解放されません。実行前にタスクがキャンセルされる可能性がある場合は、キャンセルする場所でも文字列を解放してください。プラグインのアンロードでキャンセルされるタスクには必要ありません。

持ち歩くものが何もないタスクは `{}` を渡し、上の `announce` のようにサーバーだけを取ります。

## 値を変更してタスクを停止する

ハンドラーは、値へのポインターと `tasks.Task` 自体を受け取ることもできます。値への変更は次の実行のために保持され、`task.cancel()` はタスクを内側から停止します:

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

## 外からキャンセルする

`after`、`every`、`repeat` は `Task` を返すので、保存して後でキャンセルできます:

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

`task.pending()` は、タスクがまだ予約されているかを教えます。すでに実行されたかキャンセルされたタスクをキャンセルしても何も起きないので、保存した `Task` はいつでもキャンセルできます。

## 値のないタスク

`pumpkin.runLater(handler, delay_ticks)` と `pumpkin.runEvery(handler, delay_ticks, period_ticks)` は、`fn (pumpkin.Server) void` をサーバーのスケジューラーに直接予約します。ティックを取り、コピーされた値を所有する `tasks.Task` ではなく、`pumpkin.scheduler.cancelTask` 用のサーバーの生のタスク ID を返します。値、キャンセル追跡、ヘルパーの自動クリーンアップが必要な場合は `pumpkin.tasks` を優先してください。

`examples/tasks.zig` には、このページのカウントダウンと 1 回実行されるリマインダーがあります。

## 他のヘルパーが使うタイムアウト

プロンプトは同じ `tasks.Duration`（`.timeout = .seconds(30)` など）を受け付けます。ストアは `.autosave = .minutes(1)` にそれを使います。`timeout = null` でプロンプトを無期限に開いたままにし、`idle = null` でストアのエントリをキャッシュしたままにします。これらのオプションは別々の生存期間に属します。

タイマーは作業の開始時期を変えるだけです。待機中に Pumpkin に他のコールバックを実行させるには、予約したタスクの中で `tasks.then` に保留中の呼び出しを接続してください。繰り返しタスクは、呼び出しが中断されている間はティックをスキップします。[非同期呼び出し](./async)を参照してください。
