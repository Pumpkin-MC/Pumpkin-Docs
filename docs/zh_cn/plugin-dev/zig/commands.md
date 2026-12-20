# 命令

注册 `/hello` 之后，只要玩家输入 `/he`，Minecraft 就能立刻提示这条命令。这是因为 Pumpkin 会把通过 `pumpkin.cmd` 声明的命令树发送给客户端。服务器在调用你的处理函数之前会先解析完整的命令。

## 第一个命令

`pub const commands` 中列出的命令会在 `onLoad` 运行之前注册：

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

`names` 中的第一项是命令的名称，其余是别名，因此这条命令同时响应 `/hello` 和 `/hi`。

如果重命名插件，请把 `my-zig-plugin:command.hello` 的前缀改成与 `metadata.name` 一致。这两个名称使用同一条权限。服务器的权限设置优先于命令规范中的默认值。

| `.default` | 默认情况下谁可以运行这条命令 |
| --- | --- |
| `.allow`（默认值） | 所有人 |
| `.deny` | 无人 |
| `.{ .op = .two }` | 2 级或以上的管理员 |

如果你自行注册权限，请设置 `.register_permission = false`。这样命令的 `description` 和 `default` 就不会改动该权限。

根权限适用于整棵命令树。子节点没有单独的权限字段；请在子节点的处理函数中检查任何额外的访问规则。

处理函数以 `cmd.ok(n)` 结束（其中 `n` 是命令的结果），或以 `cmd.fail("...")` 结束（将消息作为错误显示给发送者）。

命令也可以在之后注册，例如在 `onLoad` 中或任何能拿到插件上下文的地方，通过 `try cmd.register(ctx, spec)` 进行。

## 如果控制台运行这条命令会怎样？

控制台有名称，因此问候语在那里也能工作。但它没有经验等级。把上面的 `hello` 换成下面这个版本，看看 `sender.asPlayer()` 如何处理这种差异。

<!-- #region sender -->
```zig
fn hello(sender: cmd.Sender, _: pumpkin.Server, _: cmd.Args) cmd.Result {
    const player = sender.asPlayer() orelse return cmd.fail("Run this command in game");
    sender.sendMessage(msg.fmt(.gold, "XP level: {d}", .{player.getExperienceLevel()}));
    return cmd.ok(1);
}
```
<!-- #endregion sender -->

在游戏内运行 `/hi`，将数字与经验条上方的等级对比。然后在服务器控制台输入 `hello`。由于 `asPlayer()` 返回 `null`，控制台会收到错误消息。这项检查应放在任何需要玩家的代码之前。

## 参数

参数和固定单词放在 `then` 中，并且它们各自都可以有自己的 `then`。任何带有 `run` 的节点都是一条完整命令：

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

这棵树接受 `/heal <target>`、`/heal <target> <amount>` 和 `/heal all`。单独的 `/heal` 会被拒绝，因为根节点没有 `run`。

`.argument` 的第二个参数是参数的类型。以下是最常用的类型：

| 类型 | 接受内容 |
| --- | --- |
| `.players` | 玩家名称，或 `@a`、`@p` 等选择器 |
| `.{ .integer = .{ min, max } }` | 整数。任一界限都可以为 `null`；`.long` 接受 64 位整数。 |
| `.{ .float = .{ min, max } }` | 小数。`.double` 接受范围更宽的浮点值。 |
| `.bool` | `true` 或 `false` |
| `.{ .string = .single_word }` | 单个单词。`.quotable` 还接受带引号的字符串，`.greedy` 则接收该行的剩余部分。 |
| `.block_pos`、`.position3d` | 坐标，包括 `~ ~1 ~` 这样的相对坐标 |
| `.gamemode` | 游戏模式 |
| `.item`、`.block_state` | 物品或方块 |

客户端会在玩家输入时检查界限，服务器则在解析命令时检查。`heal` 处理函数永远不会收到小于 0.5 的数量。

`pumpkin.command.ArgumentType` 中的类型并非都能使用。`cmd.isSupported` 会指出哪些类型可用；在 `pub const commands` 中使用任何其他类型都会导致编译错误。使用运行时注册时，`cmd.register` 会改为返回 `error.UnsupportedArgument`；被拒绝的权限注册会返回 `error.PermissionRejected`。若要读取该行的剩余部分，请使用 `.{ .string = .greedy }`。

## 使用 `cmd.typed` 读取参数

`cmd.typed` 包装一个第三个参数为结构体的处理函数，并从同名参数填充每个字段：

