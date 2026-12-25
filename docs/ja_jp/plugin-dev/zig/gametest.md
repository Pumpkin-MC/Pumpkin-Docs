# GameTest バインディング

ログに `gametest.register not implemented` が表示された場合、呼び出しは Pumpkin に届いています。コールバックを変更する前にサーバーのリビジョンを確認してください。

> [!WARNING]
> [Pumpkin のリビジョン `593f95d71`](https://github.com/Pumpkin-MC/Pumpkin/blob/593f95d718f3b36c0bf60f068bcb870b182bcd22/crates/pumpkin-wasm-host/src/gametest.rs) では、`register` と `registerAsync` は実装エラーを返します。例ではそのエラーをログに出力し、プラグインは読み込まれたままにします。

## コールバックを登録する

関数ポインターを `pumpkin.handlerId` に渡し、その ID を対応するコールバックレコードに設定します。登録ビルダーを使う前に WIT の結果を確認してください。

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

## コールバックのシグネチャー

整数 ID には Zig 関数のシグネチャーは含まれません。メソッドが期待するレコードに合わせてください。

| `pumpkin.gametest` のレコード | ハンドラー |
| --- | --- |
| `VoidCallbackId` | `fn () void` |
| `TestCallbackId` | `fn (gt.Test) void` |
| `AsyncTestCallbackId` | `fn (gt.Test) void` |
| `BlockPredicateCallbackId` | `fn (gt.BlockPermutation) bool` |
| `EntityPredicateCallbackId` | `fn (pumpkin.Entity) bool` |

述語は呼び出しの間だけエンティティを借用します。そのハンドルを保存したり解放したりしないでください。`registerAsync` は WIT の結果を直接返す GameTest 登録メソッドを指します。`idle` または `until` を実装するホストでは、結果を確認してから、返された unit のフューチャーに対して `try future.wait()` を一度呼び出してください。別のタスク API については[非同期呼び出し](./async)を参照してください。
