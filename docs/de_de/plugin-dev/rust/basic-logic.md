# Grundlegende Logik schreiben

## Plugin‑Basis

Auch ein einfaches Plugin hat unter der Haube einiges an Komplexität. Um die Plugin‑Entwicklung stark zu vereinfachen, verwenden wir die `pumpkin-plugin-api`‑Crate, um ein einfaches leeres Plugin zu erstellen.

:::code-group

```rust:line-numbers [lib.rs]
use pumpkin_plugin_api::{Context, Plugin, PluginMetadata};
use tracing::*;

struct HelloPlugin;
impl Plugin for HelloPlugin {
    fn new() -> Self {
        HelloPlugin
    }

    fn metadata(&self) -> PluginMetadata {
        PluginMetadata {
            name: "Hello Plugin".into(),
            version: env!("CARGO_PKG_VERSION").into(),
            authors: vec!["Bjorn".into()],
            description: "A simple example plugin".into(),
            dependencies: vec![],
            permissions: vec![],
        }
    }

    async fn on_load(&self, _context: Context) -> pumpkin_plugin_api::Result<()> {
        info!("Hello from the example plugin!");
        Ok(())
    }

    async fn on_unload(&self, _context: Context) -> pumpkin_plugin_api::Result<()> {
        info!("Example plugin unloaded. Goodbye!");
        Ok(())
    }
}

pumpkin_plugin_api::register_plugin!(HelloPlugin);
```

:::

Dies erzeugt ein leeres Plugin und implementiert alle nötigen Methoden, damit Pumpkin das Plugin laden kann.

`new` und `metadata` sind gewöhnliche Funktionen, während `on_load` und `on_unload` `async` sind. Dadurch können sie
Aufrufe an den Host mit `.await` abwarten, zum Beispiel beim Registrieren eines Befehls.

Wir können unser Plugin nun zum ersten Mal kompilieren. Führe dazu diesen Befehl in deinem Projektordner aus:

```bash
cargo build --release
```

Du musst nicht im Release‑Modus bauen, aber das verkleinert das WASM‑Plugin erheblich und verkürzt die Startzeit.

Wenn alles gut gegangen ist, sollte eine Nachricht wie diese angezeigt werden:

```log
╰─ cargo build --release
   Compiling hello-pumpkin-wasm v0.1.0 (/home/bjorn/Documents/GitHub/Hello-Pumpkin-Wasm)
    Finished `release` profile [optimized] target(s) in 0.05s
```

Nun kannst du in den Ordner `./target/wasm32-wasip3/release` (oder `./target/wasm32-wasip3/debug`, falls nicht `--release` verwendet wurde) wechseln und dort deine Plugin‑Binärdatei finden. Der Dateiname lautet dann zum Beispiel:

```
hello_pumpkin_wasm.wasm
```

::: info NOTE
Wenn du in der `Cargo.toml` einen anderen Projektnamen verwendet hast, suche nach einer Datei, die deinen Projektnamen enthält.
:::

Du kannst die Datei umbenennen, musst aber die Dateiendung (`.wasm`) beibehalten.

## Plugin testen

Nun, da wir die Plugin‑Binärdatei haben, können wir sie auf dem Pumpkin‑Server testen. Ein Plugin zu installieren ist ganz einfach: Kopiere die soeben gebaute Binärdatei in den `plugins/`‑Ordner deines Pumpkin‑Servers!

Starte den Server und führe `/plugins` aus — du solltest eine Ausgabe wie diese sehen:

```text
Plugins (1):  Hello Plugin
```

## Methoden des `Context`‑Objekts

```rust
fn get_server(&self) -> Server
```

Gibt eine Instanz des Servers zurück.

```rust
async fn register_command(&self, command: Command, permission: String)
```

Registriert einen neuen Befehls‑Handler samt der Berechtigung für diesen Befehl.

```rust
fn register_permission(&self, permission: &Permission) -> Result<(), String>
```

Registriert einen neuen Berechtigungsknoten beim Server.

```rust
fn register_event_handler<E, H>(&self, handler: H, event_priority: EventPriority, blocking: bool) -> u32
```

Registriert einen neuen Event‑Handler mit einer festgelegten Priorität und der Angabe, ob er blockierend ist, und gibt die ID des Handlers zurück.
