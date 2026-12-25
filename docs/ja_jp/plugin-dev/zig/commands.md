# コマンド

`/hello` を登録すると、Minecraft は `/he` と入力した時点でそれを候補に表示できます。Pumpkin が `pumpkin.cmd` で宣言したコマンドツリーをクライアントに送るからです。サーバーはハンドラーを呼び出す前に、完成したコマンドを解析します。

## 最初のコマンド

`pub const commands` に並べたコマンドは `onLoad` が実行される前に登録されます:

<!-- #region example -->
```zig [src/main.zig]
const pumpkin = @import("pumpkin");
const cmd = pumpkin.cmd;
const msg = pumpkin.msg;

const MyPlugin = struct {
    pub const metadata: pumpkin.Metadata = .{
        .name = "my-zig-plugin",
        .version = "0.1.0",
    };

    pub const commands: []const cmd.Spec = &.{.{
        .names = &.{ "hello", "hi" },
        .description = "Says hello.",
        .permission = "my-zig-plugin:command.hello",
        .run = hello,
    }};

    fn hello(sender: cmd.Sender, _: pumpkin.Server, _: cmd.Args) cmd.Result {
        sender.sendMessage(msg.fmt(.gold, "Hello, {s}!", .{sender.getName()}));
        return cmd.ok(1);
    }
};

comptime {
    pumpkin.register(MyPlugin);
}
```
<!-- #endregion example -->

`names` の最初の項目がコマンド名で、残りは別名なので、このコマンドは `/hello` と `/hi` の両方に応答します。

プラグインの名前を変更する場合は、`my-zig-plugin:command.hello` の接頭辞も `metadata.name` に合わせて変更してください。どちらの名前も同じ権限を使います。サーバーの権限設定は、コマンド仕様内のデフォルトより優先されます。

| `.default` | デフォルトでコマンドを実行できる人 |
| --- | --- |
| `.allow`（デフォルト） | 全員 |
| `.deny` | 誰も実行できない |
| `.{ .op = .two }` | レベル 2 以上のオペレーター |

権限を自分で登録する場合は、`.register_permission = false` を設定してください。その場合、コマンドの `description` と `default` はその権限に手を付けません。

ルートの権限はコマンドツリー全体に適用されます。子ノードには個別の権限フィールドがないため、追加のアクセス条件はそれぞれのハンドラー内で確認してください。

ハンドラーは `cmd.ok(n)`（`n` はコマンドの結果）で終了するか、`cmd.fail("...")` で終了します。後者はメッセージをエラーとして送信者に表示します。

コマンドは後からも、`onLoad` やプラグインのコンテキストを持つ任意の場所で、`try cmd.register(ctx, spec)` を使って登録できます。

## コンソールからコマンドを実行した場合は？

コンソールにも名前があるので、あいさつのメッセージもそこに表示されます。ただし経験値レベルはありません。上の `hello` を次のバージョンに置き換えると、`sender.asPlayer()` がこの違いをどう扱うか確認できます。

<!-- #region sender -->
```zig
fn hello(sender: cmd.Sender, _: pumpkin.Server, _: cmd.Args) cmd.Result {
    const player = sender.asPlayer() orelse return cmd.fail("Run this command in game");
    sender.sendMessage(msg.fmt(.gold, "XP level: {d}", .{player.getExperienceLevel()}));
    return cmd.ok(1);
}
```
<!-- #endregion sender -->

ゲーム内で `/hi` を実行し、経験値バーの上に表示されるレベルと数字を比べてください。次にサーバーコンソールで `hello` と入力します。`asPlayer()` が `null` を返すため、コンソールにはエラーメッセージが表示されます。この確認は、プレイヤーを必要とするコードより前に置くべきです。

## 引数

引数と固定の単語は `then` に置き、それぞれが独自の `then` を持てます。`run` を持つノードはすべて完成したコマンドです:

```zig
.{
    .names = &.{"heal"},
    .permission = "my-zig-plugin:command.heal",
    .default = .{ .op = .two },
    .then = &.{
        .argument("target", .players, .{
            .run = cmd.typed(heal),
            .then = &.{
                .argument("amount", .{ .float = .{ 0.5, null } }, .{ .run = cmd.typed(heal) }),
            },
        }),
        .literal("all", .{ .run = healAll }),
    },
}
```

