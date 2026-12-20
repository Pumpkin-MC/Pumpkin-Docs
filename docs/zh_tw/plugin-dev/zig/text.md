# 文字

聊天訊息、標題、物品名稱與選單標題都是文字元件。`pumpkin.msg` 會從結構常值建構它們，因此即使是包含多種樣式的訊息，也只需要一個運算式。

## 純文字與格式化文字

<!-- #region example -->
```zig
const msg = pumpkin.msg;

player.sendSystemMessage(msg.plain("Hello!"), false);
player.sendSystemMessage(msg.fmt(.gold, "You have {d} coins.", .{coins}), false);
player.sendSystemMessage(msg.fmt(null, "Welcome back, {s}.", .{player.getName()}), false);
```
<!-- #endregion example -->

`msg.plain` 會建立沒有樣式的文字。`msg.fmt` 接受顏色、`std.fmt` 格式字串及其引數。將顏色傳入 `null` 可保留預設值。

`sendSystemMessage` 的第二個參數為 `true` 時，會將訊息顯示在快捷欄上方，而不是顯示在聊天中。

## 帶樣式的文字

`msg.build` 會將一串文字片段連接成一個元件。每個片段只需要設定它用到的樣式：

```zig
sender.sendMessage(msg.build(&.{
    .{ .text = "[Shop] ", .color = .gold, .bold = true },
    .{ .text = "Click to open", .underlined = true, .click = .{ .run_command = "/shop" }, .hover = "Opens the shop" },
}));
```

以下是文字片段可以設定的欄位：

| 欄位 | 效果 |
| --- | --- |
| `text` | 文字本身。 |
| `translate` | 翻譯鍵，例如 `"block.minecraft.stone"`，會以玩家的語言顯示。它會取代 `text`。 |
| `color` | 16 種命名顏色之一：`.black`、`.dark_blue`、`.dark_green`、`.dark_aqua`、`.dark_red`、`.dark_purple`、`.gold`、`.gray`、`.dark_gray`、`.blue`、`.green`、`.aqua`、`.red`、`.light_purple`、`.yellow` 與 `.white`。 |
| `rgb` | 任意顏色，例如 `.{ .r = 255, .g = 128, .b = 0 }`。它優先於 `color`。 |
| `bold`、`italic`、`underlined`、`strikethrough`、`obfuscated` | 用 `true` 或 `false` 開啟或關閉樣式。 |
| `click` | 點選時的行為：`.run_command`、`.suggest_command`、`.open_url`、複製到剪貼簿的 `.copy`，或用於書本的 `.change_page`。 |
| `hover` | 滑鼠停留片段上時顯示的文字。 |
| `insertion` | 按住 Shift 點選片段時插入聊天輸入框的文字。 |
| `font` | 來自資源包的字型。 |

當 API 接受單一元件時，`msg.span` 會將一個片段轉換為一個元件。

## 直接使用元件

`msg` 建構的一切都是 `pumpkin.TextComponent`。對於 `msg` 未涵蓋的內容，例如帶引數的翻譯，生成的 `pumpkin.text` 介面可以直接操作元件：

```zig
const name = pumpkin.TextComponent.text(player.getName());
const joined = pumpkin.TextComponent.translate("multiplayer.player.joined", &.{name});
joined.colorNamed(.yellow);
```

`examples/hello.zig` 會建構一則帶樣式的加入訊息。

## 物品、選單與提示中的樣式

省略的樣式為 `null`，表示交由父元件決定。將樣式明確設為 `false` 會將它關閉。透過 `item.Spec` 建構的物品與選單圖示，其名稱與描述預設不使用斜體；設定規格的 `italic` 欄位即可變更此預設值，或在特定片段上覆寫它：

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

[提示](./prompts)會將相同的片段用於問題、驗證訊息與選項標籤。選項會提供自己的指令點選動作；其標籤的顏色、樣式與懸停文字會保留。

`Span.hover` 是純文字。若要使用帶樣式的懸停文字，請直接建構元件，並呼叫 `component.hoverShowText(msg.build(spans))`。`.click = .{ .copy = "text" }` 動作會將文字複製到玩家的剪貼簿；它不會複製元件。

`TextComponent.toJson()` 會返回對目前回呼有效的 JSON 文字，而 `TextComponent.fromJson(json)` 會返回 `.ok` 元件或 `.err` 訊息。在保留序列化文字供另一個回呼使用之前，請先將其複製到[自有記憶體](./memory)。

## 在 v0.2 中廣播

```zig
pumpkin.msg.broadcast(server, "Maintenance in five minutes.");
server.broadcastMessage(pumpkin.msg.plain("Welcome!"), pumpkin.msg.plain("Guide"));
```

第一行會向每位線上玩家傳送純文字系統訊息。第二行會將訊息與發送者傳給聊天 API。它會消耗兩個元件，即使使用 `broadcastMessageAsync` 也一樣。如果你需要再次傳送同一則訊息，請建構新的元件。
