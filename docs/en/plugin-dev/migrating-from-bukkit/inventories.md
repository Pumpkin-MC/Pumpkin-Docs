# Migrating Inventories & GUIs from Bukkit

Creating inventory GUIs (like chest menus, shop interfaces, or custom player windows) is a common task in Minecraft plugin development.

In Bukkit, custom GUIs are created using `Bukkit.createInventory()` and handled via `InventoryClickEvent`. In Pumpkin, plugins build menus with the **GUI API** (`Gui`) and intercept clicks with an `InventoryClickEvent` handler.

---

## Key Differences

| Feature | Bukkit / Spigot | Pumpkin |
| :--- | :--- | :--- |
| **Inventory Creation** | `Bukkit.createInventory(owner, size, title)` | `Gui::new(Screen::Generic9x1, title)` |
| **Opening Windows** | `player.openInventory(inv)` | `player.open_gui(gui).await` |
| **Click Interception** | `InventoryClickEvent` handling | `EventHandler<InventoryClickEvent>` |
| **Item Stacking** | `ItemStack` with `ItemMeta` | `ItemStack` with components / NBT |

---

## Code Comparison: Opening a Custom Menu GUI

### 1. Bukkit Implementation (Java)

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

### 2. Pumpkin Implementation (Rust)

Use the [Rust project setup](../rust/creating-project) for Pumpkin 0.3 and WIT 0.2. Save this module as `src/gui.rs`.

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

`window_type` identifies the screen type. `InventoryClickEvent` provides neither the inventory title nor a container ID. This demonstration cancels clicks in every `Generic9x1` window, including menus opened by other plugins, and sends the message on slot 4 in any matching window. In a production plugin, verify that the player's current menu belongs to your plugin before cancelling clicks or sending the message. Register the handler as blocking in `on_load` to allow it to cancel clicks.

Declare `mod gui;` in `src/lib.rs`. Rename the `on_load` parameter `_context` to `context` and add the following registration. Call `gui::open_custom_menu(&player).await` when you want to show the menu.

```rust
context.register_event_handler(gui::MenuClickHandler, pumpkin_plugin_api::EventPriority::Normal, true);
```
