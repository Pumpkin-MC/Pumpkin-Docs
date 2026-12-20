# Inventare & GUIs von Bukkit migrieren

Das Erstellen von Inventar-GUIs (wie Kisten-Menüs, Shop-Oberflächen oder benutzerdefinierten Spielerfenstern) ist eine alltägliche Aufgabe bei der Minecraft-Plugin-Entwicklung.

In Bukkit werden benutzerdefinierte GUIs über `Bukkit.createInventory()` erstellt und via `InventoryClickEvent` verarbeitet. In Pumpkin erstellen Plugins Menüs mit der **GUI-API** (`Gui`) und fangen Klicks mit einem `InventoryClickEvent`-Handler ab.

---

## Wesentliche Unterschiede

| Merkmal | Bukkit / Spigot | Pumpkin |
| :--- | :--- | :--- |
| **Inventar-Erstellung** | `Bukkit.createInventory(owner, size, title)` | `Gui::new(Screen::Generic9x1, title)` |
| **Öffnen von Fenstern** | `player.openInventory(inv)` | `player.open_gui(gui)` |
| **Klicks abfangen** | Verarbeitung via `InventoryClickEvent` | `EventHandler<InventoryClickEvent>` |
| **Item-Stacking** | `ItemStack` mit `ItemMeta` | `ItemStack` mit Komponenten / NBT |

---

## Code-Vergleich: Öffnen eines benutzerdefinierten GUI-Menüs

### 1. Bukkit-Implementierung (Java)

```java [MenuGUI.java]
public class MenuGUI implements Listener {

    public void openMenu(Player player) {
        Inventory inv = Bukkit.createInventory(null, 9, Component.text("Custom Menu"));

        ItemStack item = new ItemStack(Material.DIAMOND);
        ItemMeta meta = item.getItemMeta();
        meta.displayName(Component.text("Click Me!"));
        item.setItemMeta(meta);

        inv.setItem(4, item);
        player.openInventory(inv);
    }

    @EventHandler
    public void onInventoryClick(InventoryClickEvent event) {
        if (event.getView().getTitle().equals("Custom Menu")) {
            event.setCancelled(true);
            if (event.getSlot() == 4) {
                event.getWhoClicked().sendMessage("Diamond clicked!");
            }
        }
    }
}
```

### 2. Pumpkin-Implementierung (Rust)

Dieses Beispiel benötigt Pumpkin `0.3.0+26.4-26.70`. Ersetze in `Cargo.toml` den Eintrag für `pumpkin-plugin-api` aus der Rust-Einrichtungsanleitung durch den folgenden Eintrag.

```toml [Cargo.toml]
pumpkin-plugin-api = "0.3.0+26.4-26.70"
```

```rust [gui.rs]
use pumpkin_plugin_api::{
    ItemStack, Player, Screen, Server,
    events::{EventHandler, EventRef, InventoryClickEvent},
    gui::Gui,
    text::TextComponent,
};

pub async fn open_custom_menu(player: &Player) {
    // 1. Erstelle ein Truhenfenster mit 9 Slots
    let gui = Gui::new(Screen::Generic9x1, TextComponent::text("Custom Menu"));

    // 2. Setze Gegenstand in Slot 4
    let item = ItemStack::new("minecraft:diamond", 1);
    item.set_custom_name(Some(TextComponent::text("Click Me!"))).await;
    gui.set_item(4, item).await;

    // 3. Öffne Fenster für den Spieler
    player.open_gui(gui).await;
}

pub struct MenuClickHandler;

impl EventHandler<InventoryClickEvent> for MenuClickHandler {
    async fn handle(&self, _server: Server, event: EventRef<'_, InventoryClickEvent>) {
        let _ = event.update(|click| {
            if click.window_type == Some(Screen::Generic9x1) {
                click.cancelled = true;
                if click.slot == 4 {
                    click
                        .player
                        .send_system_message(TextComponent::text("Diamond clicked!"), false);
                }
            }
        });
    }
}
```

`window_type` gibt den Fenstertyp an. `InventoryClickEvent` enthält weder den Inventartitel noch eine Container-ID. Das Beispiel bricht Klicks in allen `Generic9x1`-Fenstern ab, auch in Menüs anderer Plugins, und sendet bei Klicks auf Slot 4 die Nachricht. Prüfe im produktiven Einsatz vor dem Abbrechen eines Klicks oder dem Senden der Nachricht, ob das aktuelle Menü des Spielers zu deinem Plugin gehört. Registriere den Handler in `on_load` als blockierend, damit er Klicks abbrechen kann.

```rust
context.register_event_handler(MenuClickHandler, EventPriority::Normal, true);
```
