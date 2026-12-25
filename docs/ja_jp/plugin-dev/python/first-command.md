# 最初のコマンドを作成する

Pumpkin で Python を使用してカスタムコマンドを登録し処理することは、シンプルで表現力豊かになるように設計されています。

---

## 1. クイック例

権限チェック付きで `/hello` コマンドを登録し、プレイヤーに応答を送信する、完全で最小限の Python プラグイン（`main.py`）の例です。

```python [main.py]
from pumpkin_api import (
    Plugin, PluginMetadata, register_plugin,
    permission, command, context, server
)

class HelloCommand:
    def handle(self, sender: command.CommandSender, srv: server.Server, args: command.ConsumedArgs) -> int:
        sender.send_message("Hello from Python Plugin!")
        return 1

class MyPlugin(Plugin):
    def metadata(self) -> PluginMetadata:
        return PluginMetadata(
            name="my_python_plugin",
            version="0.1.0",
            authors=["Developer"],
            description="My first Pumpkin Python plugin"
        )

    def on_load(self, ctx: context.Context) -> None:
        # 1. Register permission node
        ctx.register_permission(permission.Permission(
            node="my_python_plugin:hello",
            description="Allows executing the /hello command",
            default=permission.PermissionDefault.ALLOW,
            children=[]
        ))

        # 2. Build the command tree with aliases & executor
        cmd = command.Command(["hello", "hi"], "Greets the player")
        cmd.execute(HelloCommand())

        # 3. Register the command
        ctx.register_command(cmd, "my_python_plugin:hello")

register_plugin(MyPlugin)
```

---

## 2. ゲーム内プレビュー

登録されると、コマンドは Minecraft 内でクライアント側の自動補完、構文検証、色付けを自動的に取得します:

<img src="/assets/first_command_preview.png" alt="ゲーム内コマンド自動補完プレビュー" width="500"/>

---

## 3. 仕組み

::: details ステップごとの詳細

### ステップ 1: 権限を定義する
Pumpkin のコマンドには権限ノードが必要です。デフォルトで実行を許可するには、`permission.PermissionDefault.ALLOW` を付けて登録します:
```python
ctx.register_permission(permission.Permission(
    node="my_python_plugin:hello",
    description="Allows executing the /hello command",
    default=permission.PermissionDefault.ALLOW,
    children=[]
))
```

### ステップ 2: コマンドツリーを構築する
プライマリ名とエイリアスを指定して `command.Command` インスタンスを作成し、`.execute(...)` でハンドラーをアタッチします:
```python
cmd = command.Command(["hello", "hi"], "Greets the player")
cmd.execute(HelloCommand())
```

### ステップ 3: コンテキストに登録する
コマンドツリーと権限ノード文字列を `ctx.register_command` に渡します:
```python
ctx.register_command(cmd, "my_python_plugin:hello")
```

:::

---

## 次のステップ

- Python でプレイヤーのアクションやサーバーイベントを処理するには、[イベント](./events)を確認してください。
- [基本ロジック](./basic-logic)について詳しく学んでください。
