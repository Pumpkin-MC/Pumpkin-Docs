# Senkron ve asenkron çağrılar

Oyuncunun `/time` veya `/weather` komutlarından en az birini kullanma yetkisi var mı? Pumpkin bu iki komut için ayrı yetkilere bakar. Sorgular birbirinden bağımsız olduğu için ikisini de başlatıp sonuçlarını sonra alabilirsiniz. Tek bir yetkiyi hemen kontrol etmek için `player.hasPermission(node)` yeterli.

## İki bağımsız sorgu

WIT’te asenkron olarak tanımlanan işlemlerin hem doğrudan hem `Async` ile biten bir metodu vardır. `player.getId()` gibi senkron metotların yalnızca doğrudan biçimi bulunur.

```zig
fn canChangeTimeOrWeather(player: pumpkin.Player) !bool {
    const time = player.hasPermissionAsync("minecraft:command.time");
    const weather = player.hasPermissionAsync("minecraft:command.weather");
    const canSetTime = try time.wait();
    const canSetWeather = try weather.wait();
    return canSetTime or canSetWeather;
}
```

Sonuçları neden iki ayrı satırda aldık? `(try time.wait()) or (try weather.wait())` yazsaydık ilk sorgu doğru döndüğünde Zig ikinci beklemeyi atlardı. Oysa iki sorguyu da çoktan başlattık. Bu şekilde her sonucu bir kez alıyoruz.

- `ready()` sonucu tüketmeden kontrol eder. Sürekli döngüde çağırmayın.
- `wait()`, `error.Cancelled` veya `error.Consumed` döndürebilir. İşlem bir WIT `result` döndürüyorsa ayrıca `.ok` ve `.err` durumlarını ele alın.
- `cancel()` sonucu bırakır ve bekleyen işlem için iptal ister. Gerçekleşmiş bir değişikliği geri almaz.
- Bir `Pending` değerini kopyalamak ikinci bir işlem başlatmaz. Sonucu bir kez tüketin. Ödünç verilen kaynakları işlem bitene kadar geçerli tutun. `Consumes` işaretli parametrelerin sahipliği başlangıçta aktarılır.

## Sonuç geldiğinde devam etmek

Aşağıdaki eklenti açıldıktan bir oyun adımı sonra sorgu başlatır. Sonuç geldiğinde Minecraft sürümü ve büyü sayısı günlüğe yazılır.

```zig [src/main.zig]
const std = @import("std");
const pumpkin = @import("pumpkin");
const tasks = pumpkin.tasks;

pub const std_options: std.Options = .{ .logFn = pumpkin.logFn };
pub const metadata: pumpkin.Metadata = .{
    .name = "inspect-enchantments",
    .version = "1.0.0",
};

pub fn onLoad(_: pumpkin.Context) !void {
    _ = tasks.after(.fromTicks(1), inspect, {});
}

fn inspect(server: pumpkin.Server) void {
    tasks.then(server.getAllEnchantmentIdsAsync(), report, server.getMinecraftVersion());
}

fn report(ids: []const []const u8, version: []const u8) void {
    std.log.info("Minecraft {s} has {d} enchantments", .{ version, ids.len });
}

comptime {
    pumpkin.register(@This());
}
```

`tasks.then(işlem, işleyici, veri)` çağrısını yalnızca zamanlanmış görevde veya onun devamında yapın. İşleyiciye önce sonuç, sonra taşıdığınız veri gelir. Olay içinde başlattığınız bir `Pending` değerini başka göreve taşımayın. [UUID ile görev başlatın](./migration) ve işlemi görevin içinde oluşturun.

Görevin geçici belleği beklerken korunur. Örnekteki sürüm metni bu yüzden geçerlidir. Yerel değişkenin adresi ise fonksiyon döndükten sonra geçersiz olabilir. Veriyi değer olarak taşıyın.

## HTTP ve dosyalar

Yukarıdaki `metadata` içine `.permissions = &.{"http.outbound"}` ekleyin. `onLoad` içindeki `inspect` yerine `fetch` görevini zamanlayın. Bu örnekte TLS’i sunucu yönetir.

```zig
fn fetch(_: pumpkin.Server) void {
    const request = pumpkin.http.getAsync("https://example.com/", .{ .max_body = 65536 });
    tasks.then(request, received, {});
}

fn received(result: pumpkin.http.AsyncResult, _: void) void {
    const response = result catch |err| {
        std.log.err("GET failed with {t}", .{err});
        return;
    };
    if (!response.ok()) {
        std.log.warn("Unexpected HTTP status {t}", .{response.status});
        return;
    }
    std.log.info("Received {d} bytes", .{response.body.len});
}
```

Bağlantı hatasını ve başarısız HTTP durum kodunu ayrı ele alın. `max_body` bayt sınırıdır, zaman aşımı sağlamaz. Görev bittikten sonra kullanacağınız yanıtı kopyalayın.

| İşlem | İzin | İşleyicinin ilk parametresi |
| --- | --- | --- |
| `pumpkin.files.readAsync(path, limit)` | `fs.read.data` | `pumpkin.files.Error![]const u8` |
| `pumpkin.files.writeAsync(path, bytes)` | `fs.write.data` | `pumpkin.files.Error!void` |
| `pumpkin.http.getAsync(url, options)` | `http.outbound` | `pumpkin.http.AsyncResult` |

Bu üç yardımcı `tasks.then` ile bağlandıklarında çalışmaya başlar. Geçersiz bir yol verdiğinizde bile hata kuyruğa girer. İşleyici ancak `tasks.then` döndükten sonra çağrılır. Bağımsız işlemlerin bitiş sırası garanti edilmez. Yazdığınız dosyayı okumak için önce yazma sonucunu bekleyin.

Tekrarlanan görev bekliyorsa aradaki tetiklemeler atlanır. Bekleyen bir görevi iptal ettiğinizde SDK görevi uyandırıp kaynaklarını serbest bırakır. Göreve verilen sunucu kaynağı yalnızca o çalıştırma boyunca ödünçtür. Üzerinde `deinit()` çağırmayın. Uzun süren işleri sonlu parçalara bölün.

[Sonuç hazırsa işleyici aynı oyun adımında çalışabilir mi?](./runtime#task)
