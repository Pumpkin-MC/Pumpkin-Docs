# 创建你的第一个命令

本节介绍如何用 Python 注册和处理自定义命令。

---

## 1. 快速示例

下面是一个完整的 Python 插件（`main.py`）。它注册 `/hello` 命令，检查权限后向玩家发送回复。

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

## 2. 游戏内预览

命令注册后，Minecraft 客户端会自动提供命令补全、语法检查和颜色高亮：

<img src="/assets/first_command_preview.png" alt="游戏内命令自动补全预览" width="500"/>

---

## 3. 工作原理

::: details 分步解析

### 第 1 步：定义权限
Pumpkin 中的命令需要权限节点。使用 `permission.PermissionDefault_Allow()` 注册该节点，可默认允许执行命令：
```python
ctx.register_permission(permission.Permission(
    node="my_python_plugin:hello",
    description="Allows executing the /hello command",
    default=permission.PermissionDefault_Allow(),
    children=[]
))
```

### 第 2 步：构建命令树
第一个名称是主命令，其余名称是别名。
```python
cmd = command.Command(["hello", "hi"], "Greets the player")
```

### 第 3 步：注册命令处理器
在 `async def on_load` 中等待 SDK 辅助方法绑定 `self.hello` 并注册命令。使用关键字参数 `permission` 可以跳过可选的命令建议处理器。
```python
await self.register_command(ctx, cmd, self.hello, permission="my_python_plugin:hello")
```

:::

---

## 后续步骤

- 查看[事件](./events)，了解如何在 Python 中处理玩家操作和服务器事件。
- 进一步了解[基本逻辑](./basic-logic)。
