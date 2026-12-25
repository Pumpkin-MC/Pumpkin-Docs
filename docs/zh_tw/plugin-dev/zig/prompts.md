# 聊天提示

`pumpkin.prompt` 會在聊天中向玩家提問，或顯示可點選的選項。插件決定哪些訊息算作答案、如何驗證這些訊息，以及問題何時結束。

## 提出問題

在 `onLoad` 中呼叫一次 `prompt.listen(ctx, .{})`。它會註冊聊天與離開事件，以及可點選選項所用的指令。

<!-- #region example -->
```zig [src/main.zig]
const pumpkin = @import("pumpkin");
const cmd = pumpkin.cmd;
const msg = pumpkin.msg;
const prompt = pumpkin.prompt;

const MyPlugin = struct {
    pub const metadata: pumpkin.Metadata = .{
        .name = "my-zig-plugin",
        .version = "0.1.0",
    };

    pub const commands: []const cmd.Spec = &.{.{
        .names = &.{"quantity"},
        .permission = "my-zig-plugin:command.quantity",
        .run = askQuantity,
    }};

    pub fn onLoad(ctx: pumpkin.Context) !void {
        try prompt.listen(ctx, .{});
    }

    fn askQuantity(sender: cmd.Sender, _: pumpkin.Server, _: cmd.Args) cmd.Result {
        const player = sender.asPlayer() orelse return cmd.fail("only players can answer");
        prompt.ask(player, .{
            .question = &.{.{ .text = "How many? Enter 1 to 64, or cancel.", .color = .aqua }},
            .on_answer = gotQuantity,
            .timeout = .seconds(30),
        });
        return cmd.ok(1);
    }

    fn gotQuantity(answer: prompt.Answer) prompt.Reply {
        const amount = answer.number(u32) orelse 0;
        if (amount < 1 or amount > 64) return prompt.retry(&.{.{ .text = "Enter a number from 1 to 64.", .color = .red }});
        answer.player.sendSystemMessage(msg.fmt(.green, "You chose {d}.", .{amount}), false);
        return prompt.done();
    }
};

comptime {
    pumpkin.register(MyPlugin);
}
```
<!-- #endregion example -->

答案會被當作聊天事件取消，因此不會廣播給其他玩家。`Answer` 包含 `server`、`player`、原始 `text` 與問題的 `data`。`number(T)` 會讀取整數或浮點數，忽略前後空白；若無法讀取則返回 `null`。

## 顯示選項

`choose` 訊息可以以任意順序混合文字片段與選項。每個選項都有自己的標籤、處理函式與 `data`：

```zig
fn confirm(player: pumpkin.Player) void {
    prompt.choose(player, .{
        .message = &.{
            .{ .text = .{ .text = "Continue? " } },
            .{ .choice = .{
                .label = &.{.{ .text = "[Continue]", .color = .green }},
                .word = "continue",
                .on_pick = confirmed,
            } },
        },
    });
}

fn confirmed(_: pumpkin.Server, player: pumpkin.Player, _: usize) prompt.Reply {
    player.sendSystemMessage(msg.plain("Confirmed."), false);
    return prompt.done();
}
```

標籤接受[文字片段](./text)的樣式與懸停文字。提示會自行提供點選動作。`word` 也可以讓玩家輸入選項，這是 Bedrock 玩家所需的，因為他們的聊天不支援可點選的指令。未符合任何選項的聊天訊息會照常作為一般聊天繼續處理。

在迴圈中建構的標籤需要有自己延續存在的陣列，直到 `choose` 返回。迴圈內臨時的 `&.{ ... }` 可能會重複使用前一個標籤的記憶體。`examples/prompt.zig` 為其套件使用分開的標籤陣列。

## 結束或保留問題

答案與選項處理函式都會返回 `prompt.Reply`：

- `prompt.done()` 結束問題。
- `prompt.keep()` 讓問題保持開啟，包括其可點選的選項。
- `prompt.retry(spans)` 讓問題保持開啟並傳送另一則訊息。

`timeout` 預設為 60 秒的[遊戲時間](./scheduling)。`keep()` 與 `retry()` 會保留原始期限；它們不會重新開始計時。將它設為 `null` 可讓問題保持開啟，直到處理函式結束它，或插件呼叫 `prompt.cancel(player)`。`prompt.isAsking(player)` 會告知玩家是否有開啟中的問題。

每位玩家一次只能有一個問題。新問題會取代先前的問題，包括從答案處理函式中提出新問題的情況。舊的可點選選項帶有舊問題的令牌，無法回答新問題。

當問題在沒有完成答案的情況下結束時，會呼叫 `on_end`。它會收到 `(Server, Player, prompt.End, data)`，其中結束原因為 `.timeout`、`.cancelled`、`.left` 或 `.replaced`。當處理函式以 `done()` 完成時，不會執行它。

試著用無效數字在 29 秒時回答一個 30 秒的提示。重試後只剩約 1 秒的遊戲時間。若要給下一個問題完整的 30 秒，請在答案處理函式中提出該問題，並返回 `prompt.done()`。輔助函式會在呼叫你之前移除舊的會話。

## 選擇行為

`ask` 接受一個 `capture` 回呼，它會收到與 `on_answer` 相同的 `Answer`。返回 `false` 可讓訊息繼續作為一般聊天。預設會捕獲每一則訊息。除非另行變更，`cancel_word` 為 `"cancel"`；設為 `null` 會關閉這項功能。系統會先檢查捕獲，因此如果過濾器對取消詞返回 `false`，該訊息也會作為聊天傳送。

`ask` 與 `choose` 都接受 `match` 函式，用於比對聊天訊息與字詞。預設的 `prompt.sameWord` 會修剪前後空白並忽略大小寫。原始的 `Answer.text` 不會被變更。

傳給 `listen` 的選項會設定選項 `command` 及其 `permission` 與 `description`，以及 `chat` 事件的優先順序與阻塞模式。預設指令為 `<plugin>-choose`，其權限為 `<plugin>:command.choose`。當必須在答案廣播前取消答案時，請讓聊天處理函式保持阻塞。

`prompt.texts.not_a_player` 與 `prompt.texts.question_over` 會替換輔助函式自身的錯誤訊息。問題、選項、驗證與結束訊息則由插件提供。

## 會話資料與清理

`Ask.data` 會傳給它的答案與結束處理函式。`Choose.data` 用於 `on_end`；每個選項都有各自的 `data`，會傳給 `on_pick`。這些是整數值，而不是應用程式狀態的自有副本。對於多步驟表單，請將較大的狀態存放在以玩家 UUID 為鍵的對映中，並用 `data` 作為索引或其他小型識別符號。

當答案成功時，以及當 `on_end` 回報超時、取消、離開或替換時，都要移除該狀態。成功的 `done()` 不會呼叫 `on_end`。如果處理函式開啟下一個問題，請返回 `done()` 以結束舊問題；新的會話會保持開啟。

輔助函式會複製選項字詞與取消字詞，供之後的回呼使用。問題與標籤片段會立即建構，因此以堆疊為後備的陣列只需要在 `ask` 或 `choose` 返回前保持有效。儲存在你自己對映中的文字仍然需要[自有記憶體](./memory)。

## 非同步後續處理

請在阻塞的聊天回呼期間決定是否捕獲答案。[排程任務](./async)無法讓已經傳送的訊息變成私密。在回呼結束前複製答案，並傳遞玩家 UUID。在套用延遲的結果之前，請檢查該問題是否仍是目前的問題。
