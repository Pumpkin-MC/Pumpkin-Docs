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

Este exemplo requer Pumpkin `0.3.0+26.4-26.70`. No `Cargo.toml`, substitua a dependência `pumpkin-plugin-api` do guia de configuração do Rust pela linha abaixo.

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

`window_type` indica o tipo de janela. O `InventoryClickEvent` não inclui o título do inventário nem o ID do contêiner. Este exemplo cancela cliques em todas as janelas `Generic9x1`, inclusive em menus abertos por outros plugins, e envia a mensagem ao clicar no slot 4. Em produção, verifique se o menu atual do jogador pertence ao seu plugin antes de cancelar cliques ou enviar a mensagem. Registre o handler como bloqueante em `on_load` para que possa cancelar cliques.

```rust
context.register_event_handler(MenuClickHandler, EventPriority::Normal, true);
```
