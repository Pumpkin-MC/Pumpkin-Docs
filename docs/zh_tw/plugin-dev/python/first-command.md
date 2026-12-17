# 建立你的第一個指令

本節介紹如何用 Python 註冊和處理自訂指令。

---

## 1. 快速範例

下面是一個完整的 Python 插件（`main.py`）。它註冊 `/hello` 指令，檢查權限後向玩家傳送回覆。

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

## 2. 遊戲內預覽

指令註冊後，Minecraft 用戶端會自動提供指令補全、語法檢查和色彩醒目提示：

<img src="/assets/first_command_preview.png" alt="遊戲內指令自動完成預覽" width="500"/>

---

## 3. 工作原理

::: details 分步解析

### 第 1 步：定義權限
Pumpkin 中的指令需要權限節點。使用 `permission.PermissionDefault_Allow()` 註冊該節點，可預設允許執行指令：
```python
ctx.register_permission(permission.Permission(
    node="my_python_plugin:hello",
    description="Allows executing the /hello command",
    default=permission.PermissionDefault_Allow(),
    children=[]
))
```

### 第 2 步：建構指令樹
第一個名稱是主指令，其餘名稱是別名。
```python
cmd = command.Command(["hello", "hi"], "Greets the player")
```

### 第 3 步：註冊指令處理器
在 `async def on_load` 中等待 SDK 輔助方法繫結 `self.hello` 並註冊指令。使用關鍵字引數 `permission` 可以跳過可選的指令建議處理器。
```python
await self.register_command(ctx, cmd, self.hello, permission="my_python_plugin:hello")
```

:::

---

## 後續步驟

- 檢視[事件](./events)，瞭解如何在 Python 中處理玩家操作和伺服器事件。
- 進一步瞭解[基本邏輯](./basic-logic)。
