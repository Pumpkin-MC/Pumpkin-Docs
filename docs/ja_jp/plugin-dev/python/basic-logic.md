# 基本ロジック

このセクションでは、Python で書く Pumpkin プラグインの基本的な構造について説明します。

## プラグインクラス

すべての Python プラグインは `Plugin` クラスを継承する必要があります。このクラスは、サーバーがプラグインと対話するために必要な基本構造とメソッドを提供します。

```python
from pumpkin_api import Plugin, PluginMetadata, context

class MyPlugin(Plugin):
    def metadata(self) -> PluginMetadata:
        # Define plugin metadata here
        pass

    def on_load(self, ctx: context.Context) -> None:
        # Code to run when the plugin is loaded
        pass

    def on_unload(self, ctx: context.Context) -> None:
        # Code to run when the plugin is unloaded
        pass
```

## プラグインメタデータ

`metadata` メソッドは、プラグインに関する情報を含む `PluginMetadata` オブジェクトを返す必要があります。

- `name`: プラグインの名前。
- `version`: プラグインのバージョン。
- `authors`: 作者のリスト。
- `description`: プラグインが何をするかの短い説明。

## 読み込みとアンロード

- `on_load`: このメソッドはサーバーがプラグインを読み込むときに呼び出されます。イベントやコマンドの登録、初期化に使用してください。
- `on_unload`: このメソッドはサーバーがプラグインをアンロードするときに呼び出されます。必要に応じてクリーンアップに使用してください。
