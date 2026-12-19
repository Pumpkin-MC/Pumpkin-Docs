# Data, Tasks, and Plugin Messages

These examples are separate script plugins. See the [Quick Start](./quick-start)
for the project layout and build steps.

## Configuration and saved data

Use `ctx.config()` for settings that server administrators can edit and
`ctx.storage()` for data that your plugin updates. Both use JSON files in
the plugin's data folder. `plugin.toml` still holds build-time metadata.

To let this example write files, add this to `plugin.toml`:

```toml [plugin.toml]
permissions = ["fs.write.data"]
```

In `main.py`, load both mappings once and use them from your command:

```python [main.py]
from pumpkin_api.simple import Player, register_command

config = None
homes = None


def on_load(ctx):
    global config, homes
    config = ctx.config({"home_saved_message": "Home saved!"})
    homes = ctx.storage("homes.json")
    register_command(sethome)


def sethome(player: Player):
    with homes.edit():
        homes[player.uuid] = {
            "world": player.world.name,
            "position": list(player.position),
        }
    player.send_message(config["home_saved_message"])
```

`ctx.config()` creates `config.json` on first load if it is missing.
Pass `create=False` to use defaults in memory when the file is missing.
For read-only loading, request `fs.read.data` instead of write access.
Config fills in missing defaults, including nested keys, each time it loads.
`ctx.storage()` defaults to `data.json` and writes only when you save.
Storage uses defaults only when the file is missing. Once you save a
deletion, reloading the file does not restore the deleted key.
Use string keys and JSON values in both mappings.

Call `save()` after changing values, or group synchronous changes in
`with store.edit():` to save automatically and roll back in-memory changes
if an exception occurs. `reload()` reads the file again. Keep one mapping per file to
avoid overwriting changes from a second mapping.

## Scheduling tasks

Use `later(ticks, callback)` to run once or `repeat(ticks, callback, delay=0)`
to run at an interval. Both accept regular or async callbacks that take
either no arguments or one `Server` argument.

```python [main.py]
from pumpkin_api.simple import repeat

announcement = None


def on_load():
    global announcement
    announcement = repeat(1200, announce, delay=1200)


def announce(server):
    server.broadcast(f"Players online: {server.player_count}")


def on_unload():
    if announcement is not None:
        announcement.cancel()
```

The first run waits 1,200 server ticks, about one minute at 20 ticks per
second. Both scheduling helpers return a task with a `cancel()` method.

## Sending a request to another plugin

Inter-plugin communication (IPC) lets one plugin call a method exposed by
another. In the receiving plugin, set `name = "echo-example"` in
`plugin.toml` and register a method that accepts the sending plugin's name
and a decoded JSON value:

```python [main.py]
from pumpkin_api.simple import register_ipc


def on_load():
    register_ipc(echo)


def echo(sender, data):
    return {"plugin": sender, "value": data}
```

In a separate plugin with its own name, call the method from an async
callback:

```python [main.py]
from pumpkin_api.simple import IPCError, ipc_request, register_command


def on_load():
    register_command(try_echo, default="op")


async def try_echo(sender):
    try:
        result = await ipc_request("echo-example", "echo", {"count": 3})
    except IPCError as error:
        sender.send_error(str(error))
        return
    sender.send_message(str(result))
```

IPC handlers can be async and must return a JSON-serializable value.
Unreachable plugins, unknown methods, and invalid responses raise
`IPCError` in the caller. For a binary protocol, use
`await ipc_send(recipient, payload)` and define `on_ipc(sender, payload)`
in the receiving script. The raw handler takes and returns bytes and is
used only when the script has no registered JSON routes.
