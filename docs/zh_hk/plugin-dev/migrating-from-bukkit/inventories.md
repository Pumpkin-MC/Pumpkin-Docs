# 從 Bukkit 遷移物品欄與 GUI

建立物品欄 GUI（例如箱子選單、商店界面或自訂玩家窗口）是 Minecraft 插件開發中的一項常見任務。

在 Bukkit 中，自訂 GUI 使用 `Bukkit.createInventory()` 建立，並透過 `InventoryClickEvent` 處理。在 Pumpkin 中，插件使用 **GUI API**（`Gui`）建立選單，並透過 `InventoryClickEvent` 處理器攔截點選。

---

## 主要區別

| 功能 | Bukkit / Spigot | Pumpkin |
| :--- | :--- | :--- |
| **物品欄建立** | `Bukkit.createInventory(owner, size, title)` | `Gui::new(Screen::Generic9x1, title)` |
| **開啟窗口** | `player.openInventory(inv)` | `player.open_gui(gui)` |
| **點選攔截** | 處理 `InventoryClickEvent` | `EventHandler<InventoryClickEvent>` |
| **物品堆棧** | 帶有 `ItemMeta` 的 `ItemStack` | 帶有元件 / NBT 的 `ItemStack` |

---

## 程式碼對比：開啟自訂選單 GUI

### 1. Bukkit 實現（Java）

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

### 2. Pumpkin 實現（Rust）

```rust [gui.rs]
use pumpkin_plugin_api::{
    ItemStack, Player, Screen, Server,
    events::{EventHandler, EventRef, InventoryClickEvent},
    gui::Gui,
    text::TextComponent,
};

pub async fn open_custom_menu(player: &Player) {
    // 1. 建立一個 9 欄位的箱子視窗
    let gui = Gui::new(Screen::Generic9x1, TextComponent::text("Custom Menu"));

    // 2. 在欄位 4 中設定物品
    let item = ItemStack::new("minecraft:diamond", 1);
    item.set_custom_name(Some(TextComponent::text("Click Me!"))).await;
    gui.set_item(4, item).await;

    // 3. 為玩家開啟視窗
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

`InventoryClickEvent` 不包含物品欄標題，因此處理器透過窗口類型識別選單。只有阻塞式處理器才能取消點選，所以請在 `on_load` 中將其註冊為阻塞式處理器：

```rust
context.register_event_handler(MenuClickHandler, EventPriority::Normal, true);
```
