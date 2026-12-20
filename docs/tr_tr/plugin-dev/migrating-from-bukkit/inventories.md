# Bukkit'ten Envanterleri ve GUI'leri Taşıma

Envanter GUI'leri (sandık menüleri, mağaza arayüzleri veya özel oyuncu pencereleri gibi) oluşturmak, Minecraft eklenti geliştirmede yaygın bir görevdir.

Bukkit'te özel GUI'ler `Bukkit.createInventory()` kullanılarak oluşturulur ve `InventoryClickEvent` aracılığıyla işlenir. Pumpkin'da ise eklentiler menüleri **GUI API'si** (`Gui`) ile oluşturur ve tıklamaları bir `InventoryClickEvent` işleyicisiyle yakalar.

---

## Temel Farklar

| Özellik | Bukkit / Spigot | Pumpkin |
| :--- | :--- | :--- |
| **Envanter Oluşturma** | `Bukkit.createInventory(owner, size, title)` | `Gui::new(Screen::Generic9x1, title)` |
| **Pencereleri Açma** | `player.openInventory(inv)` | `player.open_gui(gui)` |
| **Tıklamaları Yakalama** | `InventoryClickEvent` işleme | `EventHandler<InventoryClickEvent>` |
| **Eşya Verisi** | `ItemMeta` içeren `ItemStack` | Bileşenler / NBT içeren `ItemStack` |

---

## Kod Karşılaştırması: Özel Menü GUI'si Açma

### 1. Bukkit Uygulaması (Java)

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

### 2. Pumpkin Uygulaması (Rust)

Bu örnek Pumpkin `0.3.0+26.4-26.70` gerektirir. `Cargo.toml` dosyasında Rust kurulum kılavuzundaki `pumpkin-plugin-api` bağımlılığını aşağıdaki satırla değiştirin.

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

`window_type` pencere türünü belirtir. `InventoryClickEvent`, envanter başlığını veya kapsayıcı kimliğini içermez. Bu örnek, diğer eklentilerin açtığı menüler dahil tüm `Generic9x1` pencerelerindeki tıklamaları iptal eder ve 4 numaralı yuvaya tıklandığında mesaj gönderir. Gerçek kullanımda tıklamayı iptal etmeden veya mesaj göndermeden önce oyuncunun açık menüsünün eklentinize ait olduğunu doğrulayın. Tıklamaları iptal edebilmesi için işleyiciyi `on_load` içinde engelleyici olarak kaydedin.

```rust
context.register_event_handler(MenuClickHandler, EventPriority::Normal, true);
```
