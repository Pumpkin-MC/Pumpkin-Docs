# 快速入门

下面用 Python 编写并构建你的第一个 Pumpkin 插件。

## 安装

请使用 Git 和 Python 3.13 或 3.14 虚拟环境。[pumpkin-api-py v0.2.0](https://github.com/Pumpkin-MC/pumpkin-api-py/tree/9ac8d863cb6d0a58518764f95645757f732b1cfe) 包含 `pumpkin:plugin@0.2.0` 绑定，请使用支持该 WIT 版本的 Pumpkin 0.3 服务器。

```bash
python -m pip install "git+https://github.com/Pumpkin-MC/pumpkin-api-py.git@9ac8d863cb6d0a58518764f95645757f732b1cfe"
```

## 创建你的第一个插件

创建 `main.py`，写入以下内容：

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

## 构建插件

用 SDK 提供的工具将插件编译为 WebAssembly 组件：

```bash
pumpkin-plugin-build main -o my_plugin.wasm
```

将產生的 `my_plugin.wasm` 文件放入 Pumpkin 服务器的 `plugins` 目录。
