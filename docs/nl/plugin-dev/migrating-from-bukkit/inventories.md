# Inventarissen & GUI's migreren van Bukkit

Het maken van inventaris-GUI's (zoals kistmenu's, winkelinterfaces of aangepaste spelervensters) is een veelvoorkomende taak bij de ontwikkeling van Minecraft-plugins.

In Bukkit worden aangepaste GUI's gemaakt met `Bukkit.createInventory()` en afgehandeld via `InventoryClickEvent`. In Pumpkin bouwen plugins menu's met de **GUI-API** (`Gui`) en onderscheppen ze klikken met een `InventoryClickEvent`-handler.

---

## Belangrijkste verschillen

| Functie | Bukkit / Spigot | Pumpkin |
| :--- | :--- | :--- |
| **Inventariscreatie** | `Bukkit.createInventory(owner, size, title)` | `Gui::new(Screen::Generic9x1, title)` |
| **Vensters openen** | `player.openInventory(inv)` | `player.open_gui(gui)` |
| **Klikken onderscheppen** | `InventoryClickEvent`-afhandeling | `EventHandler<InventoryClickEvent>` |
| **Items stapelen** | `ItemStack` met `ItemMeta` | `ItemStack` met componenten / NBT |

---

## Codevergelijking: Een aangepaste GUI-menu openen

### 1. Bukkit-implementatie (Java)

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

### 2. Pumpkin-implementatie (Rust)

```rust [gui.rs]
use pumpkin_plugin_api::{
    ItemStack, Player, Screen, Server,
    events::{EventHandler, EventRef, InventoryClickEvent},
    gui::Gui,
    text::TextComponent,
};

pub async fn open_custom_menu(player: &Player) {
    // 1. Create a 9-slot chest window
    let gui = Gui::new(Screen::Generic9x1, TextComponent::text("Custom Menu"));

    // 2. Set item in slot 4
    let item = ItemStack::new("minecraft:diamond", 1);
    item.set_custom_name(Some(TextComponent::text("Click Me!"))).await;
    gui.set_item(4, item).await;

    // 3. Open window for player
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

`InventoryClickEvent` bevat geen inventaristitel, dus de handler herkent het menu aan het venstertype. Registreer hem in `on_load` als blokkerende handler, want alleen blokkerende handlers kunnen de klik annuleren:

```rust
context.register_event_handler(MenuClickHandler, EventPriority::Normal, true);
```
