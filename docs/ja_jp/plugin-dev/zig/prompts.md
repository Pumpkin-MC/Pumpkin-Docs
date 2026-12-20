# チャットでの質問

`pumpkin.prompt` は、チャットでプレイヤーに質問したり、クリックできる選択肢を表示したりします。どのメッセージを回答とみなすか、どう検証するか、質問をいつ終えるかはプラグインが決めます。

## 質問する

`onLoad` で `prompt.listen(ctx, .{})` を 1 回呼び出します。これはチャットと退出のイベント、およびクリック可能な選択肢が使うコマンドを登録します。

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

回答はチャットイベントとしてキャンセルされるので、他のプレイヤーにはブロードキャストされません。`Answer` には `server`、`player`、生の `text`、質問の `data` が含まれます。`number(T)` は前後の空白を無視して整数または浮動小数点数を読み取り、できなければ `null` を返します。

## 選択肢を表示する

`choose` メッセージは、テキストスパンと選択肢を任意の順序で混ぜます。各選択肢は独自のラベル、ハンドラー、`data` を持ちます:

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

ラベルは[テキストスパン](./text)のスタイルとホバーテキストを受け付けます。プロンプトがクリックアクションを提供します。`word` はプレイヤーが選択肢を入力することもできるようにします。Bedrock のプレイヤーのチャットはクリック可能なコマンドをサポートしていないので、これが必要です。どの選択肢にも一致しないチャットメッセージは、通常のチャットとして続きます。

ループで構築したラベルは、`choose` が戻るまで独自のバッキング配列が必要です。ループ内の一時的な `&.{ ... }` は、前のラベルのメモリを再利用することがあります。`examples/prompt.zig` はキット用に別々のラベル配列を示しています。

## 質問を終えるか保持するか

回答ハンドラーと選択ハンドラーはどちらも `prompt.Reply` を返します:

- `prompt.done()` は質問を終了します。
- `prompt.keep()` は、クリック可能な選択肢を含めて質問を開いたままにします。
- `prompt.retry(spans)` は質問を開いたままにして、別のメッセージを送ります。

`timeout` のデフォルトは[ゲーム時間](./scheduling)の 60 秒です。`keep()` と `retry()` は元の期限を保持し、タイムアウトを再開しません。`null` に設定すると、ハンドラーが終了するかプラグインが `prompt.cancel(player)` を呼び出すまで質問を開いたままにします。`prompt.isAsking(player)` は、プレイヤーに開いている質問があるかを教えます。

質問はプレイヤーごとに 1 つです。新しい質問は前の質問を置き換えます。回答ハンドラーから尋ねた場合も同様です。古いクリック可能な選択肢は古い質問のトークンを持つので、新しい質問には答えられません。

`on_end` は、質問が完了した回答なしで終わったときに呼ばれます。`(Server, Player, prompt.End, data)` を受け取り、`.timeout`、`.cancelled`、`.left`、`.replaced` のいずれかです。ハンドラーが `done()` で終了したときは実行されません。

制限時間 30 秒の質問に 29 秒後に無効な数字で答えようとすると、再試行後はゲーム時間で約 1 秒残ります。次の質問に丸々 30 秒与えるには、回答ハンドラーの中で次の質問を出し、`prompt.done()` を返します。ヘルパーは、呼び出す前に古いセッションを削除します。

## 動作を選ぶ

`ask` は、`on_answer` と同じ `Answer` を持つ `capture` コールバックを受け付けます。メッセージを通常のチャットとして続けさせるには `false` を返します。デフォルトではすべてのメッセージを取得します。`cancel_word` は変更しない限り `"cancel"` で、`null` にすると無効になります。取得は最初に確認されるので、キャンセル語に対して `false` を返すフィルターは、そのメッセージもチャットとして通します。

`ask` と `choose` はどちらも、チャットメッセージを単語と比較する `match` 関数を受け付けます。デフォルトの `prompt.sameWord` は前後の空白を除き、大文字小文字を無視します。生の `Answer.text` は変更されません。

`listen` に渡すオプションは、選択肢の `command`、その `permission` と `description`、そして `chat` イベントの優先度とブロッキングモードを設定します。デフォルトのコマンドは `<plugin>-choose`、その権限は `<plugin>:command.choose` です。回答をブロードキャスト前にキャンセルする必要がある場合は、チャットハンドラーをブロッキングに保ってください。

`prompt.texts.not_a_player` と `prompt.texts.question_over` は、ヘルパー自身のエラーメッセージを置き換えます。質問、選択肢、検証、終了メッセージはプラグインが提供します。

## セッションデータとクリーンアップ

`Ask.data` は、その回答ハンドラーと終了ハンドラーに渡されます。`Choose.data` は `on_end` 用で、各選択肢は `on_pick` に渡される独自の `data` を持ちます。これらは整数値であり、アプリケーション状態の所有コピーではありません。複数ステップのフォームでは、より大きな状態をプレイヤーの UUID をキーとするマップに保持し、`data` をインデックスなどの小さな識別子として使ってください。

その状態は、回答が成功したときと、`on_end` がタイムアウト、キャンセル、退出、置き換えを報告したときの両方で削除してください。成功した `done()` は `on_end` を呼びません。ハンドラーが次の質問を開く場合は、古い質問を終わらせるために `done()` を返してください。新しいセッションは開いたまま残ります。

ヘルパーは、後のコールバックのために選択肢の単語とキャンセル語をコピーします。質問とラベルのスパンはすぐに構築されるので、スタックに基づく配列は `ask` または `choose` が戻るまで有効であればよいのです。自分のマップに保存するテキストには、やはり[所有メモリ](./memory)が必要です。

## 非同期で追いかける

回答を取得するかどうかは、ブロッキングのチャットコールバック中に決めてください。[予約したタスク](./async)は、すでに配信されたメッセージを非公開にできません。コールバックが終わる前に回答をコピーし、プレイヤーの UUID を渡してください。遅延した結果を適用する前に、質問がまだ最新であることを確認してください。
