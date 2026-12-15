# Migrando Inventários e GUIs do Bukkit

Criar GUIs de inventário (como menus de baú, interfaces de loja ou janelas personalizadas de jogador) é uma tarefa comum no desenvolvimento de plugins para Minecraft.

No Bukkit, GUIs personalizadas são criadas usando `Bukkit.createInventory()` e manipuladas via `InventoryClickEvent`. No Pumpkin, os plugins criam menus com a **API de GUI** (`Gui`) e interceptam cliques com um handler de `InventoryClickEvent`.

---

## Principais Diferenças

| Recurso | Bukkit / Spigot | Pumpkin |
| :--- | :--- | :--- |
| **Criação de Inventário** | `Bukkit.createInventory(owner, size, title)` | `Gui::new(Screen::Generic9x1, title)` |
| **Abertura de Janelas** | `player.openInventory(inv)` | `player.open_gui(gui)` |
| **Interceptação de Cliques** | Manipulação via `InventoryClickEvent` | `EventHandler<InventoryClickEvent>` |
| **Empilhamento de Itens** | `ItemStack` com `ItemMeta` | `ItemStack` com componentes / NBT |

---

## Comparação de Código: Abrindo uma GUI de Menu Personalizada

### 1. Implementação no Bukkit (Java)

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

### 2. Implementação no Pumpkin (Rust)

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

O `InventoryClickEvent` não inclui o título do inventário, então o handler reconhece o menu pelo tipo de janela. Registre-o como handler bloqueante no `on_load`, pois apenas handlers bloqueantes podem cancelar o clique:

```rust
context.register_event_handler(MenuClickHandler, EventPriority::Normal, true);
```
