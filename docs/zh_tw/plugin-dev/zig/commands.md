# 指令

註冊 `/hello` 之後，只要玩家輸入 `/he`，Minecraft 就能立刻提示這條指令。這是因為 Pumpkin 會把透過 `pumpkin.cmd` 宣告的指令樹傳送給用戶端。伺服器在呼叫你的處理函式之前會先解析完整的指令。

## 第一個指令

`pub const commands` 中列出的指令會在 `onLoad` 執行之前註冊：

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

`names` 中的第一個項目是指令的名稱，其餘是別名，因此這條指令同時回應 `/hello` 和 `/hi`。

如果你重新命名插件，請把 `my-zig-plugin:command.hello` 的前綴改成與 `metadata.name` 一致。這兩個名稱使用同一條權限。伺服器的權限設定優先於指令規格中的預設值。

| `.default` | 預設情況下誰可以執行這條指令 |
| --- | --- |
| `.allow`（預設值） | 所有人 |
| `.deny` | 無人 |
| `.{ .op = .two }` | 2 級或以上的管理員 |

如果你自行註冊權限，請設定 `.register_permission = false`。這樣指令的 `description` 和 `default` 就不會改動該權限。

根權限適用於整棵指令樹。子節點沒有單獨的權限欄位；請在子節點的處理函式中檢查任何額外的存取規則。

處理函式以 `cmd.ok(n)` 結束（其中 `n` 是指令的結果），或以 `cmd.fail("...")` 結束（將訊息作為錯誤顯示給傳送者）。

指令也可以在之後註冊，例如在 `onLoad` 中或任何能取得插件上下文的地方，透過 `try cmd.register(ctx, spec)` 進行。

## 如果主控台執行這條指令會怎樣？

主控台有名稱，因此問候語在那裡也能運作。但它沒有經驗等級。把上面的 `hello` 換成下面這個版本，看看 `sender.asPlayer()` 如何處理這種差異。

<!-- #region sender -->
```zig
fn hello(sender: cmd.Sender, _: pumpkin.Server, _: cmd.Args) cmd.Result {
    const player = sender.asPlayer() orelse return cmd.fail("Run this command in game");
    sender.sendMessage(msg.fmt(.gold, "XP level: {d}", .{player.getExperienceLevel()}));
    return cmd.ok(1);
}
```
<!-- #endregion sender -->

在遊戲內執行 `/hi`，將數字與經驗條上方的等級比較。然後在伺服器主控台輸入 `hello`。由於 `asPlayer()` 傳回 `null`，主控台會收到錯誤訊息。這項檢查應放在任何需要玩家的程式碼之前。

## 引數

引數和固定單詞放在 `then` 中，並且它們各自都可以有自己的 `then`。任何帶有 `run` 的節點都是一條完整指令：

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

這棵樹接受 `/heal <target>`、`/heal <target> <amount>` 和 `/heal all`。單獨的 `/heal` 會被拒絕，因為根節點沒有 `run`。

`.argument` 的第二個引數是引數的型別。以下是最常用的型別：

| 型別 | 接受內容 |
| --- | --- |
| `.players` | 玩家名稱，或 `@a`、`@p` 等選擇器 |
| `.{ .integer = .{ min, max } }` | 整數。任一界限都可以為 `null`；`.long` 接受 64 位元整數。 |
| `.{ .float = .{ min, max } }` | 小數。`.double` 接受範圍更寬的浮點值。 |
| `.bool` | `true` 或 `false` |
| `.{ .string = .single_word }` | 單個單詞。`.quotable` 還接受帶引號的字串，`.greedy` 則接收該行的剩餘部分。 |
| `.block_pos`、`.position3d` | 座標，包括 `~ ~1 ~` 這樣的相對座標 |
| `.gamemode` | 遊戲模式 |
| `.item`、`.block_state` | 物品或方塊 |

用戶端會在玩家輸入時檢查界限，伺服器則在解析指令時檢查。`heal` 處理函式永遠不會收到小於 0.5 的數量。

`pumpkin.command.ArgumentType` 中的型別並非都能使用。`cmd.isSupported` 會指出哪些型別可用；在 `pub const commands` 中使用任何其他型別都會導致編譯錯誤。使用執行階段註冊時，`cmd.register` 會改為傳回 `error.UnsupportedArgument`；被拒絕的權限註冊會傳回 `error.PermissionRejected`。若要讀取該行的剩餘部分，請使用 `.{ .string = .greedy }`。

## 使用 `cmd.typed` 讀取引數

`cmd.typed` 包裝一個第三個引數為結構體的處理函式，並從同名引數填充每個欄位：

```zig
fn heal(sender: cmd.Sender, _: pumpkin.Server, args: struct { target: pumpkin.Player, amount: ?f32 }) cmd.Result {
    if (args.amount) |amount| args.target.heal(amount) else args.target.setHealth(args.target.getMaxHealth());
    sender.sendMessage(msg.fmt(.green, "Healed {s}.", .{args.target.getName()}));
    return cmd.ok(1);
}
```

