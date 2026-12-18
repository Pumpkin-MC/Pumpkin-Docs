# Bir Olay İşleyicisi Yazma

Olay işleyicileri, eklentilerin ana işlevlerinden biridir. Bir eklentinin sunucunun iç işleyişine dokunmasına ve davranışını değiştirerek başka bir eylem gerçekleştirmesine olanak tanırlar. Basit bir örnek olarak `PlayerJoinEvent` ve `PlayerLeaveEvent` için işleyiciler uygulayacağız.

## Bir olayı uygulama

Tekil olay işleyicileri, `EventHandler<E>` trait'ini uygulayan struct'lardır (`E`, `PlayerJoinEvent` gibi belirli bir olaydır).

### Bloklayıcı olaylar nedir?

Pumpkin eklenti olay sistemi iki tür olayı ayırt eder: bloklayıcı ve bloklayıcı olmayan. Her birinin faydaları vardır:

#### Bloklayıcı olaylar

```diff
Artılar:
+ Olayı değiştirebilir (ör. katılma mesajını düzenlemek)
+ Olayı iptal edebilir
+ Öncelik sistemi vardır
Eksiler:
- Sırayla yürütülür
- İyi uygulanmazsa sunucuyu yavaşlatabilir
```

#### Bloklayıcı olmayan olaylar

```diff
Artılar:
+ Eşzamanlı yürütülür
+ Tüm bloklayıcı olaylar bittikten sonra yürütülür
+ Olayı yine okuyup buna göre hareket edebilir (ör. oyuncuya mesaj göndermek)
Eksiler:
- Olayı değiştiremez veya iptal edemez
- Öncelik sistemi yoktur
- Olay üzerinde daha az kontrol sağlar
```

### Bir işleyici yazma

Buradaki temel amacımız oyuncunun sunucuya katıldığında gördüğü hoş geldin mesajını değiştirmek olduğu için, normal öncelikli bloklayıcı olay türünü seçeceğiz.

:::code-group

```rust [lib.rs]
// [!code ++:13]
use pumpkin_plugin_api::{
    Context, Plugin, PluginMetadata, Server,
    events::{EventHandler, EventPriority, EventRef, PlayerJoinEvent},
    text::TextComponent,
};
use tracing::*;

struct MyJoinHandler;
impl EventHandler<PlayerJoinEvent> for MyJoinHandler {
    async fn handle(&self, _server: Server, event: EventRef<'_, PlayerJoinEvent>) {
        let _ = event.update(|join| join.join_message = TextComponent::text("Hello, world!"));
    }
}
```

:::

**Açıklama**:

- `struct MyJoinHandler;`: Olay işleyicimiz için struct
- `handle` `async`'tir ve hiçbir şey döndürmez. `EventRef`, canlı olaya erişim sağlar: `get` olayı okur, `set` olayın yerine yenisini koyar, `update` ise olayı okuyup bir closure uygular ve geri yazar.
- Olayı yalnızca bloklayıcı bir işleyici değiştirebilir. Bloklayıcı olmayan bir işleyicide `set` ve `update` bir `EventAccessError` döndürür. Bu işleyiciyi bloklayıcı olarak kaydedeceğiz, bu yüzden güncelleme uygulanır.

### İşleyiciyi kaydetme

Artık olay işleyicisini yazdığımıza göre, eklentiye bunu kullanmasını söylememiz gerekiyor. Bunu `on_load` yöntemine tek bir satır ekleyerek yapabiliriz:
:::code-group

```rust [lib.rs]
struct HelloPlugin;
impl Plugin for HelloPlugin {
    fn new() -> Self {
        HelloPlugin
    }

    fn metadata(&self) -> PluginMetadata {
        // ...
    }

    async fn on_load(&self, context: Context) -> pumpkin_plugin_api::Result<()> {
        info!("Hello from the example plugin!");
        context.register_event_handler(MyJoinHandler, EventPriority::Normal, true);
        Ok(())
    }

    async fn on_unload(&self, _context: Context) -> pumpkin_plugin_api::Result<()> {
        info!("Example plugin unloaded. Goodbye!");
        Ok(())
    }
}
```

:::
Artık eklentiyi derleyip sunucuya katıldığımızda "Hello, world!" mesajını görmeliyiz!

## Ayrılma olayı ekleme

Okuyucu için bir alıştırma olarak, bir `PlayerLeaveEvent` eklemeyi deneyin.
