# 指令

註冊 `/hello` 後，只要輸入 `/he`，Minecraft 就會提示你補全這條指令。這是因為 Pumpkin 會將你用 `pumpkin.cmd` 宣告的指令樹傳送給用戶端。伺服器會先解析完整的指令，再呼叫處理函式。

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

`names` 中的第一個條目是指令名稱，其餘為別名，因此 `/hello` 和 `/hi` 都能觸發此指令。

如果重新命名插件，請將 `my-zig-plugin:command.hello` 的字首改為與 `metadata.name` 一致。指令名稱和別名共用同一權限。伺服器的權限設定優先於指令中的預設值。

| `.default` | 預設可執行指令的玩家 |
| --- | --- |
| `.allow`（預設） | 所有人 |
| `.deny` | 無人 |
| `.{ .op = .two }` | 二級及以上的管理員 |

如果自行註冊權限，請設定 `.register_permission = false`。此時指令中的 `description` 和 `default` 不會更改該權限。

根權限適用於整棵指令樹。子節點沒有單獨的權限欄位；請在它們的處理函式中檢查任何額外的存取規則。

處理函式以 `cmd.ok(n)` 結束，其中 `n` 是指令結果；也可以以 `cmd.fail("...")` 結束，將訊息作為錯誤顯示給傳送者。

也可以在之後透過 `try cmd.register(ctx, spec)` 註冊指令，例如在 `onLoad` 中或任何具有插件上下文的位置。

## 從主控台執行指令會怎樣？

主控台也有名稱，因此同樣能收到問候，但它沒有經驗等級。將上面的 `hello` 換成以下函式，看看 `sender.asPlayer()` 如何處理這種情況。

<!-- #region sender -->
```zig
fn hello(sender: cmd.Sender, _: pumpkin.Server, _: cmd.Args) cmd.Result {
    const player = sender.asPlayer() orelse return cmd.fail("Run this command in game");
    sender.sendMessage(msg.fmt(.gold, "XP level: {d}", .{player.getExperienceLevel()}));
    return cmd.ok(1);
}
```
<!-- #endregion sender -->

在遊戲中輸入 `/hi`，將結果與經驗條上方的等級比較。再到伺服器主控台輸入 `hello`。此時 `asPlayer()` 傳回 `null`，主控台會顯示錯誤訊息。請在執行任何依賴玩家的操作前完成這項檢查。

## 引數

引數和固定單詞放在 `then` 中，每個節點又可以有自己的 `then`。任何帶有 `run` 的節點都是一條完整指令：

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

`.argument` 的第二個引數是引數型別。最常見的型別如下：

| 型別 | 接受內容 |
| --- | --- |
| `.players` | 玩家名稱，或 `@a`、`@p` 等選擇器 |
| `.{ .integer = .{ min, max } }` | 整數。任一界限都可以為 `null`；`.long` 接受 64 位整數。 |
| `.{ .float = .{ min, max } }` | 小數。`.double` 接受範圍更寬的浮點值。 |
| `.bool` | `true` 或 `false` |
| `.{ .string = .single_word }` | 單個單詞。`.quotable` 還接受帶引號的字串，`.greedy` 則接收該行的剩餘部分。 |
| `.block_pos`、`.position3d` | 座標，包括 `~ ~1 ~` 這樣的相對座標 |
| `.gamemode` | 遊戲模式 |
| `.item`、`.block_state` | 物品或方塊 |

玩家輸入時，用戶端會檢查界限；解析指令時，伺服器也會檢查。`heal` 處理函式永遠不會收到小於 0.5 的數量。

`pumpkin.command.ArgumentType` 中的型別並非都能使用。`cmd.isSupported` 會指出哪些型別可用，在 `pub const commands` 中使用任何其他型別都會造成編譯錯誤。執行階段註冊時，`cmd.register` 會改為返回 `error.UnsupportedArgument`；權限註冊被拒絕時則返回 `error.PermissionRejected`。若要讀取該行的剩餘部分，請使用 `.{ .string = .greedy }`。

## 使用 `cmd.typed` 讀取引數

`cmd.typed` 包裝第三個引數為結構的處理函式，並從同名引數填充每個欄位：

```zig
fn heal(sender: cmd.Sender, _: pumpkin.Server, args: struct { target: pumpkin.Player, amount: ?f32 }) cmd.Result {
    if (args.amount) |amount| args.target.heal(amount) else args.target.setHealth(args.target.getMaxHealth());
    sender.sendMessage(msg.fmt(.green, "Healed {s}.", .{args.target.getName()}));
    return cmd.ok(1);
}
```