未提供對應引數時，可選欄位為 `null`；帶有預設值的欄位（例如 `amount: f32 = 4`）則採用預設值。這就是為什麼在上面的指令樹中，一個處理函式可以同時服務 `/heal <target>` 和 `/heal <target> <amount>`。

欄位按型別與引數匹配。整數欄位讀取整數或長整數引數，浮點欄位可以讀取整數或浮點引數。即使浮點引數的值是整數（例如 `2.0`），整數欄位也會拒絕它；請為此使用 `.integer` 或 `.long` 節點。無法裝入欄位的值會導致指令失敗。`pumpkin.Player` 欄位要求引數恰好匹配一名玩家。由於 `.players` 也接受選擇器，當有多名玩家線上時，`/heal @a` 會失敗並提示 `'target' has to be exactly one player`。若要接受任意數量的玩家，請使用 `[]const pumpkin.Player`。其他所有型別也同樣按型別匹配：`bool`、用於文字的 `[]const u8`、`pumpkin.common.BlockPos`、`pumpkin.common.GameMode` 等等。如果某個欄位的型別沒有任何引數能生成，就會造成編譯錯誤。

如果非可選欄位沒有對應的引數，指令會失敗並提示 `missing argument 'name'`。在正確的指令樹中這不會發生，因此看到該錯誤通常意味著欄位的名稱與引數的名稱不一致。

## 手動讀取引數

處理函式也可以接受 `cmd.Args` 並自行讀取引數：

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

`cmd.get(args, name, kind)` 在該引數按指定型別解析時傳回它，否則傳回 `null`。`cmd.int` 和 `cmd.float` 會將任意數字引數分別讀取為 `i64` 或 `f64`。

## 引數錯誤

當必需欄位缺失或引數無法填充該欄位時，`cmd.typed` 會呼叫 `cmd.bad_argument`。替換這個鉤子即可翻譯錯誤或重新設定錯誤的樣式。它接收傳送者、引數名稱和一個 `cmd.Problem`：`.missing`、`.out_of_range`、`.not_whole` 或 `.not_one_player`。

```zig
pub fn onLoad(_: pumpkin.Context) !void {
    cmd.bad_argument = argumentError;
}

fn argumentError(_: cmd.Sender, name: []const u8, problem: cmd.Problem) cmd.Result {
    return cmd.failWith(msg.fmt(.red, "Invalid {s}: {s}", .{ name, @tagName(problem) }));
}
```

該鉤子傳回 `cmd.Result`。`cmd.failWith` 接受帶樣式的文字元件，而 `cmd.fail` 接受純文字。當只有部分錯誤需要自訂處理時，仍可使用 `cmd.defaultBadArgument`。

## 建議

用戶端已經會補全玩家名稱等內建引數型別。對於只有你的插件知道的值，可以為引數提供一個 `suggest` 函式：

```zig
.argument("kit", .{ .string = .single_word }, .{ .run = giveKit, .suggest = suggestKits }),

fn suggestKits(_: cmd.Sender, _: pumpkin.Server, request: pumpkin.command.SuggestionRequest) pumpkin.command.CommandSuggestions {
    return cmd.suggestions(request, &.{ "starter", "builder", "warrior" });
}
```

`cmd.suggestions` 會提供與玩家目前已輸入內容前綴匹配的值，匹配時區分大小寫。

`examples/heal.zig` 包含一棵透過 `cmd.typed` 讀取引數的指令樹。

## 帶引數和不帶引數的指令

當指令有實用的無引數形式時，請把 `run` 放在根節點上，並把其他形式的 `run` 放在引數節點上。在 `examples/heal.zig` 中，`/heal` 治療傳送者，而 `/heal <target> [amount]` 選擇另一名玩家。根處理函式會檢查 `sender.asPlayer()`，因為指令也可能來自主控台。

對於自訂引數錯誤鉤子未處理的情況，請使用 `cmd.defaultBadArgument(sender, name, problem)`。該鉤子改變的是型別化引數錯誤；指令自身邏輯中的失敗仍然直接傳回 `cmd.fail` 或 `cmd.failWith`。

## 稍後回覆的指令 {#commands-that-reply-later}

在指令回呼期間傳回一個 `cmd.Result`。對於較慢的請求，檢查 `sender.asPlayer()`，確認已接受請求，並把 UUID 傳給[已排程任務](./async)。回覆前請重新查找玩家。此時成功的指令結果只表示請求已被接受。任何後續失敗都應單獨報告。

宣告式指令在 `onLoad` 之前註冊。如果你在執行階段修改指令樹，請在修改後呼叫 `ctx.reloadCommandsForEveryone()` 重新整理已連線的用戶端。
