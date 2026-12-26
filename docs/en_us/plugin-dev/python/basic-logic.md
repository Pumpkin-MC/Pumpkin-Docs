# Basic Logic

Python plugins can use a script with a metadata file or a class that registers
itself with the SDK.

## Script-style plugins

Put your plugin functions in the Python file selected by `plugin.toml`, as shown
in the [Quick Start](./quick-start). The build tool validates the metadata and
embeds it in the WebAssembly component.

### Metadata

- `name` defaults to the entrypoint filename without `.py`.
- `version` defaults to `"0.1.0"`.
- `author` takes one name. Use `authors = ["Alice", "Bob"]` instead for a list of names.
- `description` defaults to an empty string.
- `dependencies` and `permissions` are lists of strings and default to empty lists.
- `entrypoint` defaults to `"main.py"`.

### Lifecycle callbacks

Use `on_load` to initialize your plugin and `on_unload` to clean up. Both are
optional. Each can be a regular `def` or an `async def` and can take either no
arguments or one required positional argument. That argument is a
`pumpkin_api.simple.Context`, whose `data_folder` property gives the plugin's
data directory as a `pathlib.Path`.

## Class-based plugins

If you prefer the class-based API, inherit from `Plugin`, return your metadata
from the `metadata` method, and call `register_plugin`:

```python [main.py]
from pumpkin_api import Plugin, context, logging, metadata, register_plugin


class MyPlugin(Plugin):
    def metadata(self) -> metadata.PluginMetadata:
        return metadata.PluginMetadata(
            name="hello-python",
            version="0.1.0",
            authors=["you"],
            description="My first Pumpkin plugin.",
            dependencies=[],
            permissions=[],
        )

    def on_load(self, ctx: context.Context):
        logging.log(logging.Level.INFO, "Hello from Python!")

    def on_unload(self, ctx: context.Context):
        logging.log(logging.Level.INFO, "Goodbye from Python!")


register_plugin(MyPlugin)
```

Pass the Python file to the build tool:

```bash
pumpkin-plugin-build main.py
```

A module name such as `pumpkin-plugin-build main` also works. If
`pumpkin-plugin-build` cannot find `plugin.toml` and you omit the argument, it
asks you to specify the metadata file or Python entrypoint.
