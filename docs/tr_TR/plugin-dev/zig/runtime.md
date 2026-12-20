<script setup>
import ZigRuntime from '../../../.vitepress/components/ZigRuntime.vue'
</script>

# Eklenti nasıl çalışır?

## Pumpkin Preview 3 kullanıyorsa neden Preview 1 adaptörü var? {#adapter}

Diyelim ki doğma noktalarını bir dosyadan okuyan Zig kodunuz var. Zig 0.17.1 ile `wasm32-wasi` hedefi için derlediğinizde standart kütüphane dosyayı okumak için `wasi_snapshot_preview1` içindeki `fd_read` fonksiyonunu çağırabiliyor. Pumpkin ise v0.2 eklentilerine dosya erişimini WASI Preview 3 üzerinden sunuyor. Tek başına derleme hedefini seçmek bu çağrıyı karşılamıyor.

Mevcut dosya okuma kodunuzu koruyup sunucuya tek bir `.wasm` dosyası kopyalayabilmeniz için adaptörü eklentinin içine koyduk. Derleme sırasında `addPlugin`, [zig-wasi-p3](https://github.com/MegalithOfficial/zig-wasi-p3) ile Preview 1 çağrılarını küçük bir WAT modülüne bağlar. Adaptörün Zig tarafı dosya numarasına karşılık gelen P3 kaynağını bulur ve onun veri akışından okur. Sunucunun dosya erişimi için yalnızca P3 arayüzünü sunması yeterli.

<ZigRuntime diagram="build" standard="Zig standart kütüphanesi" direct="Asenkron dosya okuma" />

Peki bu kod artık asenkron mu çalışıyor? `fd_read` hâlâ okuma tamamlanana kadar bekler. Dosya okunurken Pumpkin’in başka olayları işlemesini istiyorsanız zamanlanmış bir görevde [`pumpkin.files.readAsync`](./files) isteğini `tasks.then` ile başlatın. Bu yol doğrudan P3 akışlarını kullanır. `player.hasPermission` gibi oyunla ilgili çağrılarsa Pumpkin’in kendi WIT arayüzlerini kullanır ve adaptörden geçmez.

### Sunucu hangi arayüzleri görüyor?

```sh
wasm-tools component wit zig-out/my-zig-plugin.wasm
```

Komutu sunucuya kopyaladığınız dosyada çalıştırın. Kullandığınız özelliklere göre listede `pumpkin:plugin/…@0.2.0` ve `wasi:…@0.3.0` arayüzlerini görürsünüz. İç modülde `wasi_snapshot_preview1` görmeniz normal. Araç dosyayı bileşen olarak okuyamıyorsa `zig-out/` altındaki `addPlugin` çıktısını kontrol edin. Tek başına `zig build-exe` paketleme adımını atlar.

## Sonuç hazırsa işleyici ne zaman çalışır? {#task}

Sunucuda kaç farklı büyü var? Eklenti yüklendikten bir oyun adımı sonra Pumpkin, `inspect` adlı görevi çalıştırır. Bu fonksiyon büyü kimliklerinin listesini ister ve sonuç geldiğinde `report` çalışsın diye `tasks.then` çağırır. `report`, Minecraft sürümünü ve listedeki büyü sayısını günlüğe yazar. İki fonksiyonu da [örnek eklentide](./async) görebilirsiniz.

<ZigRuntime diagram="task" />

`inspect` döndüğünde liste hazırsa SDK aynı oyun adımında `report` fonksiyonunu çalıştırabilir. Henüz hazır değilse `WAIT` ile Pumpkin’e hangi işlemleri izleyeceğini bildirir. Liste geldiğinde Pumpkin SDK’yı yeniden çağırır. SDK görevin geçici belleğini etkinleştirir ve büyü kimlikleriyle sakladığı sürüm metnini `report` fonksiyonuna verir. Bu sırada `inspect` içindeki yerel değişkenlerin ömrü çoktan bitmiştir.

## `.blocking` {#events}

Bir oyuncu elmas cevheri kazıyor. [`.block_break` işleyicisinde](./events) `ev.cancelled = true` derseniz blok yerinde kalır. `ev.should_drop = false` derseniz blok kırılır ama eşya düşmez. SDK varsayılan olarak işleyici döndüğünde hiçbir alan değişmese bile kaydın tamamını geri yazar. `.blocking = false` bu adımı atlar. Bir sonraki oyun adımında bloğun kırılmasını engellemek için geç kalırsınız. `ev` işaretçisi de artık geçersizdir.

## `onUnload` {#unload}

Bildirdiğiniz komut ve olaylar `onLoad` öncesinde kaydedilir. Kapanışta önce sizin `onUnload` fonksiyonunuz çalışır. Ardından SDK HTTP ve ağ kaynaklarını kapatır, kayıtları diske yazmayı dener ve bekleyen görevleri iptal eder. Burada bir sonraki oyun adımına kayıt işi bırakırsanız hiç çalışmayabilir. Yazma hatasını görmek istiyorsanız [`save(key)`](./player-data) çağrısının sonucunu doğrudan kontrol edin.

Kodda bu akışı izlemek için şu dosyalardan başlayabilirsiniz.

[`addPlugin`](https://github.com/Pumpkin-MC/pumpkin-api-zig/blob/v0.3.0/build.zig) · [`register`](https://github.com/Pumpkin-MC/pumpkin-api-zig/blob/v0.3.0/src/pumpkin.zig) · [`tasks.zig`](https://github.com/Pumpkin-MC/pumpkin-api-zig/blob/v0.3.0/src/api/tasks.zig) · [`preview1.zig`](https://github.com/MegalithOfficial/zig-wasi-p3/blob/d58e98a14e5da1e9797aed5690735281335b8aaf/src/runtime/preview1.zig)
