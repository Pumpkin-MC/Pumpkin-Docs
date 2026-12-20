# Zig ile GameTest

[Pumpkin 593f95d71](https://github.com/Pumpkin-MC/Pumpkin/blob/593f95d718f3b36c0bf60f068bcb870b182bcd22/crates/pumpkin-wasm-host/src/gametest.rs) üzerinde bu örneği çalıştırırsanız günlükte `gametest.register not implemented` görürsünüz. Bu sürümde `register` ve `registerAsync` henüz test kaydetmiyor. Aşağıdaki örnek hatayı günlüğe yazıp eklentinin çalışmasına izin verir.

```zig [src/main.zig]
const std = @import("std");
const pumpkin = @import("pumpkin");
const gt = pumpkin.gametest;

pub const std_options: std.Options = .{ .logFn = pumpkin.logFn };
pub const metadata: pumpkin.Metadata = .{
    .name = "gametest-probe",
    .version = "1.0.0",
};

pub fn onLoad(_: pumpkin.Context) !void {
    const registration = gt.register("example", "smoke", .{ .id = pumpkin.handlerId(&smoke) });
    switch (registration) {
        .err => |reason| std.log.warn("GameTest unavailable: {s}", .{reason}),
        .ok => std.log.info("Registered example.smoke", .{}),
    }
}

fn smoke(t: gt.Test) void {
    switch (t.succeed()) {
        .err => |reason| std.log.err("GameTest failed: {s}", .{reason}),
        .ok => {},
    }
}

comptime {
    pumpkin.register(@This());
}
```

## Hangi fonksiyonu vermeliyim?

`pumpkin.register` geri çağrıları sunucuya açar. `pumpkin.handlerId` ile aldığınız sayı fonksiyonun türünü saklamaz. Örneğin `registerAsync` için de `fn (gt.Test) void` imzasını kullanın.

| `pumpkin.gametest` | Zig |
| --- | --- |
| `VoidCallbackId` | `fn () void` |
| `TestCallbackId` | `fn (gt.Test) void` |
| `AsyncTestCallbackId` | `fn (gt.Test) void` |
| `BlockPredicateCallbackId` | `fn (gt.BlockPermutation) bool` |
| `EntityPredicateCallbackId` | `fn (pumpkin.Entity) bool` |

Varlık yalnızca koşulun değerlendirildiği süre boyunca ödünç verilir. Bu kaynağı saklamayın veya serbest bırakmayın. `idle` ve `until` destekleyen bir sunucuda önce çağrının sonucunu kontrol edin. Başarılıysa dönen değer üzerinde bir kez `try future.wait()` çağırın.
