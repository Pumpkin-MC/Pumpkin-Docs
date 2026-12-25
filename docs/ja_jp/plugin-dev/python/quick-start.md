# クイックスタート

このガイドでは、Python を使用して Pumpkin サーバープラグインを書き始める方法を説明します。

## インストール

まず、`pumpkin-api-py` ライブラリをインストールする必要があります:

```bash
pip install pumpkin-api-py
```

## 最初のプラグインを作成する

`main.py` という名前のファイルを作成し、次の内容を追加します:

```python
from pumpkin_api import (
    Plugin, PluginMetadata, register_plugin, 
    server, event, command, text, context
)

class MyPlugin(Plugin):
    def metadata(self) -> PluginMetadata:
        return PluginMetadata(
            name="my-plugin",
            version="0.1.0",
            authors=["you"],
            description="An example plugin."
        )

    def on_load(self, ctx: context.Context) -> None:
        print("Python plugin loaded!")
        
        # Register an event handler
        self.register_event(ctx, event.EventType.PLAYER_JOIN_EVENT, self.on_player_join)

    def on_player_join(self, srv: server.Server, evt: event.PlayerJoinEventData) -> event.PlayerJoinEventData:
        print(f"Player {evt.player.get_name()} joined!")
        return evt

register_plugin(MyPlugin)
```

## プラグインをビルドする

提供されているビルドツールを使用して、プラグインを WebAssembly コンポーネントにビルドします:

```bash
pumpkin-plugin-build main -o my_plugin.wasm
```

これにより `my_plugin.wasm` ファイルが生成され、Pumpkin サーバーの `plugins` フォルダーに配置できます。
