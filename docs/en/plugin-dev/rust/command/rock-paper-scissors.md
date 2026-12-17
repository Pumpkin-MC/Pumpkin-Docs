# Writing a Command Handler

In Minecraft, commands are the primary way for both regular players and server operators to
interact with the game on a lower level. They can be used to perform a wide range of tasks,
from simple chat messages to complex server management commands. In this tutorial, we will
create a basic Rock-Paper-Scissors command handler that allows players to play the game
against the server.

Pumpkin has its own system for handling commands, which is based around each command having a
'tree', which defines the exact structure of the command and its arguments. Each node in the
tree represents a command or argument, and the tree is traversed to determine the command to
execute and its parameters.

We would also like to thank [ploxxxy](https://github.com/ploxxxy) for writing the original
[Rock-Paper-Scissors plugin](https://github.com/ploxxxy/rock-paper-scissors-mc) from which
this tutorial is based.

## Adding the basics

Start with the [project setup](../creating-project). Install `rand` and put the four Rust blocks below in `src/lib.rs` in order.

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

## Adding helper enums

`Choice` represents a move. `beats` compares two moves from the player’s perspective, and `get_random_choice` picks a move for the server.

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

## Implementing the Game Logic

Each branch supplies a `Choice` to the same `CommandHandler`. Its asynchronous `handle` method sends both moves and the result, then returns the success count. `send_message` is synchronous.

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

## Building and registering a command tree

The first name is the command `/rps` and the second is its alias `/rockpaperscissors`. Each `.then(...)` adds a literal branch and returns the tree. Register the permission first, then pass its node to `register_command` and await registration.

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

And that's it! If you compile the plugin, you can test it by running the following command:

```bash
/rps rock
```
