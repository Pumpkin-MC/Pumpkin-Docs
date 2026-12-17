# 編寫指令處理器

玩家和管理員可以用指令與 Minecraft 互動。
你可以用指令傳送聊天訊息，也可以執行更複雜的伺服器管理操作。
本節將實作一個石頭剪刀布指令，讓玩家與伺服器對局。

Pumpkin 用一棵指令樹表示每條指令。
樹中的節點代表指令或參數，節點之間的關係決定了指令的結構。
Pumpkin 遍歷指令樹，確定要執行的指令及其參數。

本教學改編自 [ploxxxy](https://github.com/ploxxxy) 編寫的
[石頭剪刀布插件](https://github.com/ploxxxy/rock-paper-scissors-mc)。

## 新增基礎功能

按照[建立項目](../creating-project)設定依賴。安裝 `rand` 後，將下方四段 Rust 程式碼依序放入 `src/lib.rs`。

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

## 新增輔助列舉

`Choice` 表示一次出拳。`beats` 從玩家的角度比較雙方的選擇，`get_random_choice` 為伺服器隨機出拳。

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

## 實現遊戲邏輯

每個分支都向同一種 `CommandHandler` 傳入一個 `Choice`。非同步方法 `handle` 展示雙方的選擇和比賽結果，然後返回成功次數。`send_message` 是同步方法。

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

## 構建並註冊指令樹

第一個名稱是主指令 `/rps`，第二個是別名 `/rockpaperscissors`。每次調用 `.then(...)` 都會新增一個固定字符串分支並返回指令樹。先註冊權限，再把權限節點傳給 `register_command` 並等待註冊完成。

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

編譯插件後，執行以下指令測試對局：

```bash
/rps rock
```
