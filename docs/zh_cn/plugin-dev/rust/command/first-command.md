# 创建你的第一个命令

Pumpkin 使用类似 Mojang Brigadier 的命令树来注册和处理自定义命令。

---

使用 [Pumpkin 0.3 / WIT 0.2 项目](../creating-project)。`PluginMetadata` 中的 `permissions` 列出沙箱权限。控制玩家访问的权限节点需要在 `on_load` 中单独注册。

## 1. 快速示例

下方是一个可直接使用的 Rust 插件。它注册 `/hello` 命令，检查权限后向玩家发送回复。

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
        // 1. 注册权限节点
        context.register_permission(&Permission {
            node: "my_plugin:hello".to_string(),
            description: "Allows executing the /hello command".to_string(),
            default: PermissionDefault::Allow,
            children: Vec::new(),
        })?;

        // 2. 构建带有别名和执行器的命令树
        let names = ["hello".to_string(), "hi".to_string()];
        let command = Command::new(&names, "Greets the player").execute(HelloExecutor);

        // 3. 注册命令
        context
            .register_command(command, "my_plugin:hello".to_string())
            .await;

        Ok(())
    }
}

pumpkin_plugin_api::register_plugin!(MyPlugin);
```

---

## 2. 游戏内预览

命令注册后，Minecraft 客户端会自动提供命令补全、语法检查和颜色高亮：

<img src="/assets/first_command_preview.png" alt="游戏内命令自动补全预览" width="500"/>

---

## 3. 工作原理

::: details 分步解析

### 第 1 步：定义权限
Pumpkin 中的命令需要权限节点。使用 `PermissionDefault::Allow` 可默认允许所有玩家执行该命令：
```rust
context.register_permission(&Permission {
    node: "my_plugin:hello".to_string(),
    description: "Allows executing the /hello command".to_string(),
    default: PermissionDefault::Allow,
    children: Vec::new(),
})?;
```

### 第 2 步：构建命令树
用 `Command::new` 定义主命令和别名，再通过 `.execute(...)` 关联你的 `CommandHandler` 结构体：
```rust
let names = ["hello".to_string(), "hi".to_string()];
let command = Command::new(&names, "Greets the player")
    .execute(HelloExecutor);
```

### 第 3 步：通过 Context 注册
将命令树和权限节点字符串传给 `context.register_command`，然后等待注册完成。
```rust
context
    .register_command(command, "my_plugin:hello".to_string())
    .await;
```

:::

---

## 后续步骤

- 在[石头剪刀布教程](./rock-paper-scissors)中探索复杂的子命令和参数解析。
- 学习如何在插件逻辑中处理物品栏和 GUI 交互。
