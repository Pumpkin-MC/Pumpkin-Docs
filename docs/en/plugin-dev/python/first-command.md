# Creating Your First Command

Registering and handling custom commands in Pumpkin with Python is designed to be straightforward and expressive.

---

## 1. Quick Example

Here is a complete, minimal Python plugin (`main.py`) that registers a `/hello` command with permission checks and sends a response back to the player.

```python [main.py]
from pumpkin_api import (
    Plugin, command, context, metadata, permission, register_plugin, server, text,
)

PluginMetadata = metadata.PluginMetadata


class MyPlugin(Plugin):
    def metadata(self) -> PluginMetadata:
        return PluginMetadata(
            name="my_python_plugin",
            version="0.1.0",
            authors=["Developer"],
            description="My first Pumpkin Python plugin",
            dependencies=[],
            permissions=[],
        )

    async def on_load(self, ctx: context.Context) -> None:
        ctx.register_permission(permission.Permission(
            node="my_python_plugin:hello",
            description="Allows executing the /hello command",
            default=permission.PermissionDefault_Allow(),
            children=[],
        ))

        cmd = command.Command(["hello", "hi"], "Greets the player")
        await self.register_command(ctx, cmd, self.hello, permission="my_python_plugin:hello")

    def hello(
        self,
        sender: command.CommandSender,
        srv: server.Server,
        args: command.ConsumedArgs,
    ) -> int:
        sender.send_message(text.TextComponent.text("Hello from Python!"))
        return 1


register_plugin(MyPlugin)
```

---

## 2. In-Game Preview

Once registered, your command automatically gains client-side autocompletion, syntax validation, and color highlighting in Minecraft:

<img src="/assets/first_command_preview.png" alt="In-Game Command Autocompletion Preview" width="500"/>

---

## 3. How It Works

::: details Step-by-Step Breakdown

### Step 1: Define the Permission
Commands in Pumpkin require a permission node. Register it with `permission.PermissionDefault_Allow()` to allow execution by default:
```python
ctx.register_permission(permission.Permission(
    node="my_python_plugin:hello",
    description="Allows executing the /hello command",
    default=permission.PermissionDefault_Allow(),
    children=[]
))
```

### Step 2: Build the Command Tree
The first name is the primary command. The remaining names are aliases.
```python
cmd = command.Command(["hello", "hi"], "Greets the player")
```

### Step 3: Register the Command Handler
In `async def on_load`, await the SDK helper to attach `self.hello` and register the command. Use the keyword `permission` to skip the optional suggestion handler.
```python
await self.register_command(ctx, cmd, self.hello, permission="my_python_plugin:hello")
```

:::

---

## Next Steps

- Check out [Events](./events) to handle player actions and server events in Python.
- Learn more about [Basic Logic](./basic-logic).
