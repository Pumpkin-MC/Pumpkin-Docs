# Bukkit からのインベントリと GUI の移行

インベントリ GUI（チェストメニュー、ショップ画面、カスタムのプレイヤーウィンドウなど）の作成は、Minecraft プラグイン開発でよくある作業です。

Bukkit では、カスタム GUI は `Bukkit.createInventory()` で作成し、`InventoryClickEvent` で処理します。Pumpkin では、プラグインは **GUI API** (`Gui`) でメニューを構築し、`InventoryClickEvent` ハンドラーでクリックを捕捉します。

---

## 主な違い

| 機能 | Bukkit / Spigot | Pumpkin |
| :--- | :--- | :--- |
| **インベントリの作成** | `Bukkit.createInventory(owner, size, title)` | `Gui::new(Screen::Generic9x1, title)` |
| **ウィンドウを開く** | `player.openInventory(inv)` | `player.open_gui(gui)` |
| **クリックの捕捉** | `InventoryClickEvent` の処理 | `EventHandler<InventoryClickEvent>` |
| **アイテムの積み重ね** | `ItemMeta` 付きの `ItemStack` | コンポーネント / NBT 付きの `ItemStack` |

---

## コード比較: カスタムメニュー GUI を開く

### 1. Bukkit での実装 (Java)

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

### 2. Pumpkin での実装 (Rust)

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