```zig
fn heal(sender: cmd.Sender, _: pumpkin.Server, args: struct { target: pumpkin.Player, amount: ?f32 }) cmd.Result {
    if (args.amount) |amount| args.target.heal(amount) else args.target.setHealth(args.target.getMaxHealth());
    sender.sendMessage(msg.fmt(.green, "Healed {s}.", .{args.target.getName()}));
    return cmd.ok(1);
}
```

未提供对应参数时，可选字段为 `null`；带有默认值的字段（例如 `amount: f32 = 4`）会采用默认值。这就是为什么在上面的命令树中，一个处理函数可以同时服务于 `/heal <target>` 和 `/heal <target> <amount>`。

字段按类型与参数匹配。整数字段读取整数或长整数参数，浮点字段可以读取整数或浮点参数。即使浮点参数的值是整数（例如 `2.0`），整数字段也会拒绝它；请为此使用 `.integer` 或 `.long` 节点。无法装入字段的值会导致命令失败。`pumpkin.Player` 字段要求参数恰好匹配一名玩家。由于 `.players` 也接受选择器，当有多名玩家在线时，`/heal @a` 会失败并提示 `'target' has to be exactly one player`。若要接受任意数量的玩家，请使用 `[]const pumpkin.Player`。其他所有类型也同样按类型匹配：`bool`、用于文本的 `[]const u8`、`pumpkin.common.BlockPos`、`pumpkin.common.GameMode` 等等。如果某个字段的类型没有任何参数能生成，就会造成编译错误。

如果非可选字段没有对应的参数，命令会失败并提示 `missing argument 'name'`。在正确的命令树中这不会发生，因此看到该错误通常意味着字段的名称与参数的名称不一致。

## 手动读取参数

处理函数也可以接受 `cmd.Args` 并自行读取参数：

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

`cmd.get(args, name, kind)` 在该参数按指定类型解析时返回它，否则返回 `null`。`cmd.int` 和 `cmd.float` 会将任意数字参数分别读取为 `i64` 或 `f64`。

## 参数错误

当必需字段缺失或参数无法填充该字段时，`cmd.typed` 会调用 `cmd.bad_argument`。替换这个钩子即可翻译错误或重新设置错误的样式。它接收发送者、参数名称和一个 `cmd.Problem`：`.missing`、`.out_of_range`、`.not_whole` 或 `.not_one_player`。

```zig
pub fn onLoad(_: pumpkin.Context) !void {
    cmd.bad_argument = argumentError;
}

fn argumentError(_: cmd.Sender, name: []const u8, problem: cmd.Problem) cmd.Result {
    return cmd.failWith(msg.fmt(.red, "Invalid {s}: {s}", .{ name, @tagName(problem) }));
}
```

该钩子返回 `cmd.Result`。`cmd.failWith` 接受带样式的文本组件，而 `cmd.fail` 接受纯文本。当只有部分错误需要自定义处理时，仍可使用 `cmd.defaultBadArgument`。

## 建议

客户端已经会补全玩家名称等内置参数类型。对于只有你的插件知道的值，可以为参数提供一个 `suggest` 函数：

```zig
.argument("kit", .{ .string = .single_word }, .{ .run = giveKit, .suggest = suggestKits }),

fn suggestKits(_: cmd.Sender, _: pumpkin.Server, request: pumpkin.command.SuggestionRequest) pumpkin.command.CommandSuggestions {
    return cmd.suggestions(request, &.{ "starter", "builder", "warrior" });
}
```

`cmd.suggestions` 会提供与玩家目前已输入内容前缀匹配的值，匹配区分大小写。

`examples/heal.zig` 包含一棵通过 `cmd.typed` 读取参数的命令树。

## 带参数和不带参数的命令

当命令有实用的无参数形式时，请把 `run` 放在根节点上，并把其他形式的 `run` 放在参数节点上。在 `examples/heal.zig` 中，`/heal` 治疗发送者，而 `/heal <target> [amount]` 选择另一名玩家。根处理函数会检查 `sender.asPlayer()`，因为命令也可能来自控制台。

对于自定义参数错误钩子未处理的情况，请使用 `cmd.defaultBadArgument(sender, name, problem)`。该钩子改变的是类型化参数错误；命令自身逻辑中的失败仍然直接返回 `cmd.fail` 或 `cmd.failWith`。

## 稍后回复的命令 {#commands-that-reply-later}

在命令回调期间返回一个 `cmd.Result`。对于较慢的请求，检查 `sender.asPlayer()`，确认已接受请求，并把 UUID 传给[已调度任务](./async)。回复前请重新查找玩家。此时成功的命令结果只表示请求已被接受。任何后续失败都应单独报告。

声明式命令在 `onLoad` 之前注册。如果你在运行时修改命令树，请在修改后调用 `ctx.reloadCommandsForEveryone()` 刷新已连接的客户端。
