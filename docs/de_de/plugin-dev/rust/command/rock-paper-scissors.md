# Einen Befehls‑Handler schreiben

In Minecraft sind Befehle der Hauptweg, über den sowohl normale Spieler als auch Operatoren mit dem Spiel auf einer niedrigeren Ebene interagieren. Sie können für eine Vielzahl von Aufgaben genutzt werden – von einfachen Chat‑Nachrichten bis hin zu komplexen Serververwaltungsbefehlen. In diesem Tutorial erstellen wir einen einfachen Schere‑Stein‑Papier‑Befehl, mit dem Spieler gegen den Server antreten können.

Pumpkin besitzt ein eigenes System zur Befehlsverarbeitung, das auf einem „Baum“ basiert, der die genaue Struktur des Befehls und seiner Argumente beschreibt. Jeder Knoten im Baum repräsentiert einen Befehl oder ein Argument; der Baum wird traversiert, um den auszuführenden Befehl und seine Parameter zu bestimmen.

Wir möchten außerdem [ploxxxy](https://github.com/ploxxxy) für das ursprüngliche [Rock-Paper-Scissors‑Plugin](https://github.com/ploxxxy/rock-paper-scissors-mc) danken, auf dem dieses Tutorial basiert.

## Grundlagen hinzufügen

Jeder Befehl in Pumpkin wird als Struktur definiert, die das Trait `CommandHandler` implementiert. Dieses Trait verlangt die Implementierung einer `async`‑Methode `handle`, die den Sender, den Server und die konsumierten Argumente entgegennimmt und `Result<i32, CommandError>` zurückgibt. Definieren wir diese Struktur jetzt:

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

Dieser Code definiert eine leere Struktur `RockPaperScissorsExecutor`, die das Trait `CommandHandler` implementiert. Die Methode `handle` liefert aktuell einfach `Ok(1)` zurück.
Die Imports enthalten bereits die Typen, die wir später in diesem Tutorial verwenden.

## Hilfs‑Enums hinzufügen

Installiere zuerst die `rand`‑Crate mit

```bash
cargo add rand
```

Um uns die Logik zu vereinfachen, definieren wir außerdem zwei Enums für die möglichen Spielzüge und Spielausgänge sowie Hilfsfunktionen zur Zufallsauswahl und zur Auswertung des Ergebnisses. Füge diese deinem Plugin hinzu:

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

Nun müssen wir die Struktur `RockPaperScissorsExecutor` anpassen, damit sie eine `Choice` annimmt, und die Spiellogik vorbereiten:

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

Dieser Code erlaubt es uns später, die Spielerwahl zu übergeben und mit der Wahl des Servers zu vergleichen, um das Ergebnis des Spiels zu bestimmen.

## Spiel‑Logik implementieren

Nun implementieren wir die eigentliche Spiel‑Logik und zeigen das Ergebnis den Spielern.

Zuerst zeigen wir dem Spieler seine Wahl sowie die Wahl des Servers. Füge diesen Code deinem Plugin hinzu:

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
        let you_chose = TextComponent::text("Du wählst: ")
            .add_child(TextComponent::text(&format!("{:?}", player_choice)))
            .color_named(NamedColor::Aqua);
        sender.send_message(you_chose);

        let i_chose = TextComponent::text("Ich wähle: ")
            .add_child(TextComponent::text(&format!("{:?}", computer_choice)))
            .color_named(NamedColor::Gold);
        sender.send_message(i_chose);
    }
}
```

Als Nächstes berechnen wir das Ergebnis und zeigen es dem Spieler. Füge diesen Code deinem Plugin hinzu:

```rust
impl CommandHandler for RockPaperScissorsExecutor {
    async fn handle(
        &self,
        sender: CommandSender,
        _server: Server,
        _args: ConsumedArgs,
    ) -> Result<i32, CommandError> {
        // Existierender Code

        let message = match player_choice.beats(&computer_choice) { // [!code ++:6]
            Outcome::Win => TextComponent::text("Du gewinnst!").color_named(NamedColor::Green),
            Outcome::Lose => TextComponent::text("Du verlierst!").color_named(NamedColor::Red),
            Outcome::Draw => TextComponent::text("Unentschieden!").color_named(NamedColor::Yellow),
        };
        sender.send_message(message);

        Ok(1)
    }
}
```

Damit ist die Kernlogik abgeschlossen. Es fehlt nur noch eine letzte Sache.

## Befehlsbaum erstellen und registrieren

Wie bereits erwähnt müssen wir einen Befehlsbaum erstellen und beim Server registrieren. Dadurch können Spieler die Befehle unseres Plugins ausführen.

Einen Befehlsbaum zu bauen ist nicht schwer, aber man muss die genaue Struktur des Befehls und seiner Argumente kennen. In unserem Fall haben wir einen Befehl namens `rock-paper-scissors`, der ein erforderliches Argument entgegennimmt (die Wahl des Spielers).

Der Baum wird über `Command::new()` initialisiert. Diese Funktion nimmt zwei Argumente: eine Liste aus Namen (der erste ist der Hauptname, die folgenden sind Aliasse) sowie eine Beschreibung des Befehls, die im Hilfe‑Menü angezeigt wird. Anschließend fügen wir mit der Methode `.then()` „Äste“ hinzu; sie gibt den Befehl zurück, sodass sich Aufrufe verketten lassen. Diese Methode akzeptiert ein „Blatt“, das mit `CommandNode::literal()` oder `CommandNode::argument()` erstellt werden kann.

Für Schere‑Stein‑Papier erstellen wir drei getrennte Äste – jeweils mit einem `CommandNode::literal()` als Blatt für die Wahl des Spielers. Außerdem registrieren wir den Befehlsbaum beim Server mit der Berechtigung (`permission`) `hello-pumpkin:command.rockpaperscissors`; jeder, der diese Berechtigung hat, darf den Befehl ausführen. Ergänze folgenden Code in deiner `on_load()`‑Methode:

```rust
struct HelloPlugin;
impl Plugin for HelloPlugin {
    fn new() -> Self {
        HelloPlugin
    }

    fn metadata(&self) -> PluginMetadata {
        // Existierender Code
    }

    async fn on_load(&self, context: Context) -> pumpkin_plugin_api::Result<()> {
        // Existierender Code

        let command = Command::new( // [!code ++:21]
            &["rps".to_string(), "rockpaperscissors".to_string()],
            "Spiele Schere Stein Papier mit dem Server.",
        )
        .then(CommandNode::literal("rock").execute(RockPaperScissorsExecutor(Choice::Rock)))
        .then(CommandNode::literal("paper").execute(RockPaperScissorsExecutor(Choice::Paper)))
        .then(
            CommandNode::literal("scissors").execute(RockPaperScissorsExecutor(Choice::Scissors)),
        );

        let permission = Permission {
            node: "hello-pumpkin:command.rockpaperscissors".to_string(),
            description: "Erlaubt dem Spieler, Schere Stein Papier zu spielen".to_string(),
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

Und das war's! Wenn du das Plugin kompiliert hast, kannst du es mit folgendem Befehl testen:

```bash
/rps rock
```
