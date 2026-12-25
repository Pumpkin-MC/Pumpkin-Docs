# 最初のコマンドを作成する

Pumpkin でカスタムコマンドを登録・処理する仕組みは、開発者に使いやすく高速で、Mojang の Brigadier システムのような構造になるよう設計されています。

---

## 1. 簡単な例

権限チェック付きで `/hello` コマンドを登録し、プレイヤーに応答を返す、最小構成の完全な Rust プラグインを示します。

```rust [src/lib.rs]
use pumpkin_plugin_api::{
    command::{Command, CommandError, CommandSender, ConsumedArgs},
    commands::CommandHandler,
    permission::{Permission, PermissionDefault},
    text::TextComponent,
    Context, Plugin, PluginMetadata, Server,
};

struct HelloExecutor;

impl CommandHandler for HelloExecutor {
    async fn handle(
        &self,
        sender: CommandSender,
        _server: Server,
        _args: ConsumedArgs,
    ) -> Result<i32, CommandError> {
        sender.send_message(TextComponent::text("Hello from Pumpkin!"));
        Ok(1)
    }
}

pub struct MyPlugin;

impl Plugin for MyPlugin {
    fn new() -> Self {
        MyPlugin
    }

    fn metadata(&self) -> PluginMetadata {
        PluginMetadata {
            name: "my_plugin".into(),
            version: env!("CARGO_PKG_VERSION").into(),
            authors: vec!["Developer".into()],
            description: "My first Pumpkin plugin".into(),
            dependencies: vec![],
            permissions: vec![],
        }
    }

    async fn on_load(&self, context: Context) -> pumpkin_plugin_api::Result<()> {
        // 1. Register permission node
        context.register_permission(&Permission {
            node: "my_plugin:hello".to_string(),
            description: "Allows executing the /hello command".to_string(),
            default: PermissionDefault::Allow,
            children: Vec::new(),
        })?;

        // 2. Build the command tree with aliases & executor
        let names = ["hello".to_string(), "hi".to_string()];
        let command = Command::new(&names, "Greets the player").execute(HelloExecutor);

        // 3. Register the command
        context
            .register_command(command, "my_plugin:hello".to_string())
            .await;

        Ok(())
    }
}

pumpkin_plugin_api::register_plugin!(MyPlugin);
```

---

## 2. ゲーム内でのプレビュー

登録すると、コマンドは Minecraft 内でクライアント側のオートコンプリート、構文検証、色付けを自動的に利用できるようになります:

<img src="/assets/first_command_preview.png" alt="ゲーム内でのコマンドオートコンプリートのプレビュー" width="500"/>

---

## 3. 仕組み

::: details ステップごとの詳細

### ステップ 1: 権限を定義する
Pumpkin のコマンドには権限ノードが必要です。`PermissionDefault::Allow` を使用すると、デフォルトですべてのプレイヤーが実行できるようになります:
```rust
context.register_permission(&Permission {
    node: "my_plugin:hello".to_string(),
    description: "Allows executing the /hello command".to_string(),
    default: PermissionDefault::Allow,
    children: Vec::new(),
})?;
```

### ステップ 2: コマンドツリーを構築する
`Command::new` で正式名と別名を定義し、`.execute(...)` で `CommandHandler` 構造体を関連付けます:
```rust
let names = ["hello".to_string(), "hi".to_string()];
let command = Command::new(&names, "Greets the player")
    .execute(HelloExecutor);
```

### ステップ 3: コンテキストで登録する
コマンドツリーと権限ノードの文字列を `context.register_command` に渡し、`.await` します:
```rust
context
    .register_command(command, "my_plugin:hello".to_string())
    .await;
```

:::

---

## 次のステップ

- [じゃんけんチュートリアル](./rock-paper-scissors) で、複雑なサブコマンドと引数解析を学びましょう。
- プラグインのロジックでインベントリと GUI の操作を処理する方法を学びましょう。
