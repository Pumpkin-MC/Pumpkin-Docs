# Een eventhandler schrijven

Eventhandlers zijn een van de belangrijkste functies van plugins. Ze laten een plugin meekijken in de interne werking van
de server en het gedrag ervan aanpassen om een andere actie uit te voeren. Als eenvoudig voorbeeld implementeren we een
handler voor de `PlayerJoinEvent` en de `PlayerLeaveEvent`.

## Een event implementeren

Individuele eventhandlers zijn gewoon structs die de trait `EventHandler<E>` implementeren (waarbij `E` een specifiek event is, zoals `PlayerJoinEvent`).

### Wat zijn blokkerende events?

Het eventsysteem van Pumpkin-plugins maakt onderscheid tussen twee soorten events: blokkerend en niet-blokkerend. Elk soort
heeft zijn voordelen:

#### Blokkerende events

```diff
Voordelen:
+ Kunnen het event aanpassen (bijvoorbeeld het join-bericht bewerken)
+ Kunnen het event annuleren
+ Hebben een prioriteitssysteem
Nadelen:
- Worden achter elkaar uitgevoerd
- Kunnen de server vertragen als ze niet goed zijn geïmplementeerd
```

#### Niet-blokkerende events

```diff
Voordelen:
+ Worden gelijktijdig uitgevoerd
+ Worden uitgevoerd nadat alle blokkerende events klaar zijn
+ Kunnen het event nog steeds lezen en erop reageren (bijvoorbeeld de speler een bericht sturen)
Nadelen:
- Kunnen het event niet aanpassen of annuleren
- Hebben geen prioriteitssysteem
- Bieden minder controle over het event
```

### Een handler schrijven

Omdat ons hoofddoel hier is om het welkomstbericht te veranderen dat de speler ziet bij het joinen van een server, kiezen we
het blokkerende eventtype met een normale prioriteit.

:::code-group

```rust [lib.rs]
// [!code ++:13]
use pumpkin_plugin_api::{
    Context, Plugin, PluginMetadata, Server,
    events::{EventHandler, EventPriority, EventRef, PlayerJoinEvent},
    text::TextComponent,
};
use tracing::*;

struct MyJoinHandler;
impl EventHandler<PlayerJoinEvent> for MyJoinHandler {
    async fn handle(&self, _server: Server, event: EventRef<'_, PlayerJoinEvent>) {
        let _ = event.update(|join| join.join_message = TextComponent::text("Hello, world!"));
    }
}
```

:::

**Uitleg**:

- `struct MyJoinHandler;`: De struct voor onze eventhandler
- `handle` is `async` en geeft niets terug. De `EventRef` geeft toegang tot het actuele event: `get` leest het, `set` vervangt het, en `update` leest het, past er een closure op toe en schrijft het terug.
- Alleen een blokkerende handler kan het event aanpassen. In een niet-blokkerende handler geven `set` en `update` een `EventAccessError` terug. We registreren deze handler als blokkerend, dus de aanpassing wordt doorgevoerd.

### De handler registreren

Nu we de eventhandler hebben geschreven, moeten we de plugin vertellen dat hij hem moet gebruiken. Dat doen we door één
regel toe te voegen aan de methode `on_load`:
:::code-group

```rust [lib.rs]
struct HelloPlugin;
impl Plugin for HelloPlugin {
    fn new() -> Self {
        HelloPlugin
    }

    fn metadata(&self) -> PluginMetadata {
        // ...
    }

    async fn on_load(&self, context: Context) -> pumpkin_plugin_api::Result<()> {
        info!("Hello from the example plugin!");
        context.register_event_handler(MyJoinHandler, EventPriority::Normal, true);
        Ok(())
    }

    async fn on_unload(&self, _context: Context) -> pumpkin_plugin_api::Result<()> {
        info!("Example plugin unloaded. Goodbye!");
        Ok(())
    }
}
```

:::
Als we de plugin nu bouwen en de server joinen, zouden we het bericht "Hello, world!" moeten zien!

## Een leave-event toevoegen

Probeer als oefening voor de lezer een `PlayerLeaveEvent` toe te voegen.