このツリーは `/heal <target>`、`/heal <target> <amount>`、`/heal all` を受け付けます。ルートに `run` がないため、`/heal` だけの入力は拒否されます。

`.argument` の 2 番目のパラメーターは引数の型です。よく使うものは次のとおりです:

| 型 | 受け付ける値 |
| --- | --- |
| `.players` | プレイヤー名、または `@a`、`@p` のようなセレクター |
| `.{ .integer = .{ min, max } }` | 整数。どちらの境界も `null` にできます。`.long` は 64 ビット整数を受け付けます。 |
| `.{ .float = .{ min, max } }` | 小数。`.double` はより広い浮動小数点の値を受け付けます。 |
| `.bool` | `true` または `false` |
| `.{ .string = .single_word }` | 1 つの単語。`.quotable` は引用符で囲んだ文字列も受け付け、`.greedy` は行の残りを受け取ります。 |
| `.block_pos`、`.position3d` | 座標。`~ ~1 ~` のような相対座標も含みます。 |
| `.gamemode` | ゲームモード |
| `.item`、`.block_state` | アイテムまたはブロック |

境界は、プレイヤーが入力するときにクライアントが確認し、サーバーがコマンドを解析するときにも確認します。`heal` ハンドラーに 0.5 未満の量が渡されることはありません。

`pumpkin.command.ArgumentType` のすべての型が使えるわけではありません。`cmd.isSupported` で使える型を確認でき、それ以外の型を `pub const commands` で使うとコンパイルエラーになります。実行時の登録では、代わりに `cmd.register` が `error.UnsupportedArgument` を返します。権限の登録が拒否された場合は `error.PermissionRejected` を返します。行の残りを読み取るには `.{ .string = .greedy }` を使ってください。

## `cmd.typed` で引数を読み取る

`cmd.typed` は、3 番目のパラメーターが構造体であるハンドラーをラップし、同名の引数から各フィールドを埋めます:

```zig
fn heal(sender: cmd.Sender, _: pumpkin.Server, args: struct { target: pumpkin.Player, amount: ?f32 }) cmd.Result {
    if (args.amount) |amount| args.target.heal(amount) else args.target.setHealth(args.target.getMaxHealth());
    sender.sendMessage(msg.fmt(.green, "Healed {s}.", .{args.target.getName()}));
    return cmd.ok(1);
}
```

オプションフィールドは、対応する引数が指定されなかった場合に `null` になります。`amount: f32 = 4` のようにデフォルト値を持つフィールドは、そのデフォルト値を取ります。そのため上のツリーでは、1 つのハンドラーが `/heal <target>` と `/heal <target> <amount>` の両方を処理できます。

フィールドは型によって引数と対応付けられます。整数フィールドは integer または long 引数を読み取り、float フィールドは integer と浮動小数点のどちらの引数も読めます。整数フィールドは、`2.0` のように値が整数でも float 引数を拒否します。その場合は `.integer` または `.long` ノードを使ってください。フィールドに収まらない値はコマンドを失敗させます。`pumpkin.Player` フィールドは、引数がちょうど 1 人のプレイヤーに一致する必要があります。`.players` はセレクターも受け付けるため、複数のプレイヤーがオンラインのときに `/heal @a` を実行すると `'target' has to be exactly one player` で失敗します。任意の人数のプレイヤーを受け付けるには、`[]const pumpkin.Player` を使ってください。それ以外も型で対応付けられます。`bool`、テキスト用の `[]const u8`、`pumpkin.common.BlockPos`、`pumpkin.common.GameMode` などです。どの引数からも生成できない型のフィールドはコンパイルエラーになります。

オプションではないフィールドに対応する引数がない場合、コマンドは `missing argument 'name'` で失敗します。正しいツリーではこれは起こらないので、表示された場合は通常、フィールド名が引数名と異なっていることを意味します。

## 引数を手動で読み取る

ハンドラーは `cmd.Args` を受け取り、自分で引数を読み取ることもできます:

