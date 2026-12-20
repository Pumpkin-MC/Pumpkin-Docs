# Zig eklentilerini API v0.1’den v0.2’ye taşıma

Eklentiniz yalnızca birkaç komut ekliyorsa önce SDK’yı güncelleyip derlemeyi deneyin. `player.hasPermission(...)` gibi çağrıları olduğu gibi bırakabilirsiniz. Olay dinliyorsanız kodda [`_event` aratın](#olaylar). Her olay için genellikle iki satır değişecek.

Derleme sorunsuz geçtiyse bir de [sonradan kullanmak üzere sakladığınız oyunculara](#oyuncu) bakın. Eski kod burada derleyiciden geçip oyun sırasında hata verebiliyor.

## Hangi v0.2?

`pumpkin-api-zig` içindeki `src/bindings/plugin.wit` dosyasını açın. Aradığınız satır `package pumpkin:plugin@0.2.0;`.

Eklenti API’si `pumpkin:plugin@0.2.0` için Zig SDK `v0.3.0` kullanın. Zig, [zig-wasi-p3](https://github.com/MegalithOfficial/zig-wasi-p3) bağımlılığını otomatik olarak indirir.

```bash
zig fetch --save "git+https://github.com/Pumpkin-MC/pumpkin-api-zig#v0.3.0"
```

Eski kurulum rehberindeki `v0.2.0` ve `v0.2.1` etiketleri v0.1 API’sini kullanır. Bunlardan birini kullanıyorsanız `build.zig.zon` içindeki bağımlılığı güncelleyin. Kendi eklentinizin `metadata.version` değerini değiştirmek size kalmış.

SDK ile eklenti aynı üst dizindeyse `.dependencies` altındaki `pumpkin_api_zig` satırını şöyle değiştirebilirsiniz.

```zig
.pumpkin_api_zig = .{ .path = "../pumpkin-api-zig" },
```

Yayımlanmış bir paket kullanıyorsanız sunucunuzla aynı WIT revizyonunu kullanan etiketi [hızlı başlangıçtaki](./quick-start) komutla sabitleyin. Buradaki örnekleri Zig 0.17.1, `wasm-tools` ve [WIT `6b55751`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/commit/6b557513c0804135620e49335b9a092f40a90c58) ile derledik.

### `build.zig` değişiyor mu?

`pumpkin_api.addPlugin` kullanıyorsanız mevcut çağrıyı koruyun. Ek bağımlılıklar için `pumpkin_api.target(b)` ve eklentinin girişindeki `pumpkin.register` da aynı kaldı.

Bileşeni kendiniz paketliyorsanız eski Preview 2 adaptörünü eklediğiniz adımı kaldırın. Zig hâlâ `wasm32-wasi` için derliyor. Standart kütüphaneden gelen Preview 1 çağrılarını artık SDK, WASI Preview 3’e bağlıyor. Sunucunuzun da Preview 3’ü desteklemesi gerekiyor.

## Olay adlarından `_event` kalktı {#olaylar}

Kayıtla birlikte fonksiyonun aldığı parametreyi de değiştirin.

```diff
-pub const events = .{ .player_join_event = joined };
+pub const events = .{ .player_join = joined };

-fn joined(_: pumpkin.Server, ev: *pumpkin.EventData(.player_join_event)) void {
+fn joined(_: pumpkin.Server, ev: *pumpkin.EventData(.player_join)) void {
     std.log.info("{s} joined", .{ev.player.getName()});
 }
```

Olayı sonradan kaydediyorsanız aynı değişiklik `pumpkin.on(ctx, .player_join, joined, .{})` için de geçerli. Üretilen türleri doğrudan kullananlar için birkaç örnek daha var.

| v0.1 | v0.2 |
| --- | --- |
| `.player_chat_event` | `.player_chat` |
| `.block_break_event` | `.block_break` |
| `pumpkin.event.PlayerJoinEventData` | `pumpkin.event.PlayerJoinEvent` |

Fonksiyon imzasında `pumpkin.EventData(.player_join)` yazarsanız Zig doğru türü olay adından bulur. Eskiden tek bir `switch` ile ayırdığınız olaylar için artık ayrı işleyiciler kaydedin. SDK her olayın verisini sunucudan okur. Alanların listesi `src/bindings/pumpkin/event.zig` içinde.

## Komut çalıştırılmadan önce hangi olayı dinlemeliyim?

Eskiden `.player_command_send_event` içinde `ev.command` okuyor veya `ev.cancelled` değerini değiştiriyorsanız hem kayıtta hem de işleyicinin parametresinde `.player_command_preprocess` kullanın. Sadece sondaki `_event` kısmını silerseniz başka bir olayı dinlemeye başlarsınız.

```diff
-pub const events = .{ .player_command_send_event = intercept };
+pub const events = .{ .player_command_preprocess = intercept };

-fn intercept(_: pumpkin.Server, ev: *pumpkin.EventData(.player_command_send_event)) void {
+fn intercept(_: pumpkin.Server, ev: *pumpkin.EventData(.player_command_preprocess)) void {
     if (std.mem.eql(u8, ev.command, "oldspawn")) ev.cancelled = true;
 }
```

Test sunucusunda önce `/oldspawn`, sonra `/oldspawn home` yazın. Yukarıdaki işleyici yalnızca ilkini iptal eder. Komut işleyiciye gelirken başındaki normal eğik çizgi çıkarılmış olur.

Oyuncunun önerilerde gördüğü komutları değiştirmek için `.player_command_send` kullanın. İstemciye gönderilen `ev.commands` listesinden ad çıkarabilirsiniz. Eklediğiniz adlar dikkate alınmaz. Oyuncu gizlenen komutu elle yazabilir, bu yüzden yetkiyi komutun kendisinde kontrol edin.

### Yaptığım değişiklik sunucuya ne zaman gider?

Varsayılan ayar `.blocking = true`. SDK olay verisini okur, işleyicinizi çağırır ve işleyici döner dönmez bütün kaydı geri yazar. Tek bir alan bile değişmese bu işlem yapılır. Yalnızca günlük tutuyorsanız `.blocking = false` ile geri yazmayı atlayabilirsiniz. Sonradan çalışan bir görev komutu iptal edemez.

Testlerinizde olay verisini elle oluşturuyorsanız `.block_break` kaydına `target_world` alanı eklendi. `.player_interact` için `hand` alanını kontrol edin. Bir bloğa tıklanmamışsa `clicked_face` boş olabilir.

## Kodunuzda aramanız gereken üç çağrı

Komutu gönderenin yetkisini sorgularken sunucu parametresini kaldırın. Oyuncu üzerindeki `player.hasPermission(node)` çağrısı aynı kalıyor.

```diff
-const allowed = sender.hasPermission(server, "minecraft:command.gamemode");
+const allowed = sender.hasPermission("minecraft:command.gamemode");
```

`transfer` artık `bool` döndürüyor. `true`, paketin gönderim sırasına alındığını gösterir. Oyuncu diğer sunucuya ulaşmadan bağlantısı kopabilir. Sonucu kullanmayacaksanız çağrının başına `_ =` koyun.

```diff
-player.transfer(host, port);
+const queued = player.transfer(host, port);
+if (!queued) std.log.warn("Transfer failed for {s}", .{player.getName()});
```

Dünyanın yaşını saklarken işaretli sayı kullanın. Dosya biçiminiz `u64` gerektiriyorsa dönüşümden önce negatif değerleri nasıl ele alacağınıza karar verin.

```diff
-const ticks: u64 = world.getWorldAge();
+const ticks: i64 = world.getWorldAge();
```

## `Server.broadcast` yerine ne kullanacağım?

Sunucuya düz bir duyuru göndermek için tek satır değişiyor.

```diff
-server.broadcast("Sunucu beş dakika sonra yeniden başlayacak.");
+pumpkin.msg.broadcast(server, "Sunucu beş dakika sonra yeniden başlayacak.");
```

Sohbette gönderenin adı da görünsün istiyorsanız `server.broadcastMessage(message, sender)` kullanın. Her iki metin bileşeni de sunucuya geçer. Eklentiniz TCP sunucusu da açıyorsa bütün `.broadcast(` çağrılarını topluca değiştirmeyin. `net.Listener.broadcast` bağlı istemcilere veri göndermeye devam ediyor.

## İki saniye sonra giden hoş geldin mesajı neden bozuldu? {#oyuncu}

Oyuncuya katıldıktan iki saniye sonra hoş geldin mesajı göndereceğinizi düşünün. Oyuncunun kaynağını saklasanız bile bu sırada sunucudan ayrılmış olabilir.

Olayın doğrudan `player` alanındaki oyuncuyu `ev.player.keep()` ile saklarsanız SDK olayı sunucuya geri yazarken yeni bir oyuncu kaynağı alır. Sakladığınız oyuncuyla işiniz bitince `deinit()` çağırın. Olaydaki diğer kaynaklar yine sunucuya geçer.

Göreve UUID’yi verin. Oyuncuyu mesajı göndereceğiniz anda bulun.

```zig
fn joined(_: pumpkin.Server, ev: *pumpkin.EventData(.player_join)) void {
    _ = pumpkin.tasks.after(.seconds(2), greet, ev.player.getId());
}

fn greet(server: pumpkin.Server, id: pumpkin.uuid.Uuid) void {
    const player = server.getPlayerByUuid(id) orelse return;
    player.sendSystemMessage(pumpkin.msg.plain("Hoş geldin!"), false);
}
```

O iki saniye içinde oyundan çıkmayı deneyin. `getPlayerByUuid` bu durumda `null` döndürür ve görev sessizce biter. Bir sohbet mesajını saklıyorsanız metnin içeriğini de kopyalayın. Zig’de dilimi kopyalayınca yalnızca adres ve uzunluk taşınır.

### Bir olayı görevden iptal edebilir miyim?

Hayır. Sohbet mesajını engelleyecekseniz kararı olay işleyicisi dönmeden verin. `.blocking = false` ile dinlediğiniz bir olayda yaptığınız değişiklikler zaten kaydedilmez. Engellediğiniz mesajı bir dosyaya yazmak gibi sonradan yapılabilecek işleri göreve bırakabilirsiniz.

### Hangi işler bir sonraki oyun adımına kalabilir?

Sunucuya katılan oyuncuya `/gamemode` komutunu kullanma yetkisi olup olmadığını bildirelim. Göreve oyuncunun UUID’sini verin ve sorguyu orada başlatın. Oyuncu bu sırada çıkmış olabileceği için mesajı göndermeden önce onu yeniden bulun.

```zig
fn scheduleCheck(player: pumpkin.Player) void {
    _ = pumpkin.tasks.after(.fromTicks(1), checkPermission, player.getId());
}

fn checkPermission(server: pumpkin.Server, id: pumpkin.uuid.Uuid) void {
    const player = server.getPlayerByUuid(id) orelse return;
    const pending = player.hasPermissionAsync("minecraft:command.gamemode");
    pumpkin.tasks.then(pending, reply, .{ .server = server, .id = id });
}

fn reply(allowed: bool, data: anytype) void {
    const player = data.server.getPlayerByUuid(data.id) orelse return;
    const text = if (allowed) "You can use /gamemode" else "You do not have permission to use /gamemode";
    player.sendSystemMessage(pumpkin.msg.plain(text), false);
}
```

Oyuncu katıldığında `scheduleCheck(ev.player)` çağırın. Bir kez yetki vererek, bir kez de yetkiyi kaldırarak deneyin. Son olarak yanıt gelmeden oyundan çıkın. Son sorgu `null` dönecek ve mesaj gönderilmeyecek. O anki olayı engellemeniz gerekiyorsa yetkiyi doğrudan işleyicide `player.hasPermission` ile kontrol edin.

`error.Consumed` görürseniz aynı işlemi hem `tasks.then` hem de `wait()` ile tüketip tüketmediğinize bakın. Kopyalar aynı sonucu paylaşır. `http.getAsync` için `http.outbound` izni gerekir. İstek göreve bağlandığında başlar. [Asenkron çağrılar](./async) sayfasında örnek bulabilirsiniz.

## Her çağrıyı asenkron hâle getirmem gerekiyor mu?

Hayır. Komutu çalıştırıp çalıştırmayacağınıza karar vermek için `player.hasPermission(node)` yeterli. İki bağımsız yetki sorgusu varsa [ikisini de beklemeden başlatabilirsiniz](./async). Yanıtı daha sonra gönderecekseniz UUID’yi `tasks.after` ile göreve aktarın ve `tasks.then` çağrısını o görevin içinde yapın.

Örneğin `http.get` çağrısını bir sonraki oyun adımına ertelemek, isteğin o sırada beklemesini engellemez. `http.getAsync` ile beklerken sunucu başka işleri yürütebilir. Bu yol için `http.outbound` izni isteyin. TLS’i sunucu yönetir. Senkron HTTPS istemcisi hâlâ soket izinlerini ve sertifika dosyasını kullanır.

## Eklentiniz bunları kullanıyorsa

- **Eşyalar.** Bileşenleri tek tek kopyaladığınız yerlerde `item.copy(stack)` kullanabilirsiniz. İki yığını da kullanmaya devam edecekseniz `item.canStack(a, b)` çağırın. Doğrudan `a.isSimilar(b)` çağrısı `b`’yi tüketir.
- **Paketler.** Java ve Bedrock paketlerini işlediğiniz `switch` ifadelerini yeni türlerle karşılaştırın. `ctx.registerJavaVersions` Java sürümlerini, `ctx.registerBedrockVersions` protokol numaralarını alır.
- **Komutlar.** Sunucu çalışırken komut ağacını değiştirdiyseniz çevrimiçi oyuncuların gördüğü komut listesini `ctx.reloadCommandsForEveryone()` ile yenileyin.
- **GameTest.** Bazı sunucularda arayüz mevcut olsa da kayıt işlemi hata döner. Önce [kayıt sonucunu](./gametest) kontrol edin.

## Derlendi ama Pumpkin eklentiyi yüklemiyor

Önce sunucuya kopyaladığınız dosyanın hangi API’yi kullandığına bakın. Örnekteki dosya adını kendi eklentinizinkiyle değiştirin.

```bash
zig build
wasm-tools validate zig-out/my-zig-plugin.wasm
wasm-tools component wit zig-out/my-zig-plugin.wasm
```

Çıktıda `pumpkin:plugin/event@0.2.0` ve `wasi:cli/environment@0.3.0` gibi satırlar arayın. Hâlâ `@0.1.0` görüyorsanız Zig’in hangi bağımlılığı kullandığını ve `plugins/` içinde eski bir kopya kalıp kalmadığını kontrol edin. Sürüm doğru görünmesine rağmen sunucu API uyuşmazlığı bildiriyorsa WIT revizyonlarını karşılaştırın. Geliştirme sırasında paket sürümü değişmeden bir kaydın alanları değişebilir.

Çalışan sürümü değiştirmeden önce bileşeni, ayarları ve `plugins/data/<eklenti-adı>/` dizinini yedekleyin. Test sunucusunda mevcut bir oyuncu profiliyle giriş yapın. Aynı dosyanın okunduğunu anlayabilmek için ilk denemede eklenti adını ve kayıt biçimini koruyun. Bir değişiklik yapıp sunucuyu yeniden başlatın ve kaydın durduğunu doğrulayın. Geri dönmeniz gerekirse sunucuyu, eklentiyi ve veri yedeğini birlikte geri yükleyin.
