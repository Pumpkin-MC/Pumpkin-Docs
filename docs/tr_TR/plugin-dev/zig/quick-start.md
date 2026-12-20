# Hızlı Başlangıç

Sunucunuzda `pumpkin:plugin@0.2.0` ve WASI Preview 3 desteği olmalı. Zig paketinin eski `v0.2.0` etiketi v0.1 API’sini kullanır. [v0.2’ye geçiş rehberine](./migration) bakın.

Bu örnekte sunucu açıldığında ve bir oyuncu katıldığında günlüğe mesaj yazan küçük bir eklenti hazırlayacağız. [`pumpkin-api-zig`](https://github.com/Pumpkin-MC/pumpkin-api-zig) ile derledikten sonra sunucuya tek bir `.wasm` dosyası kopyalamanız yeterli.

---

## Ön Koşullar

Başlamadan önce aşağıdaki araçların kurulu olduğundan emin olun:

- **[Zig](https://ziglang.org/download/)**: Sürüm 0.17.1.
- **[`wasm-tools`](https://github.com/bytecodealliance/wasm-tools)**: `PATH` ortam değişkeninde mevcut olmalıdır (derleme betiği tarafından WIT meta verilerini gömmek ve WebAssembly bileşenini oluşturmak için kullanılır).

---

## Projeyi oluşturun

Eklenti projeniz için yeni bir dizin oluşturun:

```bash
mkdir my-zig-plugin
cd my-zig-plugin
zig init
```

Eklenti API’si `pumpkin:plugin@0.2.0` için Zig SDK `v0.3.0` kullanın. Zig, [zig-wasi-p3](https://github.com/MegalithOfficial/zig-wasi-p3) bağımlılığını otomatik olarak indirir.

```bash
zig fetch --save "git+https://github.com/Pumpkin-MC/pumpkin-api-zig#v0.3.0"
```

Oluşturulan `build.zig` dosyasının içeriğini aşağıdaki kodla değiştirin.

```zig [build.zig]
const std = @import("std");
const pumpkin_api = @import("pumpkin_api_zig");

pub fn build(b: *std.Build) void {
    _ = pumpkin_api.addPlugin(b, b.dependency("pumpkin_api_zig", .{}), .{
        .name = "my-zig-plugin",
        .root_source_file = b.path("src/main.zig"),
    });
}
```

---

## Oyuncu katıldığında günlüğe yazın

Oluşturulan `src/main.zig` dosyasının içeriğini aşağıdaki kodla değiştirin.

```zig [src/main.zig]
const std = @import("std");
const pumpkin = @import("pumpkin");

pub const std_options: std.Options = .{ .logFn = pumpkin.logFn };

const MyPlugin = struct {
    pub const metadata: pumpkin.Metadata = .{
        .name = "my-zig-plugin",
        .version = "0.1.0",
        .authors = &.{"Adınız"},
        .description = "Zig dilinde örnek bir eklenti.",
    };

    pub const events = .{
        .player_join = onJoin,
    };

    pub fn onLoad(_: pumpkin.Context) !void {
        std.log.info("Zig eklentisinden merhaba!", .{});
    }

    fn onJoin(_: pumpkin.Server, ev: *pumpkin.EventData(.player_join)) void {
        std.log.info("{s} katıldı", .{ev.player.getName()});
    }
};

comptime {
    pumpkin.register(MyPlugin);
}
```

Sunucu eklentiyi yüklediğinde `onLoad` bir kez çalışır. Oyuncu her katıldığında ise `events` içinde `.player_join` için kaydettiğimiz `onJoin` çağrılır. İki mesajı da sunucu konsolunda görmenizi sağlayan ayar `std_options.logFn` satırıdır.

`pumpkin.register(MyPlugin)` bu fonksiyonları Pumpkin’e açar. Kendi eklentinizi yazarken `metadata` içindeki adı değiştirin. Pumpkin bu adı veri dizini ve izinler için de kullanır.

> [!NOTE]
> Oyuncuya birkaç saniye sonra mesaj göndermek isterseniz `ev.player.getId()` değerini saklayın. Olay sunucuya geri yazıldığında oyuncunun kaynağı da geri döner. [Gecikmeli mesaj örneğinde](./migration#oyuncu) oyuncuyu görev içinde yeniden buluyoruz.

---

## Eklentiyi derleyin

Eklentinizi bir WebAssembly bileşeni olarak derleyin:

```bash
zig build
wasm-tools validate zig-out/my-zig-plugin.wasm
```

Bu komut proje kök dizininizde `zig-out/my-zig-plugin.wasm` dosyasını oluşturacaktır.

---

## Sunucuda deneyin

1. Derlenen `.wasm` dosyasını Pumpkin sunucunuzun `plugins/` dizinine kopyalayın:
   ```bash
   cp zig-out/my-zig-plugin.wasm /yol/pumpkin/plugins/
   ```
2. Pumpkin sunucusunu başlatın veya yeniden başlatın:
   ```bash
   ./pumpkin
   ```
3. Eklentinin yüklendiğini doğrulamak için sunucu günlüklerini kontrol edin:
   ```text
   [INFO] Zig eklentisinden merhaba!
   ```

[Eklenti nasıl çalışır?](./runtime)
