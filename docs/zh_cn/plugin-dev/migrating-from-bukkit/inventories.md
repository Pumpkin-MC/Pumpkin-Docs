# 从 Bukkit 迁移物品栏与 GUI

创建物品栏 GUI（例如箱子菜单、商店界面或自定义玩家窗口）是 Minecraft 插件开发中的一项常见任务。

在 Bukkit 中，自定义 GUI 使用 `Bukkit.createInventory()` 创建，并通过 `InventoryClickEvent` 处理。在 Pumpkin 中，插件使用 **GUI API**（`Gui`）创建菜单，并通过 `InventoryClickEvent` 处理器拦截点击。

---

## 主要区别

| 功能 | Bukkit / Spigot | Pumpkin |
| :--- | :--- | :--- |
| **物品栏创建** | `Bukkit.createInventory(owner, size, title)` | `Gui::new(Screen::Generic9x1, title)` |
| **打开窗口** | `player.openInventory(inv)` | `player.open_gui(gui).await` |
| **点击拦截** | 处理 `InventoryClickEvent` | `EventHandler<InventoryClickEvent>` |
| **物品堆叠** | 带有 `ItemMeta` 的 `ItemStack` | 带有组件 / NBT 的 `ItemStack` |

---

## 代码对比：打开自定义菜单 GUI

### 1. Bukkit 实现（Java）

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

### 2. Pumpkin 实现（Rust）

使用 [Rust 项目配置](../rust/creating-project) 中适用于 Pumpkin 0.3 和 WIT 0.2 的依赖。将以下模块保存为 `src/gui.rs`。

```rust [gui.rs]
use pumpkin_plugin_api::{
    ItemStack, Player, Screen, Server,
    events::{EventHandler, EventRef, InventoryClickEvent},
    gui::Gui,
    text::TextComponent,
};

pub async fn open_custom_menu(player: &Player) {
    // 1. 创建一个 9 槽位的箱子窗口
    let gui = Gui::new(Screen::Generic9x1, TextComponent::text("Custom Menu"));

    // 2. 在槽位 4 中设置物品
    let item = ItemStack::new("minecraft:diamond", 1);
    item.set_custom_name(Some(TextComponent::text("Click Me!"))).await;
    gui.set_item(4, item).await;

    // 3. 为玩家打开窗口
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

`window_type` 表示窗口类型。`InventoryClickEvent` 不提供物品栏标题或容器 ID。此示例会取消所有 `Generic9x1` 窗口中的点击，包括其他插件打开的菜单，并在点击槽位 4 时发送消息。实际使用时，请先确认玩家当前打开的菜单属于你的插件，再取消点击或发送消息。请在 `on_load` 中将处理器注册为阻塞式处理器，使其可以取消点击。

在 `src/lib.rs` 中声明 `mod gui;`，将 `on_load` 的参数 `_context` 改名为 `context` 后加入以下注册代码。需要展示菜单时，调用 `gui::open_custom_menu(&player).await`。

```rust
context.register_event_handler(gui::MenuClickHandler, pumpkin_plugin_api::EventPriority::Normal, true);
```
