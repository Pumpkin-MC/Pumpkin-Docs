# イベント

サーバーは、ゲーム内で起こるほとんどの出来事に対してイベントを発生させます。プレイヤーが参加する、チャットする、ブロックを壊す、死ぬなどです。プラグインはそのようなイベントを待ち受け、内容を確認し、変更し、またはキャンセルできます。

## イベントを待ち受ける

イベントは `pub const events` に一覧で指定し、左にイベント名、右にハンドラーを書きます:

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

各ハンドラーはサーバーとイベントへのポインターを受け取ります。`pumpkin.EventData(.player_chat)` はそのイベントのデータの型なので、コンパイラーはどのフィールドがあるか把握でき、イベント名を打ち間違えるとコンパイルされません。イベントとそのフィールドは `pumpkin.event` に生成され、`pumpkin.EventData(.` の補完を使うと手早く一覧を確認できます。

## イベントの変更とキャンセル

デフォルトでは、SDK がローカルのイベントレコードを読み取り、ハンドラーが戻ったときにレコード全体を書き戻します。[非ブロッキングハンドラー](./runtime#events)はこの手順をスキップします。ほとんどのイベントには `cancelled` フィールドがあります。これを設定するとイベントの発生が止まります。上のチャットメッセージは送信されず、キャンセルされたブロック破壊ではブロックが元の場所に残ります。ほかのフィールドも同じように動作します。上の `onBreak` ハンドラーはブロックを破壊させますが、アイテムのドロップを止めます。また `player_join` には置き換えられる `join_message` があります。

## 優先度とブロッキング

ハンドラーに `pumpkin.EventOptions` を組み合わせて、オプションを指定できます:

```zig
pub const events = .{
    .player_chat = .{ onChat, pumpkin.EventOptions{ .priority = .high } },
    .player_join = .{ onJoin, pumpkin.EventOptions{ .blocking = false } },
};
```

`priority` は `.highest`、`.high`、`.normal`、`.low`、`.lowest` のいずれかで、デフォルトは `.normal` です。

`blocking` は、サーバーがハンドラーを待つかどうかを決めます。デフォルトでは待つので、ハンドラーがイベントを変更したりキャンセルしたりできます。非ブロッキングハンドラーはサーバーを待たせませんが、行った変更は破棄されるため、ログ出力や統計のように見守るだけのハンドラーにしか適しません。

## 実行時にハンドラーを登録する

`pub const events` のハンドラーは `onLoad` が実行される前に登録されます。後から登録する場合や、条件付きで登録する場合は、プラグインのコンテキストを渡して `pumpkin.on` を呼び出します:

```zig
pub fn onLoad(ctx: pumpkin.Context) !void {
    pumpkin.on(ctx, .player_death, onDeath, .{});
}

fn onDeath(_: pumpkin.Server, ev: *pumpkin.EventData(.player_death)) void {
    std.log.info("{s} died", .{ev.player.getName()});
}
```

最後の引数は同じ `EventOptions` を受け取ります。

`examples/hello.zig` はイベントを待ち受け、参加メッセージを変更します。

## ヘルパーが使うイベント

独自のイベントを宣言するのと同じように、`onLoad` でヘルパーを初期化します:

```zig
pub fn onLoad(ctx: pumpkin.Context) !void {
    pumpkin.menu.listen(ctx);
    try pumpkin.prompt.listen(ctx, .{});
}
```

`menu.listen` はインベントリのクリック、メニューの閉じ、プレイヤーの退出を処理します。`prompt.listen` はチャットと退出を処理し、クリック可能な選択肢の背後にあるコマンドを登録します。どちらも `pub const events` のハンドラーを置き換えるものではありません。取得した回答をブロードキャスト前にキャンセルできるよう、プロンプトのチャットハンドラーはブロッキングのままにしてください。非ブロッキングハンドラーでは回答を非公開にできません。

イベントの値は引き続き[コールバックの寿命](./memory)を持ちます。保持するテキストはコピーし、イベントポインターやその `Player` ハンドルを保存するのではなく、プレイヤーの UUID を[タスク](./scheduling)に渡してください。

## v0.2 のイベントリソース

`events` と `pumpkin.on` はどちらも借用したイベントリソースを使います。SDK は型付きレコードを読み取り、ハンドラーを呼び出し、ブロッキング登録ではレコードを書き戻します。元の `ev.player` を `ev.player.keep()` で保持した場合、SDK はイベントを書き戻すために新しいハンドルを使います。保持したプレイヤーの使用が終わったら `deinit()` を呼び出してください。イベント内のほかのハンドルは引き続き Pumpkin に移譲されます。

遅延通知には、プレイヤーの UUID をコピーし、新しいタスク内で `server.getPlayerByUuid` を使ってください。[移行ガイド](./migration#saved-handles)に 2 つのコールバックの例があります。イベントへの変更は、それに依存する作業を予約する前に完了させてください。
