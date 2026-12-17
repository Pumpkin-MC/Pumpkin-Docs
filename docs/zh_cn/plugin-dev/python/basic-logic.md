# 基本逻辑

本节介绍如何组织用 Python 编写的 Pumpkin 插件。

## 插件类

每个 Python 插件都必须继承 `Plugin` 类，才能使用它提供的结构和方法与服务器交互。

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

## 插件元数据

`metadata` 方法必须返回一个 `PluginMetadata` 对象，提供以下插件信息。

- `name`：插件的名称。
- `version`：插件的版本。
- `authors`：作者列表。
- `description`：插件功能的简短描述。
- `dependencies` 列出本插件依赖的其他插件。
- `permissions` 列出本插件申请的权限。

返回元数据时，不能调用宿主接口或执行 I/O。无需依赖或权限时，请传入空列表。

## 加载与卸载

- `on_load`：服务器加载插件时调用。你可以在这里注册事件和命令，并完成其他初始化工作。
- `on_unload`：服务器卸载插件时调用。你可以在这里清理资源。

生命周期方法可以是同步或异步方法。[第一个命令](./first-command)示例使用 `async def on_load`，以便通过 `await self.register_command(...)` 等待注册完成。
