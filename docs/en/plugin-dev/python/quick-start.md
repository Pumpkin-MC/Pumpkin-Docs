# Quick Start

Build a Python plugin that logs when it loads and when a player joins the server.

## Installation

Use Git and a Python 3.13 or 3.14 virtual environment. [pumpkin-api-py v0.2.0](https://github.com/Pumpkin-MC/pumpkin-api-py/tree/9ac8d863cb6d0a58518764f95645757f732b1cfe) bundles `pumpkin:plugin@0.2.0`. Use a Pumpkin 0.3 build with that WIT version.

```bash
python -m pip install "git+https://github.com/Pumpkin-MC/pumpkin-api-py.git@9ac8d863cb6d0a58518764f95645757f732b1cfe"
```

## Creating Your First Plugin

Create `main.py` with the following code.

```python
from pumpkin_api import (
    Plugin, context, event, logging, metadata, register_plugin, server,
)

PluginMetadata = metadata.PluginMetadata


class MyPlugin(Plugin):
    def metadata(self) -> PluginMetadata:
        return PluginMetadata(
            name="my-plugin",
            version="0.1.0",
            authors=["You"],
            description="An example plugin.",
            dependencies=[],
            permissions=[],
        )

    def on_load(self, ctx: context.Context) -> None:
        logging.log(logging.Level.INFO, "Python plugin loaded!")
        self.register_event(
            ctx, event.EventType.PLAYER_JOIN, self.on_player_join, blocking=False
        )

    def on_player_join(self, srv: server.Server, evt: event.Event) -> None:
        data = evt.get_player_join()
        logging.log(logging.Level.INFO, f"Player {data.player.get_name()} joined!")


register_plugin(MyPlugin)
```

## Building the Plugin

Use the SDK's build tool to compile your plugin into a WebAssembly component.

```bash
pumpkin-plugin-build main -o my_plugin.wasm
```

Copy the generated `my_plugin.wasm` file to the `plugins` folder on your Pumpkin server.
