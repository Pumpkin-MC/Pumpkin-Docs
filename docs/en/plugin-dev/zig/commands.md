# Commands

Once you register `/hello`, Minecraft can suggest it as soon as you type `/he`. That’s because Pumpkin sends the command tree you declare with `pumpkin.cmd` to the client. The server parses the finished command before calling your handler.

## A First Command

Commands listed in `pub const commands` are registered before `onLoad` runs:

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

The first entry in `names` is the command's name and the rest are aliases, so this command answers to both `/hello` and `/hi`.

If you rename the plugin, change the prefix of `my-zig-plugin:command.hello` to match `metadata.name`. Both names use the same permission. The server’s permission settings take precedence over the default in your command spec.

| `.default` | Who can run the command by default |
| --- | --- |
| `.allow` (the default) | Everyone |
| `.deny` | Nobody |
| `.{ .op = .two }` | Operators of level 2 or higher |

If you register the permission yourself, set `.register_permission = false`. The command’s `description` and `default` then leave that permission alone.

The root permission applies to the whole command tree. Child nodes have no separate permission field; check any additional access rules in their handlers.

A handler finishes with `cmd.ok(n)`, where `n` is the command's result, or with `cmd.fail("...")`, which shows the message to the sender as an error.

Commands can also be registered later, from `onLoad` or anywhere else that has the plugin's context, with `try cmd.register(ctx, spec)`.

## What If the Console Runs the Command?

The console has a name, so the greeting works there too. It has no XP level. Replace `hello` above with this version to see how `sender.asPlayer()` handles that difference.

<!-- #region sender -->
```zig
fn hello(sender: cmd.Sender, _: pumpkin.Server, _: cmd.Args) cmd.Result {
    const player = sender.asPlayer() orelse return cmd.fail("Run this command in game");
    sender.sendMessage(msg.fmt(.gold, "XP level: {d}", .{player.getExperienceLevel()}));
    return cmd.ok(1);
}
```
<!-- #endregion sender -->

Run `/hi` in game and compare the number with the level above your XP bar. Then type `hello` in the server console. The console gets the error message because `asPlayer()` returned `null`. The check belongs before any code that needs a player.

## Arguments

Arguments and fixed words go in `then`, and each of them can have a `then` of its own. Any node with a `run` is a complete command:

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

This tree accepts `/heal <target>`, `/heal <target> <amount>` and `/heal all`. A bare `/heal` is rejected, since the root has no `run`.

The second parameter of `.argument` is the argument's type. These are the most common ones:

| Type | Accepts |
| --- | --- |
| `.players` | A player name, or a selector such as `@a` or `@p` |
| `.{ .integer = .{ min, max } }` | A whole number. Either bound can be `null`; `.long` accepts 64-bit integers. |
| `.{ .float = .{ min, max } }` | A decimal number. `.double` accepts wider floating-point values. |
| `.bool` | `true` or `false` |
| `.{ .string = .single_word }` | A single word. `.quotable` also accepts a quoted string, and `.greedy` takes the rest of the line. |
| `.block_pos`, `.position3d` | Coordinates, including relative ones like `~ ~1 ~` |
| `.gamemode` | A game mode |
| `.item`, `.block_state` | An item or a block |

Bounds are checked by the client as the player types and by the server when it parses the command. The `heal` handler never sees an amount below 0.5.

Not every type in `pumpkin.command.ArgumentType` can be used. `cmd.isSupported` tells which ones can, and using any other one in `pub const commands` is a compile error. With runtime registration, `cmd.register` instead returns `error.UnsupportedArgument`; a rejected permission registration returns `error.PermissionRejected`. To read the rest of the line, use `.{ .string = .greedy }`.

## Reading Arguments with `cmd.typed`

`cmd.typed` wraps a handler whose third parameter is a struct, and fills each field from the argument of the same name:

