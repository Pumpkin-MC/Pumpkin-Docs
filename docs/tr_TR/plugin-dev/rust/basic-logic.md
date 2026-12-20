# Temel mantığı yazma

## Eklenti temeli

Basit bir eklentide bile perde arkasında çok şey olur, bu yüzden eklenti geliştirmeyi büyük ölçüde basitleştirmek için `pumpkin-plugin-api` crate'ini kullanarak temel, boş bir eklenti oluşturacağız.

:::code-group

```rust:line-numbers [lib.rs]
use pumpkin_plugin_api::{Context, Plugin, PluginMetadata};
use tracing::*;

struct HelloPlugin;
impl Plugin for HelloPlugin {
    fn new() -> Self {
        HelloPlugin
    }

    fn metadata(&self) -> PluginMetadata {
        PluginMetadata {
            name: "Hello Plugin".into(),
            version: env!("CARGO_PKG_VERSION").into(),
            authors: vec!["Bjorn".into()],
            description: "A simple example plugin".into(),
            dependencies: vec![],
            permissions: vec![],
        }
    }

    async fn on_load(&self, _context: Context) -> pumpkin_plugin_api::Result<()> {
        info!("Hello from the example plugin!");
        Ok(())
    }

    async fn on_unload(&self, _context: Context) -> pumpkin_plugin_api::Result<()> {
        info!("Example plugin unloaded. Goodbye!");
        Ok(())
    }
}

pumpkin_plugin_api::register_plugin!(HelloPlugin);
```

:::

Bu, boş bir eklenti oluşturur ve Pumpkin tarafından yüklenebilmesi için gerekli tüm yöntemleri uygular.

`new` ve `metadata` sıradan fonksiyonlardır; `on_load` ve `on_unload` ise `async`'tir. Bu sayede ana makineye (host)
yapılan çağrıları, örneğin bir komut kaydetmeyi, `.await` ile bekleyebilirler.

Artık eklentimizi ilk kez derlemeyi deneyebiliriz. Bunun için proje klasörünüzde şu komutu çalıştırın:

```bash
cargo build --release
```

Release modunda derlemek zorunda değilsiniz, ancak bu wasm eklentisinin boyutunu büyük ölçüde küçültür ve başlangıç
sürelerini kısaltır.

Her şey yolunda gittiyse aşağıdakine benzer bir mesaj görmelisiniz:

```log
╰─ cargo build --release
   Compiling hello-pumpkin-wasm v0.1.0 (/home/bjorn/Documents/GitHub/Hello-Pumpkin-Wasm)
    Finished `release` profile [optimized] target(s) in 0.05s
```

Artık `./target/wasm32-wasip3/release` klasörüne (veya `--release` kullanmadıysanız `./target/wasm32-wasip3/debug` klasörüne) gidip eklenti ikili dosyanızı bulabilirsiniz. Dosya adı aşağıdakine benzer olacaktır.

```
hello_pumpkin_wasm.wasm
```

::: info NOTE
`Cargo.toml` dosyasında farklı bir proje adı kullandıysanız, proje adınızı içeren bir dosya arayın.
:::

Bu dosyayı istediğiniz gibi yeniden adlandırabilirsiniz; ancak dosya uzantısını (`.wasm`) aynı tutmalısınız.

## Eklentiyi test etmek

Artık eklenti ikili dosyamız olduğuna göre, Pumpkin sunucusunda test edebiliriz. Eklenti yüklemek, yeni derlediğimiz eklenti ikili dosyasını Pumpkin sunucunuzun `plugins/` klasörüne koymak kadar basittir!

Sunucuyu başlattığınızda ve `/plugins` komutunu çalıştırdığınızda şöyle bir çıktı görmelisiniz:

```text
Plugins (1):  Hello Plugin
```

## `Context` nesnesinde uygulanan yöntemler

```rust
fn get_server(&self) -> Server
```

Sunucunun bir örneğini döndürür.

```rust
async fn register_command(&self, command: Command, permission: String)
```

Komut için gereken yetkiyle birlikte yeni bir komut işleyicisi kaydeder.

```rust
fn register_permission(&self, permission: &Permission) -> Result<(), String>
```

Sunucuya yeni bir yetki düğümü (permission node) kaydeder.

```rust
fn register_event_handler<E, H>(&self, handler: H, event_priority: EventPriority, blocking: bool) -> u32
```

Belirli bir öncelik ve bloklayıcı olup olmadığıyla birlikte yeni bir olay işleyicisi kaydeder ve işleyicinin kimliğini (id) döndürür.
