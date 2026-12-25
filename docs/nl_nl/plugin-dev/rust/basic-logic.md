# De basislogica schrijven

## Plugin-basis

Zelfs in een eenvoudige plugin gebeurt er veel onder de motorkap. Om de ontwikkeling van plugins sterk te vereenvoudigen,
gebruiken we de crate `pumpkin-plugin-api` om een lege basisplugin te maken.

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

Dit maakt een lege plugin en implementeert alle methoden die nodig zijn om de plugin door Pumpkin te laten laden.

`new` en `metadata` zijn gewone functies, terwijl `on_load` en `on_unload` `async` zijn. Daardoor kunnen ze aanroepen
naar de host met `.await` afwachten, zoals het registreren van een commando.

We kunnen nu proberen onze plugin voor het eerst te compileren. Voer hiervoor dit commando uit in je projectmap:

```bash
cargo build --release
```

Je hoeft niet in releasemodus te bouwen, maar dat verkleint de wasm-plugin sterk en verkort de opstarttijd.

Als alles goed is gegaan, zou je een bericht als dit moeten zien:

```log
╰─ cargo build --release
   Compiling hello-pumpkin-wasm v0.1.0 (/home/bjorn/Documents/GitHub/Hello-Pumpkin-Wasm)
    Finished `release` profile [optimized] target(s) in 0.05s
```

Nu kun je naar de map `./target/wasm32-wasip3/release` gaan (of `./target/wasm32-wasip3/debug` als je `--release` niet hebt gebruikt) en je pluginbestand opzoeken. De bestandsnaam ziet er dan als volgt uit.

```
hello_pumpkin_wasm.wasm
```

::: info NOTE
Als je in het bestand `Cargo.toml` een andere projectnaam hebt gebruikt, zoek dan naar een bestand dat je projectnaam bevat.
:::

Je kunt dit bestand hernoemen zoals je wilt, maar de bestandsextensie (`.wasm`) moet hetzelfde blijven.

## De plugin testen

Nu we ons pluginbestand hebben, kunnen we het testen op de Pumpkin-server. Een plugin installeren is zo simpel als het
pluginbestand dat we zojuist hebben gebouwd in de map `plugins/` van je Pumpkin-server plaatsen!

Als je de server opstart en het commando `/plugins` uitvoert, zou je een uitvoer als deze moeten zien:

```text
Plugins (1):  Hello Plugin
```

## Methoden van het `Context`-object

```rust
fn get_server(&self) -> Server
```

Geeft een instantie van de server terug.

```rust
async fn register_command(&self, command: Command, permission: String)
```

Registreert een nieuwe commandohandler, samen met de permissie die voor het commando geldt.

```rust
fn register_permission(&self, permission: &Permission) -> Result<(), String>
```

Registreert een nieuwe permissienode bij de server.

```rust
fn register_event_handler<E, H>(&self, handler: H, event_priority: EventPriority, blocking: bool) -> u32
```

Registreert een nieuwe eventhandler met een bepaalde prioriteit en de keuze of deze blokkerend is of niet, en geeft de id van de handler terug.
