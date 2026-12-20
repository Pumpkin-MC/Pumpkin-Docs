# Event‑Handler schreiben

Event‑Handler gehören zu den Hauptfunktionen von Plugins. Sie ermöglichen es einem Plugin, auf die internen Abläufe des Servers zuzugreifen und dessen Verhalten zu ändern, um bestimmte Aktionen auszuführen. Als einfaches Beispiel implementieren wir einen Handler für das `PlayerJoinEvent` und das `PlayerLeaveEvent`.

## Ein Event implementieren

Event‑Handler sind einfache Structs, die das Trait `EventHandler<E>` implementieren (wobei `E` ein konkretes Event ist, z. B. `PlayerJoinEvent`).

### Was sind blockierende Events?

Das Event‑System der Pumpkin‑Plugins unterscheidet zwischen zwei Eventtypen: blockierend und nicht‑blockierend. Jeder Typ hat seine Vorteile:

#### Blockierende Events

```diff
Vorteile:
+ Das Event kann modifiziert werden (z. B. die Beitrittsnachricht bearbeiten)
+ Das Event kann abgebrochen werden
+ Es gibt ein Prioritätssystem
Nachteile:
- Werden sequenziell ausgeführt
- Können den Server verlangsamen, wenn sie nicht gut implementiert sind
```

#### Nicht‑blockierende Events

```diff
Vorteile:
+ Werden gleichzeitig ausgeführt
+ Werden ausgeführt, nachdem alle blockierenden Events abgeschlossen sind
+ Können das Event weiterhin lesen und darauf reagieren (z. B. dem Spieler eine Nachricht senden)
Nachteile:
- Das Event kann nicht modifiziert oder abgebrochen werden
- Es gibt kein Prioritätssystem
- Bieten weniger Kontrolle über das Event
```

### Handler schreiben

Um die Willkommensnachricht beim Beitritt zu ändern, wählen wir ein blockierendes Event mit normaler Priorität.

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

**Erläuterungen**:

- `struct MyJoinHandler;`: Die Struktur für unseren Event‑Handler
- `handle` ist `async` und gibt nichts zurück. Die `EventRef` gibt Zugriff auf das laufende Event: `get` liest es, `set` ersetzt es, und `update` liest es, wendet eine Closure darauf an und schreibt es zurück.
- Nur ein blockierender Handler kann das Event verändern. In einem nicht‑blockierenden Handler liefern `set` und `update` einen `EventAccessError`. Wir registrieren diesen Handler als blockierend, deshalb wird die Änderung übernommen.

### Handler registrieren

Nachdem wir den Event‑Handler geschrieben haben, müssen wir dem Plugin mitteilen, dass es ihn verwenden soll. Dies erreichen wir durch Hinzufügen einer einzigen Zeile zur `on_load`‑Methode:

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

Wenn wir das Plugin nun bauen und dem Server beitreten, sollten wir die Nachricht „Hello, world!“ sehen!

## Ein Leave‑Event hinzufügen

Als Übung für dich: Versuche, ein `PlayerLeaveEvent` hinzuzufügen.
