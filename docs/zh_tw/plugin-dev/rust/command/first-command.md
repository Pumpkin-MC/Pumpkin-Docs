# 建立你的第一個指令

Pumpkin 使用類似 Mojang Brigadier 的指令樹來註冊和處理自訂指令。

---

使用 [Pumpkin 0.3 / WIT 0.2 專案](../creating-project)。`PluginMetadata` 中的 `permissions` 列出沙箱權限。控制玩家存取的權限節點需要在 `on_load` 中單獨註冊。

## 1. 快速範例

下方是一個可直接使用的 Rust 插件。它註冊 `/hello` 指令，檢查權限後向玩家傳送回覆。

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
        // 1. 註冊權限節點
        context.register_permission(&Permission {
            node: "my_plugin:hello".to_string(),
            description: "Allows executing the /hello command".to_string(),
            default: PermissionDefault::Allow,
            children: Vec::new(),
        })?;

        // 2. 建構帶有別名和執行器的指令樹
        let names = ["hello".to_string(), "hi".to_string()];
        let command = Command::new(&names, "Greets the player").execute(HelloExecutor);

        // 3. 註冊指令
        context
            .register_command(command, "my_plugin:hello".to_string())
            .await;

        Ok(())
    }
}

pumpkin_plugin_api::register_plugin!(MyPlugin);
```

---

## 2. 遊戲內預覽

指令註冊後，Minecraft 用戶端會自動提供指令補全、語法檢查和色彩醒目提示：

<img src="/assets/first_command_preview.png" alt="遊戲內指令自動自動完成預覽" width="500"/>

---

## 3. 工作原理

::: details 分步解析

### 第 1 步：定義權限
Pumpkin 中的指令需要權限節點。使用 `PermissionDefault::Allow` 可預設允許所有玩家執行該指令：
```rust
context.register_permission(&Permission {
    node: "my_plugin:hello".to_string(),
    description: "Allows executing the /hello command".to_string(),
    default: PermissionDefault::Allow,
    children: Vec::new(),
})?;
```

### 第 2 步：建構指令樹
用 `Command::new` 定義主指令和別名，再透過 `.execute(...)` 關聯你的 `CommandHandler` 結構體：
```rust
let names = ["hello".to_string(), "hi".to_string()];
let command = Command::new(&names, "Greets the player")
    .execute(HelloExecutor);
```

### 第 3 步：透過 Context 註冊
將指令樹和權限節點字串傳給 `context.register_command`，然後等待註冊完成。
```rust
context
    .register_command(command, "my_plugin:hello".to_string())
    .await;
```

:::

---

## 後續步驟

- 在[石頭剪刀布教程](./rock-paper-scissors)中探索複雜的子指令和引數解析。
- 學習如何在插件邏輯中處理物品欄和 GUI 互動。
