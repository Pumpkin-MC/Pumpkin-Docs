# メニュー

`pumpkin.menu` はインベントリ画面をメニューにします。アイテムをボタンとして配置し、ボタンをクリックすると自分の関数が呼び出されます。スロットはデフォルトでロックされ、`free` でチェストのように動作するスロットを選択します。

## 準備

メニューはいくつかのインベントリイベントを待ち受けることで動作するため、プラグインは通常 `onLoad` の中で `menu.listen` を一度呼び出す必要があります:

```zig
pub fn onLoad(ctx: pumpkin.Context) !void {
    pumpkin.menu.listen(ctx);
}
```

## メニューを開く

このプラグインは、ボタンを 1 つ持つメニューを開く `/shop` コマンドを追加します:

<!-- #region example -->
```zig [src/main.zig]
const pumpkin = @import("pumpkin");
const cmd = pumpkin.cmd;
const menu = pumpkin.menu;
const msg = pumpkin.msg;

const MyPlugin = struct {
    pub const metadata: pumpkin.Metadata = .{
        .name = "my-zig-plugin",
        .version = "0.1.0",
    };

    pub const commands: []const cmd.Spec = &.{.{
        .names = &.{"shop"},
        .description = "Opens the shop.",
        .permission = "my-zig-plugin:command.shop",
        .run = openShop,
    }};

    pub fn onLoad(ctx: pumpkin.Context) !void {
        menu.listen(ctx);
    }

    fn openShop(sender: cmd.Sender, _: pumpkin.Server, _: cmd.Args) cmd.Result {
        const player = sender.asPlayer() orelse return cmd.fail("only players can shop");
        menu.open(player, .{
            .screen = .generic_9x3,
            .title = &.{.{ .text = "Shop", .color = .gold }},
            .buttons = &.{.{
                .slot = 13,
                .icon = .{
                    .id = "minecraft:diamond",
                    .name = &.{.{ .text = "Buy a diamond", .color = .aqua }},
                    .lore = &.{&.{.{ .text = "Costs 10 coins", .color = .gray }}},
                },
                .on_click = buy,
            }},
            .fill = .{ .id = "minecraft:gray_stained_glass_pane" },
        });
        return cmd.ok(1);
    }

    fn buy(click: menu.Click) void {
        click.player.sendSystemMessage(msg.plain("You bought a diamond."), false);
    }
};

comptime {
    pumpkin.register(MyPlugin);
}
```
<!-- #endregion example -->

`screen` は表示するインベントリの種類で、デフォルトは 3 行のチェストである `.generic_9x3` です。`.generic_9x1` から `.generic_9x6` は 1 行から 6 行、`.generic_3x3` はディスペンサー、`.hopper` はホッパーです。`title` は[テキストスパン](./text)で構成します。

スロットは左上隅から 0 で始まり、行ごとに番号が振られるので、スロット 13 は 3 行のチェストの中央になります。`fill` は省略可能です。設定すると、ボタンも既存のスタックもなく、free でもないスロットを埋めます。未使用のスロットを空のままにするには省略してください。

アイコンは [`item.Spec`](./items) なので、`item.build` が作れるものなら何でも使えます。`count` 付きのアイテム ID、テキストスパンで構成された `name` と `lore`、エンチャントなどです。バニラのカスタム名と違い、`italic` を設定しない限り、名前と説明文は斜体になりません。

