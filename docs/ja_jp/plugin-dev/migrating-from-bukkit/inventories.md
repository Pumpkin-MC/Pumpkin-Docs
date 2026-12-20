# Migrating Inventories & GUIs from Bukkit

Creating inventory GUIs (like chest menus, shop interfaces, or custom player windows) is a common task in Minecraft plugin development.

In Bukkit, custom GUIs are created using `Bukkit.createInventory()` and handled via `InventoryClickEvent`. In Pumpkin, plugins build menus with the **GUI API** (`Gui`) and intercept clicks with an `InventoryClickEvent` handler.

---

## Key Differences

| Feature | Bukkit / Spigot | Pumpkin |
| :--- | :--- | :--- |
| **Inventory Creation** | `Bukkit.createInventory(owner, size, title)` | `Gui::new(Screen::Generic9x1, title)` |
| **Opening Windows** | `player.openInventory(inv)` | `player.open_gui(gui)` |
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

この例には Pumpkin `0.3.0+26.4-26.70` が必要です。`Cargo.toml` で、Rust セットアップガイドの `pumpkin-plugin-api` の依存関係を次の行に置き換えてください。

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

`window_type` は画面の種類を表します。`InventoryClickEvent` にはインベントリのタイトルやコンテナ ID がありません。この例は、他のプラグインが開いたメニューを含むすべての `Generic9x1` ウィンドウでクリックをキャンセルし、スロット 4 のクリックでメッセージを送信します。実際のプラグインでは、クリックのキャンセルやメッセージの送信前に、プレイヤーが開いているメニューが自分のプラグインのものか確認してください。クリックをキャンセルできるように、`on_load` でブロッキングハンドラーとして登録します。

```rust
context.register_event_handler(MenuClickHandler, EventPriority::Normal, true);
```
