# 從 Bukkit 遷移物品欄與 GUI

建立物品欄 GUI（例如箱子選單、商店介面或自訂玩家視窗）是 Minecraft 插件開發中的一項常見任務。

在 Bukkit 中，自訂 GUI 使用 `Bukkit.createInventory()` 建立，並透過 `InventoryClickEvent` 處理。在 Pumpkin 中，插件使用 **GUI API**（`Gui`）建立選單，並透過 `InventoryClickEvent` 處理器攔截點選。

---

## 主要區別

| 功能 | Bukkit / Spigot | Pumpkin |
| :--- | :--- | :--- |
| **物品欄建立** | `Bukkit.createInventory(owner, size, title)` | `Gui::new(Screen::Generic9x1, title)` |
| **開啟視窗** | `player.openInventory(inv)` | `player.open_gui(gui).await` |
| **點選攔截** | 處理 `InventoryClickEvent` | `EventHandler<InventoryClickEvent>` |
| **物品堆疊** | 帶有 `ItemMeta` 的 `ItemStack` | 帶有元件 / NBT 的 `ItemStack` |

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

使用 [Rust 專案設定](../rust/creating-project) 中適用於 Pumpkin 0.3 和 WIT 0.2 的依賴。將以下模組儲存為 `src/gui.rs`。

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

`window_type` 表示視窗類型。`InventoryClickEvent` 不提供物品欄標題或容器 ID。此範例會取消所有 `Generic9x1` 視窗中的點選，包括其他插件開啟的選單，並在點選欄位 4 時傳送訊息。實際使用時，請先確認玩家目前開啟的選單屬於你的插件，再取消點選或傳送訊息。請在 `on_load` 中將處理器註冊為阻塞式處理器，讓它可以取消點選。

在 `src/lib.rs` 中宣告 `mod gui;`，將 `on_load` 的參數 `_context` 改名為 `context` 後加入以下注冊程式碼。需要展示選單時，呼叫 `gui::open_custom_menu(&player).await`。

```rust
context.register_event_handler(gui::MenuClickHandler, pumpkin_plugin_api::EventPriority::Normal, true);
```