> [!NOTE]
> 古い Pumpkin ビルドは `.generic_9x1` に 5 スロットしか割り当てません。[プラグイン GUI の修正](https://github.com/Pumpkin-MC/Pumpkin/pull/4157)を含むビルドでは 9 スロットすべてが提供され、プレイヤーのインベントリも正しく対応付けられます。これらのメニューをテストするときは、対応するサーバービルドを使ってください。

## クリックを処理する

クリックハンドラーは `menu.Click` を受け取ります。これにはクリックした `player`、`server`、`slot`、クリックの `type`（`.left`、`.right`、`.shift_left`、`.number_key` など）、ボタンの `data` が含まれます。

`data` はボタンごとに選べる数値です。複数のボタンで 1 つのハンドラーを共有できるようになります。実行時に組み立てるメニュー、たとえばプレイヤーやワープの一覧では、通常このようにします:

```zig
const colors = [_]msg.Color{ .red, .green, .aqua, .yellow };

fn openColors(player: pumpkin.Player) void {
    var names: [colors.len][1]msg.Span = undefined;
    var buttons: [colors.len]menu.Button = undefined;
    for (&buttons, &names, colors, 0..) |*button, *name, color, i| {
        name.* = .{.{ .text = @tagName(color), .color = color }};
        button.* = .{
            .slot = @intCast(10 + 2 * i),
            .icon = .{ .id = "minecraft:white_wool", .name = name },
            .on_click = pickColor,
            .data = i,
        };
    }
    menu.open(player, .{ .title = &.{.{ .text = "Pick a color" }}, .buttons = &buttons });
}

fn pickColor(click: menu.Click) void {
    const color = colors[click.data];
    click.player.sendSystemMessage(msg.fmt(color, "You picked {s}.", .{@tagName(color)}), false);
}
```

ボタンはスタック上に置けます。`menu.open` が必要なものを戻る前にコピーするからです。名前は専用の配列に保持します。ループ内で `&.{ ... }` と書くと、ループの次の回が再利用するメモリを指すことになり、すべてのボタンが最後の名前を表示してしまいます。

ヘルパーはメニューを再構築するための仕様を保持しません。プレイヤーはフリースロットの中身を変更できますが、ボタンやレイアウトを変更するには、新しい仕様でメニューを開き直してください。メニューを開くと、プレイヤーが開いているメニューが置き換わります。

## フリースロットと既存のアイテム

`free` にスロット番号を列挙すると、プレイヤーがそこにアイテムを置いたり取り出したりできます。その他のスロットはロックされたままです。フリースロットに置かれたボタンは、最初から入っているアイテムになり、そのクリックハンドラーは実行されません。

```zig
menu.open(player, .{
    .title = &.{.{ .text = "Deposit" }},
    .free = &.{ 10, 11, 12 },
    .stacks = &.{.{ .slot = 10, .item = item.copy(saved_stack) }},
    .fill = .{ .id = "minecraft:gray_stained_glass_pane" },
    .on_close = readDeposit,
});

fn readDeposit(_: pumpkin.Server, player: pumpkin.Player) void {
    const slots = menu.items(player) orelse return;
    if (slots.getItem(10)) |stack| {
        std.log.info("Slot 10 contains {d} items", .{stack.getCount()});
    }
}
```

`stacks` は既存のアイテムハンドルを、ボタンの後に特定のスロットへ配置します。`open` はそれらのハンドルを消費するため、プラグインの別の部分が元のハンドルを保持している場合は `item.copy` を使ってください。保存しているアイテムはフリースロットに置いてください。そうすれば、ロックされたボタンのアイコンを置き換えてハンドラーだけが有効なままになることを防げます。

`menu.items(player)` はメニューが所有するインベントリを返し、`on_close` 内でも動作します。セッションが解放される前に読み取ってください。それに対して `deinit()` を呼び出したり、メニューが閉じた後に保持したりしないでください。閉じた後も残す必要がある内容は、ストアのアロケーターにコピーしてください。

フリースロットのあるメニューでは、プレイヤーのインベントリからの Shift+クリックとダブルクリックでの一括収集が禁止されるため、ロックされたスロットにアイテムを置いたりボタンを回収したりできません。フリースロットからの Shift+クリックは許可されます。

> [!WARNING]
> フリースロットは中身を自動で保存したり返却したりしません。ストレージプラグインは `on_close` で中身を読み取って保存する必要があります。ゴミ箱の例では意図的に破棄しています。貴重なアイテムを保存する前に、サーバー上で移動と閉じる動作を確認してください。

## 閉じる

`on_close` は、プレイヤーがメニューを閉じたとき、別のメニューに置き換えられたとき、プレイヤーがサーバーから退出したときに呼び出されます:

```zig
menu.open(player, .{
    .title = &.{.{ .text = "Settings" }},
    .buttons = &buttons,
    .on_close = saveSettings,
});

fn saveSettings(_: pumpkin.Server, player: pumpkin.Player) void {
    std.log.info("{s} closed the settings", .{player.getName()});
}
```

`menu.isOpen(player)` は、プレイヤーがこのプラグインのメニューを開いているかどうかを返します。

`examples/menu.zig` には `/colors` と、フリースロットを持つ `/trash` メニューがあります。

`on_close` 内では、`menu.isOpen(player)` がすでに false でも、`menu.items(player)` が閉じたインベントリを返すことがあります。別のメニューを開く前にスロットを読んでください。新しいセッションが存在するようになると、`items` はそちらを優先します。

## ページ付きの金庫 {#a-vault-with-pages}

`examples/vault.zig` はメニュー、設定、プレイヤーデータを組み合わせています。`/vault` で最初のページが開き、`/vault <page>` で 1 から始まる番号付きのページが開きます。各ページには 45 個の収納スロットと、ナビゲーション用にロックされた最下段があります。

**すべてのページ** は、各ページの使用スロット数と総容量を表示する選択画面を開きます。ページを直接選ぶか、Previous（前へ）、Next（次へ）、Back（戻る）を使います。エンダーチェストのボタンは、現在の金庫ページを保存した後にプレイヤーのエンダーチェストを開きます。

プラグインは `plugins/data/example-vault/config.toml` を作成します:

```toml
pages = 5
```

`pages` は 1 から 45 の間で設定し、適用するにはプラグインを再起動します。5 ページで 225 スロット、45 ページで 2,025 スロットになります。設定を減らしても、中身がある上位のページは空になるまでアクセスできます。既存の金庫ファイルはそのまま動作します。

この例では、次の画面を組み立てる前に現在のページを保存し、閉じるときにも再び保存します。JSON のアイテムエンコードは `menu` や `item.copy` のものではなく、この例独自のものです。[プレイヤーデータ](./player-data)では、ストアの保存間隔とファイルの挙動を説明しています。

## リクエスト後にメニューを更新する

[バックグラウンド処理](./async)を開始する前に、プレイヤーの UUID と開いているメニューの識別子を保存します。完了時にプレイヤーを検索し、同じメニューがまだ開いているか確認します。返信が届く前に、プレイヤーが画面を閉じたり別のショップを開いたりする可能性があります。購入を適用する前に、価格、残高、インベントリの空きを再確認してください。