```zig
fn heal(sender: cmd.Sender, _: pumpkin.Server, args: struct { target: pumpkin.Player, amount: ?f32 }) cmd.Result {
    if (args.amount) |amount| args.target.heal(amount) else args.target.setHealth(args.target.getMaxHealth());
    sender.sendMessage(msg.fmt(.green, "Healed {s}.", .{args.target.getName()}));
    return cmd.ok(1);
}
```

Optional fields are `null` when their argument wasn't given, and fields with a default value, such as `amount: f32 = 4`, take the default. That's why one handler can serve both `/heal <target>` and `/heal <target> <amount>` in the tree above.

Fields are matched to arguments by type. Integer fields read integer or long arguments, and float fields can read either integer or floating-point arguments. An integer field rejects a float argument even when its value is whole, such as `2.0`; use an `.integer` or `.long` node for it. A value that does not fit the field fails the command. A `pumpkin.Player` field needs the argument to match exactly one player. Since `.players` also accepts selectors, `/heal @a` with several players online fails with `'target' has to be exactly one player`. To accept any number of players, use `[]const pumpkin.Player`. Everything else is matched by its type as well: `bool`, `[]const u8` for text, `pumpkin.common.BlockPos`, `pumpkin.common.GameMode` and so on. A field whose type no argument produces is a compile error.

If a field that isn't optional has no argument, the command fails with `missing argument 'name'`. In a correct tree this can't happen, so seeing it usually means a field is named differently from its argument.

## Reading Arguments by Hand

A handler can also take `cmd.Args` and read the arguments itself:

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

`cmd.get(args, name, kind)` returns the argument if it was parsed as that kind, and `null` otherwise. `cmd.int` and `cmd.float` read any number argument as an `i64` or an `f64`.

## Argument Errors

`cmd.typed` calls `cmd.bad_argument` when a required field is missing or an argument cannot fill it. Replace this hook to translate or restyle the error. It receives the sender, the argument name and a `cmd.Problem`: `.missing`, `.out_of_range`, `.not_whole` or `.not_one_player`.

```zig
pub fn onLoad(_: pumpkin.Context) !void {
    cmd.bad_argument = argumentError;
}

fn argumentError(_: cmd.Sender, name: []const u8, problem: cmd.Problem) cmd.Result {
    return cmd.failWith(msg.fmt(.red, "Invalid {s}: {s}", .{ name, @tagName(problem) }));
}
```

The hook returns a `cmd.Result`. `cmd.failWith` takes a styled text component, while `cmd.fail` takes plain text. `cmd.defaultBadArgument` remains available when only some errors need custom handling.

## Suggestions

The client already completes built-in argument types such as player names. For values only your plugin knows about, give the argument a `suggest` function:

```zig
.argument("kit", .{ .string = .single_word }, .{ .run = giveKit, .suggest = suggestKits }),

fn suggestKits(_: cmd.Sender, _: pumpkin.Server, request: pumpkin.command.SuggestionRequest) pumpkin.command.CommandSuggestions {
    return cmd.suggestions(request, &.{ "starter", "builder", "warrior" });
}
```

`cmd.suggestions` offers values with a case-sensitive prefix matching what the player has typed so far.

`examples/heal.zig` has a command tree with arguments read through `cmd.typed`.

## Commands with and without Arguments

Put `run` on the root when a command has a useful no-argument form, and on its argument nodes for the other forms. In `examples/heal.zig`, `/heal` heals the sender, while `/heal <target> [amount]` selects another player. The root handler checks `sender.asPlayer()` because commands can also come from the console.

Use `cmd.defaultBadArgument(sender, name, problem)` for cases your custom argument-error hook does not handle. The hook changes typed argument errors; failures in the command's own logic still return `cmd.fail` or `cmd.failWith` directly.

## Commands That Reply Later

Return a `cmd.Result` during the command callback. For a slow request, check `sender.asPlayer()`, acknowledge the request and pass the UUID to a [scheduled task](./async). Look the player up again before replying. A successful command result then means the request was accepted. Report any later failure separately.

Declarative commands register before `onLoad`. If you modify the command tree at runtime, call `ctx.reloadCommandsForEveryone()` after the changes to refresh connected clients.