```zig
fn healAll(sender: cmd.Sender, srv: pumpkin.Server, _: cmd.Args) cmd.Result {
    const players = srv.getAllPlayers();
    for (players) |player| player.setHealth(player.getMaxHealth());
    sender.sendMessage(msg.fmt(.green, "Healed {d} players.", .{players.len}));
    return cmd.ok(@intCast(players.len));
}

fn give(_: cmd.Sender, _: pumpkin.Server, args: cmd.Args) cmd.Result {
    const targets = cmd.get(args, "targets", .players) orelse return cmd.fail("nobody to give to");
    const amount = cmd.int(args, "amount") orelse 1;
    _ = targets;
    _ = amount;
    return cmd.ok(1);
}
```

`cmd.get(args, name, kind)` は、その種類として解析されていれば引数を返し、そうでなければ `null` を返します。`cmd.int` と `cmd.float` は、数値の引数を `i64` または `f64` として読み取ります。

## 引数のエラー

`cmd.typed` は、必須フィールドがない場合や引数でフィールドを埋められない場合に `cmd.bad_argument` を呼び出します。このフックを置き換えると、エラーの翻訳や表示の変更ができます。フックは送信者、引数名、`cmd.Problem`（`.missing`、`.out_of_range`、`.not_whole`、`.not_one_player` のいずれか）を受け取ります。

```zig
pub fn onLoad(_: pumpkin.Context) !void {
    cmd.bad_argument = argumentError;
}

fn argumentError(_: cmd.Sender, name: []const u8, problem: cmd.Problem) cmd.Result {
    return cmd.failWith(msg.fmt(.red, "Invalid {s}: {s}", .{ name, @tagName(problem) }));
}
```

フックは `cmd.Result` を返します。`cmd.failWith` はスタイル付きのテキストコンポーネントを受け取り、`cmd.fail` はプレーンテキストを受け取ります。一部のエラーだけ独自に扱う場合には `cmd.defaultBadArgument` が利用できます。

## 候補

クライアントはプレイヤー名などの組み込みの引数型をすでに補完します。プラグインだけが知っている値については、引数に `suggest` 関数を設定します:

```zig
.argument("kit", .{ .string = .single_word }, .{ .run = giveKit, .suggest = suggestKits }),

fn suggestKits(_: cmd.Sender, _: pumpkin.Server, request: pumpkin.command.SuggestionRequest) pumpkin.command.CommandSuggestions {
    return cmd.suggestions(request, &.{ "starter", "builder", "warrior" });
}
```

`cmd.suggestions` は、プレイヤーがこれまでに入力した内容に大文字と小文字を区別して前方一致する値を候補として提示します。

`examples/heal.zig` には、`cmd.typed` で引数を読み取るコマンドツリーがあります。

## 引数ありと引数なしのコマンド

`run` は、コマンドに有効な引数なしの形式がある場合はルートに、ほかの形式にはそれぞれの引数ノードに置きます。`examples/heal.zig` では、`/heal` は送信者を回復し、`/heal <target> [amount]` は別のプレイヤーを選びます。コマンドはコンソールからも実行できるため、ルートのハンドラーは `sender.asPlayer()` を確認します。

独自の引数エラーフックが処理しないケースには `cmd.defaultBadArgument(sender, name, problem)` を使ってください。フックが変えるのは型付き引数のエラーで、コマンド自身のロジックでの失敗は引き続き `cmd.fail` または `cmd.failWith` を直接返します。

## 後から返信するコマンド {#commands-that-reply-later}

コマンドのコールバックでは `cmd.Result` を返します。時間のかかるリクエストでは、`sender.asPlayer()` を確認し、リクエストを受け付けたことを伝えて UUID を[予約したタスク](./async)に渡します。返信する前にプレイヤーを再び検索してください。その場合、コマンドの成功結果はリクエストが受け付けられたことを意味します。後から起きた失敗は別に報告してください。

宣言型のコマンドは `onLoad` より前に登録されます。実行時にコマンドツリーを変更する場合は、変更後に `ctx.reloadCommandsForEveryone()` を呼び出して、接続中のクライアントを更新してください。
