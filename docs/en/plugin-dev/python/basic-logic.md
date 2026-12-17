# Basic Logic

This section covers the basic structure of a Pumpkin plugin in Python.

## Plugin Class

Every Python plugin must inherit from the `Plugin` class. This class provides the base structure and methods needed for the server to interact with your plugin.

```python
from pumpkin_api import Plugin, context, logging, metadata, register_plugin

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

    def on_unload(self, ctx: context.Context) -> None:
        logging.log(logging.Level.INFO, "Python plugin unloaded.")


register_plugin(MyPlugin)
```

## Plugin Metadata

The `metadata` method must return a `PluginMetadata` object, which contains information about your plugin.

- `name`: The name of your plugin.
- `version`: The version of your plugin.
- `authors`: A list of authors.
- `description`: A short description of what your plugin does.
- `dependencies` lists the plugins your plugin depends on.
- `permissions` lists the permissions your plugin requests.

Return the metadata without calling the host or performing I/O. Use empty lists when no dependencies or permissions are needed.

## Loading and Unloading

- `on_load`: This method is called when the server loads your plugin. You should use this to register events, commands, and perform any initialization.
- `on_unload`: This method is called when the server unloads your plugin. Use this for cleanup if necessary.

The SDK accepts synchronous and asynchronous lifecycle methods. Use `async def on_load` when you need to `await self.register_command(...)`, as in [Creating Your First Command](./first-command).