未提供對應引數時，可選欄位為 `null`；具有預設值的欄位（例如 `amount: f32 = 4`）則採用預設值。因此，在上面的指令樹中，一個處理函式可以同時處理 `/heal <target>` 和 `/heal <target> <amount>`。

欄位按型別與引數匹配。整數欄位讀取整數或長整數引數，浮點欄位可以讀取整數或浮點引數。即使浮點引數的值是整數（例如 `2.0`），整數欄位也會拒絕它；請改用 `.integer` 或 `.long` 節點。無法裝入欄位的值會導致指令失敗。`pumpkin.Player` 欄位要求引數恰好匹配一名玩家。由於 `.players` 也接受選擇器，在有多名玩家線上時，`/heal @a` 會失敗並提示 `'target' has to be exactly one player`。若要接受任意數量的玩家，請使用 `[]const pumpkin.Player`。其他所有型別也同樣按型別匹配：`bool`、用於文字的 `[]const u8`、`pumpkin.common.BlockPos`、`pumpkin.common.GameMode` 等等。如果沒有任何引數能生成某欄位的型別，就會造成編譯錯誤。

如果非可選欄位沒有對應引數，指令會失敗並提示 `missing argument 'name'`。在正確的指令樹中不會發生這種情況，因此看到該錯誤通常意味著欄位與引數的名稱不同。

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

`cmd.get(args, name, kind)` 在引數按指定型別解析時返回該引數，否則返回 `null`。`cmd.int` 和 `cmd.float` 將任意數字引數分別讀取為 `i64` 或 `f64`。

## 引數錯誤

當必需欄位缺失或引數無法填充欄位時，`cmd.typed` 會呼叫 `cmd.bad_argument`。替換此鉤子即可翻譯錯誤訊息或更改其樣式。它接收發送者、引數名稱和一個 `cmd.Problem`：`.missing`、`.out_of_range`、`.not_whole` 或 `.not_one_player`。

```zig
pub fn onLoad(_: pumpkin.Context) !void {
    cmd.bad_argument = argumentError;
}

fn argumentError(_: cmd.Sender, name: []const u8, problem: cmd.Problem) cmd.Result {
    return cmd.failWith(msg.fmt(.red, "Invalid {s}: {s}", .{ name, @tagName(problem) }));
}
```

該鉤子返回 `cmd.Result`。`cmd.failWith` 接受帶樣式的文字元件，而 `cmd.fail` 接受純文字。只需自訂處理部分錯誤時，仍可使用 `cmd.defaultBadArgument`。

## 建議

用戶端已經可以自動完成玩家名稱等內建引數型別。對於只有插件知道的值，請為引數提供 `suggest` 函式：

```zig
.argument("kit", .{ .string = .single_word }, .{ .run = giveKit, .suggest = suggestKits }),

fn suggestKits(_: cmd.Sender, _: pumpkin.Server, request: pumpkin.command.SuggestionRequest) pumpkin.command.CommandSuggestions {
    return cmd.suggestions(request, &.{ "starter", "builder", "warrior" });
}
```

`cmd.suggestions` 會提供與玩家目前輸入內容字首匹配的值，匹配時區分大小寫。

`examples/heal.zig` 包含一棵透過 `cmd.typed` 讀取引數的指令樹。

## 帶引數和不帶引數的指令

當指令有實用的無引數形式時，請將 `run` 放在根節點，並將其他形式的處理函式放在引數節點上。在 `examples/heal.zig` 中，`/heal` 治療傳送者，而 `/heal <target> [amount]` 選擇另一名玩家。根處理函式會檢查 `sender.asPlayer()`，因為指令也可能來自主控台。

如果自訂引數錯誤鉤子無法處理某個錯誤，請使用 `cmd.defaultBadArgument(sender, name, problem)`。鉤子只影響帶型別的引數所產生的錯誤。指令自身的邏輯執行失敗時，仍應直接傳回 `cmd.fail` 或 `cmd.failWith`。

## 延遲回覆的指令 {#commands-that-reply-later}

請在指令回呼中傳回 `cmd.Result`。如果請求耗時較長，先檢查 `sender.asPlayer()`，告知玩家已收到請求，再將 UUID 傳給[定時任務](./async)。回覆前請重新尋找玩家。此時指令執行成功只表示已接受請求，後續發生的錯誤需要另行報告。

宣告式指令會在 `onLoad` 之前註冊。如果在執行時修改指令樹，請在修改後呼叫 `ctx.reloadCommandsForEveryone()`，以便重新整理已連線的用戶端上的指令清單。
