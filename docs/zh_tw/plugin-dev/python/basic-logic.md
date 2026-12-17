# 基本邏輯

本節介紹如何組織用 Python 編寫的 Pumpkin 插件。

## 插件類

每個 Python 插件都必須繼承 `Plugin` 類別，才能使用它提供的結構和方法與伺服器互動。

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

## 插件元資料

`metadata` 方法必須傳回一個 `PluginMetadata` 物件，提供以下插件資訊。

- `name`：插件的名稱。
- `version`：插件的版本。
- `authors`：作者列表。
- `description`：插件功能的簡短描述。
- `dependencies` 列出本插件依賴的其他插件。
- `permissions` 列出本插件申請的權限。

傳回元資料時，不能呼叫宿主介面或執行 I/O。無需依賴或權限時，請傳入空清單。

## 載入與卸載

- `on_load`：伺服器載入插件時呼叫。你可以在這裡註冊事件和指令，並完成其他初始化工作。
- `on_unload`：伺服器卸載插件時呼叫。你可以在這裡清理資源。

生命週期方法可以是同步或非同步方法。[第一個指令](./first-command)範例使用 `async def on_load`，以便透過 `await self.register_command(...)` 等待註冊完成。
