# Data, Tasks, and Plugin Messages

These examples are separate script plugins. See the [Quick Start](./quick-start)
for the project layout and build steps.

## Configuration and saved data

Use `ctx.config()` for settings that server administrators can edit and
`ctx.storage()` for data that your plugin updates. Both use JSON files in
the plugin's data folder. `plugin.toml` still holds build-time metadata.

To request access to read and write files in this plugin's data folder,
add this to `plugin.toml`:

```toml [plugin.toml]
permissions = ["fs.write.data"]
```

The manifest requests the capability; the server decides whether to grant it.
By default, Pumpkin asks an administrator for approval in the server console
when loading a plugin with unapproved capabilities. Administrators can
preapprove or block capabilities under `[plugins]` in `pumpkin.toml`.
See [Plugin configuration](../../config/plugins).

In `main.py`, load both mappings once and use them from your command:

```python [main.py]
from pumpkin_api.simple import Player, register_command

config = None
homes = None


def on_load(ctx):
    global config, homes
    config = ctx.config(defaults={"home_saved_message": "Home saved!"})
    homes = ctx.storage(filename="homes.json")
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
For read-only loading, request `fs.read.data` and use
`ctx.config(create=False)` so a missing file does not trigger a write.
Config fills in missing defaults, including nested keys, each time it loads.
`ctx.storage()` defaults to `data.json` and writes only when you save.
Storage uses defaults only when the file is missing. Once you save a
deletion, reloading the file does not restore the deleted key.
Use string keys and JSON values in both mappings.

Call `save()` after changing values, or group synchronous changes in
`with store.edit():` to save automatically and roll back in-memory changes
if an exception occurs. `reload()` reads the file again. Keep one mapping
per file to avoid overwriting changes from a second mapping.

### Saving frequent changes

`edit()` copies the whole mapping in memory and rewrites the whole file
synchronously on success. `save()` also rewrites the whole file
synchronously. For frequent events such as player movement, update data
in memory and save it in batches instead of saving inside each callback.

This separate `main.py` uses the same `fs.write.data` request. It counts
joins in memory and saves only when there are changes, at most once per
1,200 ticks during normal operation:

```python [main.py]
from pumpkin_api.simple import listen, repeat

visits = None
save_task = None
dirty = False


def on_load(ctx):
    global visits, save_task
    visits = ctx.storage(filename="visits.json")
    listen(on_player_join)
    save_task = repeat(1200, save_visits, delay=1200)


def on_player_join(event):
    global dirty
    player_id = event.player.uuid
    visits[player_id] = visits.get(player_id, 0) + 1
    dirty = True


def save_visits():
    global dirty
    if dirty:
        visits.save()
        dirty = False


def on_unload():
    if save_task is not None:
        save_task.cancel()
        save_visits()
```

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
