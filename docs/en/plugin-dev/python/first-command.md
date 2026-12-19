# Creating Your First Command

Use `register_command` in `on_load` to add a command. Start with the
`plugin.toml` from the [Quick Start](./quick-start) and put this code in
`main.py`:

```python [main.py]
from pumpkin_api.simple import register_command


def on_load():
    register_command(hello, aliases=["hi"], description="Say hello")


def hello(sender):
    sender.send_message("Hello from Python!")
```

Build and install your plugin, then try `/hello` or `/hi` in Minecraft,
or `hello` in the server console. The SDK uses the function name as the
command name here. To choose a different name, pass it first, as in
`register_command("greet", hello)`.

If a script command reports `An internal error occurred while running this command.`,
check the server console or log for the traceback.

## Adding arguments

Replace `main.py` with this standalone `/greet <name>` example:

```python [main.py]
from pumpkin_api.simple import register_command


def on_load():
    register_command(greet)


def greet(sender, name: str):
    sender.send_message(f"Hello, {name}!")
```

Build and install the plugin, then try `/greet Alex`.

The first parameter is the sender. Annotate it as `Player` for a
player-only command, leave it unannotated to accept players and the
console, or omit it for a command that takes no parameters.

Type annotations on later parameters tell Minecraft how to parse
arguments. Use `str` for quotable text, `int` or `float` for numbers,
or `Player` for a target that resolves to exactly one player.
`GreedyText` consumes the rest of the input and must come last.
A Python default makes a trailing argument optional.

## Grouping commands and setting permissions

Register space-separated paths to create subcommands. This example adds
`/greeting show [name]` and an operator-only `/greeting announce <message>`.
There is no handler for `/greeting` on its own.

```python [main.py]
from pumpkin_api.simple import GreedyText, Player, register_command, register_permission


def on_load():
    register_permission("announce", default="op")
    register_command("greeting show", show, suggestions={"name": ["Alex", "Steve"]})
    register_command("greeting announce", announce, permission="announce")


def show(player: Player, name: str = "friend"):
    player.send_message(f"Hello, {name}!")


def announce(sender, message: GreedyText):
    sender.server.broadcast(message)
```

`suggestions` maps an argument name to choices offered while typing.
For a numeric argument, `bounds={"amount": (1, 64)}` sets its allowed range.

Commands are open to everyone when neither `permission=` nor `default=`
is set. Use `default="op"` to require operator level two or higher, or
`default="deny"` to require an explicit grant. To reuse a permission,
pass `permission=` instead of `default=`. Short permission names use the
exact plugin name from `plugin.toml` as their namespace. To reference
another plugin's permission, use its full `plugin-name:node`.

Aliases belong on the root command and apply to the entire group. A root
handler's permission also applies to every subcommand, so registration
rejects public subcommands under a restricted root. To keep a
subcommand public, make the root public or omit the root handler.
Subcommand permissions are checked on execution and for custom
suggestions; a restricted subcommand can still appear in Minecraft's
command tree.

## Class-based and raw commands

In a [class-based plugin](./basic-logic#class-based-plugins), build a
`command.Command` from `pumpkin_api.command`, then use
`await self.register_command(ctx, cmd, handler, permission=node)` with a
registered permission node. The handler receives the raw sender, server, and
parsed arguments, and returns a command result integer.

Scripts can also use native command trees. In `on_load(ctx)`, obtain a
handler ID with `ctx.raw_command_handler(handler)`, attach it with
`cmd.execute_with_handler_id(...)`, and register the tree with
`ctx.register_raw_command(cmd, permission=node)`.
