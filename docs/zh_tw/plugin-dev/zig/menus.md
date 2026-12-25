# 選單

`pumpkin.menu` 會將物品欄畫面變成選單。你在其中放置物品作為按鈕，點選按鈕就會呼叫你的函式。欄位預設為鎖定，`free` 用來選擇像箱子一樣可自由存取的欄位。

## 設定

選單透過監聽幾個物品欄事件來運作，因此插件必須呼叫一次 `menu.listen`，通常在 `onLoad` 中：

```zig
pub fn onLoad(ctx: pumpkin.Context) !void {
    pumpkin.menu.listen(ctx);
}
```

## 開啟選單

這個插件新增一個 `/shop` 指令，開啟只有一個按鈕的選單：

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

`screen` 是要顯示的物品欄類型，預設為 `.generic_9x3`，即三列的箱子。`.generic_9x1` 到 `.generic_9x6` 提供一至六列，`.generic_3x3` 是發射器，`.hopper` 是漏斗。`title` 由[文字片段](./text)組成。

欄位從左上角開始編號，從 0 起逐列遞增，因此欄位 13 位於三列箱子的正中央。`fill` 是選用項目。設定後，它會填滿沒有按鈕、沒有現有物品堆疊且不是自由欄位的欄位。省略它則讓未使用的欄位保持空白。

圖示是 [`item.Spec`](./items)，因此可以是 `item.build` 能建構的任何內容：帶有 `count` 的物品 ID、由文字片段組成的 `name` 與 `lore`、附魔等。與原版自訂名稱不同，除非你設定 `italic`，否則名稱與描述不會以斜體顯示。

> [!NOTE] 注意
> 較舊的 Pumpkin 版本只為 `.generic_9x1` 提供五個欄位。包含[插件 GUI 修正](https://github.com/Pumpkin-MC/Pumpkin/pull/4157)的版本會提供全部九個欄位，並正確對應玩家物品欄。測試這些選單時，請使用相容的伺服器版本。

## 處理點選

點選處理函式會收到 `menu.Click`，其中包含點選的 `player`、`server`、`slot`、點選 `type`（例如 `.left`、`.right`、`.shift_left` 或 `.number_key`）以及按鈕的 `data`。

`data` 是你為每個按鈕選擇的數字。它讓多個按鈕共用一個處理函式，這正是執行階段建構的選單常見的運作方式，例如玩家清單或傳送點清單：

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

按鈕可以放在堆疊上，因為 `menu.open` 會在返回前複製它需要的內容。名稱保留在各自的陣列中：在迴圈內寫的 `&.{ ... }` 會指向下一輪迴圈重複使用的記憶體，導致每個按鈕都顯示最後一個名稱。

輔助函式不會保留規格來重建選單。玩家可以變更自由欄位的內容，但若要變更按鈕或版面配置，必須用新的規格再次開啟選單。開啟選單會取代玩家目前已開啟的選單。

## 自由欄位與現有物品

在 `free` 中列出欄位編號，即可讓玩家把物品放進去並取回。其他欄位會保持鎖定。放在自由欄位中的按鈕會成為它的起始物品，其點選處理函式不會執行。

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

`stacks` 會在按鈕之後將現有物品控制代碼放入指定的欄位。`open` 會消耗這些控制代碼；如果插件的其他部分仍擁有原始物品，請使用 `item.copy`。請將儲存的物品放在自由欄位中，以免它們取代鎖定按鈕的圖示，同時讓按鈕的處理函式仍保持啟用。

`menu.items(player)` 會返回選單擁有的物品欄，在 `on_close` 內也可使用。請在會話釋放前讀取它；不要對它呼叫 `deinit()`，也不要在選單關閉後繼續保留它。當內容需要在關閉後繼續存在時，請將其複製到你的儲存所用的分配器。

在有自由欄位的選單中，從玩家物品欄按住 Shift 點選以及連點收集都會被封鎖，因此這些操作無法把物品放進鎖定欄位或收集選單按鈕。從自由欄位按住 Shift 點選取出則是允許的。

> [!WARNING] 警告
> 自由欄位不會自動儲存或歸還其內容。儲存插件必須在 `on_close` 中讀取並持久化它們。垃圾桶範例會刻意丟棄這些內容。在存放貴重物品之前，請在你的伺服器上檢查轉移與關閉行為。

## 關閉

當玩家關閉選單、另一個選單取代它，以及玩家離開伺服器時，都會呼叫 `on_close`：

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

`menu.isOpen(player)` 會告訴你玩家是否開啟了插件的某個選單。

`examples/menu.zig` 包含 `/colors`，以及帶有自由欄位的 `/trash` 選單。

在 `on_close` 內，`menu.isOpen(player)` 可能已經是 `false`，但 `menu.items(player)` 仍會返回正在關閉的物品欄。請在開啟另一個選單之前讀取欄位。一旦新的會話存在，`items` 會優先使用它。

## 帶頁面的倉庫 {#a-vault-with-pages}

`examples/vault.zig` 結合了選單、設定與玩家資料。`/vault` 會開啟第一頁，`/vault <page>` 則開啟指定編號的頁面，從 1 開始。每頁有 45 個儲存欄位，以及一列鎖定的底部列用於導覽。

**All pages** 會開啟一個選擇器，顯示每頁已使用的欄位數量與總容量。直接選擇某一頁，或使用 Previous、Next 與 Back。終界箱按鈕會在儲存目前倉庫頁面後開啟玩家的終界箱。

插件會建立 `plugins/data/example-vault/config.toml`：

```toml
pages = 5
```

將 `pages` 設定為 1 到 45，並重新啟動插件即可套用。五頁提供 225 個欄位；45 頁提供 2,025 個。調低此設定後，已使用的高編號頁面仍可存取，直到它們被清空。現有的倉庫檔案會繼續運作。

此範例在建構下一個檢視前會儲存目前頁面，並在關閉時再次儲存。它的 JSON 物品編碼屬於範例本身，而不是 `menu` 或 `item.copy`。[玩家資料](./player-data)說明儲存的儲存間隔與檔案行為。

## 在請求後更新選單

在開始[背景工作](./async)之前，先儲存玩家 UUID 與目前開啟選單的識別碼。完成時，重新查詢玩家並確認同一個選單仍然開啟。在回應到達前，玩家可能已經關閉畫面或開啟不同的商店。套用購買前，請重新檢查價格、餘額與物品欄空間。
