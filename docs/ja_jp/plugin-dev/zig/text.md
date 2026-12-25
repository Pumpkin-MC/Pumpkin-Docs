# テキスト

チャットメッセージ、タイトル、アイテム名、メニューのタイトルはすべてテキストコンポーネントです。`pumpkin.msg` は構造体リテラルからこれらを組み立てるので、複数のスタイルを持つメッセージも 1 つの式で表せます。

## プレーンテキストと整形済みテキスト

<!-- #region example -->
```zig
const msg = pumpkin.msg;

player.sendSystemMessage(msg.plain("Hello!"), false);
player.sendSystemMessage(msg.fmt(.gold, "You have {d} coins.", .{coins}), false);
player.sendSystemMessage(msg.fmt(null, "Welcome back, {s}.", .{player.getName()}), false);
```
<!-- #endregion example -->

`msg.plain` はスタイルのないテキストを作ります。`msg.fmt` は色、`std.fmt` の書式文字列、その引数を受け取ります。色に `null` を渡すとデフォルトのままになります。

`sendSystemMessage` の 2 番目の引数が `true` の場合は、チャットではなくホットバーの上にメッセージを表示します。

## スタイル付きテキスト

`msg.build` はスパンのリストを 1 つのコンポーネントにまとめます。各スパンは必要なスタイルだけを設定します:

```zig
sender.sendMessage(msg.build(&.{
    .{ .text = "[Shop] ", .color = .gold, .bold = true },
    .{ .text = "Click to open", .underlined = true, .click = .{ .run_command = "/shop" }, .hover = "Opens the shop" },
}));
```

スパンで設定できるフィールドは次のとおりです:

| フィールド | 効果 |
| --- | --- |
| `text` | テキスト自体。 |
| `translate` | `"block.minecraft.stone"` のような翻訳キーで、プレイヤーの言語で表示されます。`text` を置き換えます。 |
| `color` | 16 種類の名前付きカラーのいずれか: `.black`、`.dark_blue`、`.dark_green`、`.dark_aqua`、`.dark_red`、`.dark_purple`、`.gold`、`.gray`、`.dark_gray`、`.blue`、`.green`、`.aqua`、`.red`、`.light_purple`、`.yellow`、`.white`。 |
| `rgb` | 任意の色。例: `.{ .r = 255, .g = 128, .b = 0 }`。`color` より優先されます。 |
| `bold`、`italic`、`underlined`、`strikethrough`、`obfuscated` | スタイルを有効または無効にする `true` または `false`。 |
| `click` | クリックしたときの動作: `.run_command`、`.suggest_command`、`.open_url`、クリップボードへコピーする `.copy`、本の中での `.change_page`。 |
| `hover` | スパンの上にカーソルを置いたときに表示されるテキスト。 |
| `insertion` | スパンを Shift+クリックしたときにチャット入力欄へ挿入されるテキスト。 |
| `font` | リソースパックのフォント。 |

単一のコンポーネントを受け取る API では、`msg.span` で 1 つのスパンを 1 つのコンポーネントに変換します。

## コンポーネントを直接使う

`msg` が組み立てるものはすべて `pumpkin.TextComponent` です。引数付きの翻訳など `msg` が扱わない内容には、生成された `pumpkin.text` インターフェースでコンポーネントを直接操作します:

```zig
const name = pumpkin.TextComponent.text(player.getName());
const joined = pumpkin.TextComponent.translate("multiplayer.player.joined", &.{name});
joined.colorNamed(.yellow);
```

`examples/hello.zig` はスタイル付きの参加メッセージを組み立てます。

## アイテム、メニュー、プロンプトのスタイル

省略したスタイルは `null` で、親コンポーネントが決めるという意味になります。スタイルを `false` に設定すると明示的に無効になります。`item.Spec` で組み立てたアイテムとメニューのアイコンの名前と説明文は、デフォルトで斜体になりません。このデフォルトを変えるには仕様の `italic` フィールドを設定するか、特定のスパンで上書きしてください:

```zig
const label = item.build(.{
    .id = "minecraft:name_tag",
    .italic = true,
    .name = &.{
        .{ .text = "Vault " },
        .{ .text = "1", .italic = false, .color = .gold },
    },
});
```

[プロンプト](./prompts)も質問、検証メッセージ、選択肢のラベルに同じスパンを使います。選択肢は独自のコマンドのクリック操作を提供し、ラベルの色、スタイル、ホバーテキストはそのまま残ります。

`Span.hover` はプレーンテキストです。スタイル付きのホバーにするには、コンポーネントを直接組み立て、`component.hoverShowText(msg.build(spans))` を呼び出します。`.click = .{ .copy = "text" }` の操作はテキストをプレイヤーのクリップボードにコピーするだけで、コンポーネントを複製するわけではありません。

`TextComponent.toJson()` は現在のコールバックで有効な JSON テキストを返し、`TextComponent.fromJson(json)` は `.ok` のコンポーネントまたは `.err` のメッセージを返します。別のコールバック用に保持する前に、シリアライズしたテキストを[所有メモリ](./memory)にコピーしてください。

## v0.2 でのブロードキャスト

```zig
pumpkin.msg.broadcast(server, "Maintenance in five minutes.");
server.broadcastMessage(pumpkin.msg.plain("Welcome!"), pumpkin.msg.plain("Guide"));
```

1 行目はプレーンテキストのシステムメッセージをオンラインの各プレイヤーに送ります。2 行目はメッセージと送信者をチャット API に渡します。`broadcastMessageAsync` を使う場合も含め、両方のコンポーネントを消費します。同じメッセージをもう一度送る必要がある場合は、新しいコンポーネントを組み立ててください。
