# コマンドハンドラーの記述

Minecraft では、コマンドは一般プレイヤーとサーバー管理者の両方がゲームとより低いレベルで
やり取りするための主要な手段です。簡単なチャットメッセージから複雑なサーバー管理コマンドまで、
幅広い処理に使用できます。このチュートリアルでは、
プレイヤーがサーバーとじゃんけんを遊べる基本的なコマンドハンドラーを作成します。

Pumpkin には独自のコマンド処理システムがあり、各コマンドが持つ「ツリー」を中心に設計されています。
このツリーはコマンドとその引数の正確な構造を定義します。ツリー内の各ノードはコマンドまたは引数を
表し、実行するコマンドとそのパラメーターを決定するためにツリーをたどります。

このチュートリアルの基になったオリジナルの
[Rock-Paper-Scissors プラグイン](https://github.com/ploxxxy/rock-paper-scissors-mc) を書いてくれた
[ploxxxy](https://github.com/ploxxxy) にも感謝します。

## 基本部分の追加

Pumpkin の各コマンドは、`CommandHandler` トレイトを実装する構造体として定義されます。
このトレイトでは、送信者、サーバー、消費済み引数をパラメーターに取り、`Result<i32, CommandError>` を返す
`async` な `handle` メソッドの実装が必要です。では、
この構造体を定義しましょう:

```rust
use pumpkin_plugin_api::{
    Context, Plugin, PluginMetadata, Server,
    command::{Command, CommandError, CommandNode, CommandSender, ConsumedArgs},
    commands::CommandHandler,
    permission::{Permission, PermissionDefault},
    text::{NamedColor, TextComponent},
};

struct RockPaperScissorsExecutor;
impl CommandHandler for RockPaperScissorsExecutor {
    async fn handle(
        &self,
        _sender: CommandSender,
        _server: Server,
        _args: ConsumedArgs,
    ) -> Result<i32, CommandError> {
        Ok(1)
    }
}
```

このコードは、`CommandHandler` トレイトを実装する空の構造体 `RockPaperScissorsExecutor` を定義します。
`handle` メソッドは呼び出されると `Ok(1)` を返すように定義されています。
インポートには、このチュートリアルで後ほど使用する型も含まれています。

## ヘルパー列挙型の追加

まず、次のコマンドで `rand` クレートをインストールします:

```bash
cargo add rand
```

作業を簡単にするため、ゲームの選択肢と結果を表す列挙型をいくつか定義し、
ランダムな選択肢を生成して結果を判定する関数もいくつか定義します。これらをプラグインのコードに追加してください。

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

次に、`Choice` パラメーターを受け取るように `RockPaperScissorsExecutor` 構造体を変更し、
ゲームロジックを実装します。

```rust
struct RockPaperScissorsExecutor(Choice); // [!code ++]
struct RockPaperScissorsExecutor; // [!code --]

impl CommandHandler for RockPaperScissorsExecutor {
    async fn handle(
        &self,
        sender: CommandSender,
        _server: Server,
        _args: ConsumedArgs,
    ) -> Result<i32, CommandError> {
        let player_choice = self.0; // [!code ++:3]
        let computer_choice = get_random_choice();
        Ok(1)
    }
}
```

このコードにより、後でプレイヤーの選択を渡してゲームロジック内で使用し、
コンピューターの選択と比較してゲームの結果を判定できるようになります。

## ゲームロジックの実装

それでは、実際のゲームロジックを実装し、
結果をプレイヤーに表示する作業に進みます。

まず、プレイヤー自身とコンピューターの選択をプレイヤーに表示します。このコードをプラグインに追加してください:

```rust
impl CommandHandler for RockPaperScissorsExecutor {
    async fn handle(
        &self,
        sender: CommandSender,
        _server: Server,
        _args: ConsumedArgs,
    ) -> Result<i32, CommandError> {
        let player_choice = self.0;
        let computer_choice = get_random_choice();
        
        // [!code ++:9]
        let you_chose = TextComponent::text("You chose: ")
            .add_child(TextComponent::text(&format!("{:?}", player_choice)))
            .color_named(NamedColor::Aqua);
        sender.send_message(you_chose);

        let i_chose = TextComponent::text("I chose: ")
            .add_child(TextComponent::text(&format!("{:?}", computer_choice)))
            .color_named(NamedColor::Gold);
        sender.send_message(i_chose);
    }
}
```

次に、ゲームの結果を計算してプレイヤーに表示します。このコードをプラグインに追加してください:

```rust
impl CommandHandler for RockPaperScissorsExecutor {
    async fn handle(
        &self,
        sender: CommandSender,
        _server: Server,
        _args: ConsumedArgs,
    ) -> Result<i32, CommandError> {
        // Existing Code

        let message = match player_choice.beats(&computer_choice) { // [!code ++:6]
            Outcome::Win => TextComponent::text("You win!").color_named(NamedColor::Green),
            Outcome::Lose => TextComponent::text("You lose!").color_named(NamedColor::Red),
            Outcome::Draw => TextComponent::text("It's a tie!").color_named(NamedColor::Yellow),
        };
        sender.send_message(message);

        Ok(1)
    }
}
```

これだけです！コアロジックは完成しました。あとは最後の作業が 1 つ残っているだけです。

## コマンドツリーの構築と登録

前述のとおり、コマンドツリーを構築してサーバーに登録する必要があります。これにより、
プレイヤーがプラグインのコマンドを実行できるようになります。

コマンドツリーの構築はそれほど難しくありませんが、コマンドとその引数の正確な構造を
把握している必要があります。ここでは、必須引数を 1 つ（プレイヤーの選択）受け取る
`rock-paper-scissors` という名前のコマンドを扱います。

コマンドツリーは `Command::new()` 関数で初期化します。この関数は 2 つの引数を取ります。
1 つは名前のリストで、先頭がメインのコマンド名、残りがそのコマンドの別名です。
もう 1 つはヘルプメニューでコマンドを説明するためのコマンド説明です。
その後、`.then()` メソッドを使ってツリーに「ブランチ」を追加できます。`.then()` はコマンドを返すので、
呼び出しをチェーンできます。このメソッドは「リーフ」を受け取り、リーフは
`CommandNode::literal()` または `CommandNode::argument()` 関数で構築できます。

Rock-Paper-Scissors コマンドでは、プレイヤーの選択ごとに `CommandNode::literal()`
リーフノードを持つ 3 つのブランチを作成します。また、コマンドツリーをサーバーに登録し、
`hello-pumpkin:command.rockpaperscissors` という `permission` を付与します。これにより、
その権限を持つ誰もがコマンドを実行できるようになります。次のコードを `on_load()` メソッドに追加してください:

```rust
struct HelloPlugin;
impl Plugin for HelloPlugin {
    fn new() -> Self {
        HelloPlugin
    }

    fn metadata(&self) -> PluginMetadata {
        // Existing Code
    }

    async fn on_load(&self, context: Context) -> pumpkin_plugin_api::Result<()> {
        // Existing Code

        let command = Command::new( // [!code ++:21]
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
        context
            .register_command(command, "hello-pumpkin:command.rockpaperscissors".to_string())
            .await;
        Ok(())
    }
}
```

これだけです！プラグインをコンパイルしたら、次のコマンドを実行してテストできます:

```bash
/rps rock
```
