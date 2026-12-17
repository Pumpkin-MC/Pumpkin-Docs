# 快速入門

下面用 Python 編寫並構建你的第一個 Pumpkin 插件。

## 安裝

請使用 Git 和 Python 3.13 或 3.14 虛擬環境。[pumpkin-api-py v0.2.0](https://github.com/Pumpkin-MC/pumpkin-api-py/tree/9ac8d863cb6d0a58518764f95645757f732b1cfe) 包含 `pumpkin:plugin@0.2.0` 繫結，請使用支援該 WIT 版本的 Pumpkin 0.3 伺服器。

```bash
python -m pip install "git+https://github.com/Pumpkin-MC/pumpkin-api-py.git@9ac8d863cb6d0a58518764f95645757f732b1cfe"
```

## 建立你的第一個插件

建立 `main.py`，寫入以下內容：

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

## 構建插件

用 SDK 提供的工具將插件編譯為 WebAssembly 組件：

```bash
pumpkin-plugin-build main -o my_plugin.wasm
```

將產生的 `my_plugin.wasm` 檔案放入 Pumpkin 伺服器的 `plugins` 目錄。
