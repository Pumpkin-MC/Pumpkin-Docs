# Quick Start

This guide will help you get started with writing Pumpkin server plugins using Python.

## Installation

Use Git and a Python 3.13 or 3.14 virtual environment. [pumpkin-api-py v0.2.0](https://github.com/Pumpkin-MC/pumpkin-api-py/tree/9ac8d863cb6d0a58518764f95645757f732b1cfe) bundles `pumpkin:plugin@0.2.0`. Use a Pumpkin 0.3 build with that WIT version.

```bash
python -m pip install "git+https://github.com/Pumpkin-MC/pumpkin-api-py.git@9ac8d863cb6d0a58518764f95645757f732b1cfe"
```

## Creating your first plugin

Create a file named `main.py` and add the following content:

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

## Building the plugin

Build your plugin into a WebAssembly component using the provided build tool:

```bash
pumpkin-plugin-build main -o my_plugin.wasm
```

This will generate a `my_plugin.wasm` file that you can place in the `plugins` folder of your Pumpkin server.
