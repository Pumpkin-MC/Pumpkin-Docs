# 编写命令处理器

玩家和管理员可以用命令与 Minecraft 交互。
你可以用命令发送聊天消息，也可以执行更复杂的服务器管理操作。
本节将实现一个石头剪刀布命令，让玩家与服务器对局。

Pumpkin 用一棵命令树表示每条命令。
树中的节点代表命令或参数，节点之间的关系决定了命令的结构。
Pumpkin 遍历命令树，确定要执行的命令及其参数。

本教程改编自 [ploxxxy](https://github.com/ploxxxy) 编写的
[石头剪刀布插件](https://github.com/ploxxxy/rock-paper-scissors-mc)。

## 添加基础功能

按照[创建项目](../creating-project)配置依赖。安装 `rand` 后，将下方四段 Rust 代码依次放入 `src/lib.rs`。

```bash
cargo add rand@0.10
```

```rust
use pumpkin_plugin_api::{
    Context, Plugin, PluginMetadata, Server,
    command::{Command, CommandError, CommandNode, CommandSender, ConsumedArgs},
    commands::CommandHandler,
    permission::{Permission, PermissionDefault},
    text::{NamedColor, TextComponent},
};
```

## 添加辅助枚举

`Choice` 表示一次出拳。`beats` 从玩家的角度比较双方的选择，`get_random_choice` 为服务器随机出拳。

```rust
#[derive(PartialEq, Debug, Clone, Copy)]
enum Choice {
    Rock,
    Paper,
    Scissors,
}

enum Outcome {
    Win,
    Lose,
    Draw,
}

impl Choice {
    pub fn beats(&self, other: &Choice) -> Outcome {
        if self == other {
            return Outcome::Draw;
        }

        match (self, other) {
            (Choice::Rock, Choice::Scissors) => Outcome::Win,
            (Choice::Paper, Choice::Rock) => Outcome::Win,
            (Choice::Scissors, Choice::Paper) => Outcome::Win,
            _ => Outcome::Lose,
        }
    }
}

fn get_random_choice() -> Choice {
    let choices = [Choice::Rock, Choice::Paper, Choice::Scissors];
    let index = rand::random_range(0..3);
    choices[index]
}
```

## 实现游戏逻辑

每个分支都向同一种 `CommandHandler` 传入一个 `Choice`。异步方法 `handle` 展示双方的选择和比赛结果，然后返回成功次数。`send_message` 是同步方法。

```rust
struct RockPaperScissorsExecutor(Choice);

impl CommandHandler for RockPaperScissorsExecutor {
    async fn handle(
        &self,
        sender: CommandSender,
        _server: Server,
        _args: ConsumedArgs,
    ) -> Result<i32, CommandError> {
        let player_choice = self.0;
        let computer_choice = get_random_choice();

        let you_chose = TextComponent::text("You chose: ")
            .add_child(TextComponent::text(&format!("{:?}", player_choice)))
            .color_named(NamedColor::Aqua);
        sender.send_message(you_chose);

        let i_chose = TextComponent::text("I chose: ")
            .add_child(TextComponent::text(&format!("{:?}", computer_choice)))
            .color_named(NamedColor::Gold);
        sender.send_message(i_chose);

        let message = match player_choice.beats(&computer_choice) {
            Outcome::Win => TextComponent::text("You win!").color_named(NamedColor::Green),
            Outcome::Lose => TextComponent::text("You lose!").color_named(NamedColor::Red),
            Outcome::Draw => TextComponent::text("It's a tie!").color_named(NamedColor::Yellow),
        };
        sender.send_message(message);

        Ok(1)
    }
}
```

## 构建并注册命令树

第一个名称是主命令 `/rps`，第二个是别名 `/rockpaperscissors`。每次调用 `.then(...)` 都会添加一个字面量分支并返回命令树。先注册权限，再把权限节点传给 `register_command` 并等待注册完成。

```rust
struct HelloPlugin;
impl Plugin for HelloPlugin {
    fn new() -> Self {
        HelloPlugin
    }

    fn metadata(&self) -> PluginMetadata {
        PluginMetadata {
            name: "hello-pumpkin".into(),
            version: env!("CARGO_PKG_VERSION").into(),
            authors: vec!["Developer".into()],
            description: "Play rock, paper, scissors".into(),
            dependencies: vec![],
            permissions: vec![],
        }
    }

    async fn on_load(&self, context: Context) -> pumpkin_plugin_api::Result<()> {
        let command = Command::new(
            &["rps".to_string(), "rockpaperscissors".to_string()],
            "Play Rock Paper Scissors with the server.",
        )
        .then(CommandNode::literal("rock").execute(RockPaperScissorsExecutor(Choice::Rock)))
        .then(CommandNode::literal("paper").execute(RockPaperScissorsExecutor(Choice::Paper)))
        .then(
            CommandNode::literal("scissors").execute(RockPaperScissorsExecutor(Choice::Scissors)),
        );

        let permission = Permission {
            node: "hello-pumpkin:command.rockpaperscissors".to_string(),
            description: "Allows the player to play rock paper scissors".to_string(),
            default: PermissionDefault::Allow,
            children: Vec::new(),
        };

        context.register_permission(&permission)?;
        context.register_command(command, permission.node).await;
        Ok(())
    }
}

pumpkin_plugin_api::register_plugin!(HelloPlugin);
```

编译插件后，运行以下命令测试对局：

```bash
/rps rock
```
