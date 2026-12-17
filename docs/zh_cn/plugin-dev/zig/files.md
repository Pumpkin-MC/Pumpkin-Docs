# 文件与配置

Zig 插件针对 `wasm32-wasi` 构建，因此可以在其中使用标准的 `std.Io` 文件函数。不过，插件在沙盒中运行。插件只能访问其元数据中请求的内容，服务器管理员仍可撤销这些访问权限。

## 请求访问权限

插件需要的权限放在 `metadata.permissions` 中：

```zig
pub const metadata: pumpkin.Metadata = .{
    .name = "my-zig-plugin",
    .version = "0.1.0",
    .permissions = &.{ "fs.read.data", "fs.write.data" },
};
```

| 权限 | 允许的操作 |
| --- | --- |
| `fs.read.data` | 读取插件数据文件夹中的文件 |
| `fs.write.data` | 读取和写入插件数据文件夹中的文件 |
| `sys.env` | 读取服务器的环境变量 |

[网络](./networking#权限)列出了网络访问所需的权限。

服务器加载请求权限的插件时，会在控制台询问管理员是否授予这些权限，并记住答案。这些权限控制插件自身可以执行的操作。它们与控制哪些玩家可以运行[命令](./commands)的权限节点相互独立。

## 配置文件

`pumpkin.config` 将插件设置保存在其数据文件夹的文件中。设置由一个结构体表示，其字段默认值就是默认配置：

<!-- #region example -->
```zig [src/main.zig]
const std = @import("std");
const pumpkin = @import("pumpkin");
const cmd = pumpkin.cmd;
const msg = pumpkin.msg;

pub const std_options: std.Options = .{ .logFn = pumpkin.logFn };

const Config = struct {
    message: []const u8 = "Welcome to the server!",
    color: msg.Color = .gold,
    title: struct {
        enabled: bool = true,
        text: []const u8 = "Welcome",
        stay: i32 = 60,
    } = .{},
};

const MyPlugin = struct {
    pub const metadata: pumpkin.Metadata = .{
        .name = "my-zig-plugin",
        .version = "0.1.0",
        .permissions = &.{ "fs.read.data", "fs.write.data" },
    };

    pub const events = .{
        .player_join = onJoin,
    };

    pub const commands: []const cmd.Spec = &.{.{
        .names = &.{"welcome"},
        .permission = "my-zig-plugin:command.welcome",
        .default = .{ .op = .two },
        .then = &.{.literal("reload", .{ .run = reload })},
    }};

    var config: pumpkin.config.File(Config) = .{
        .path = "config.toml",
        .add_missing = false,
    };

    pub fn onLoad(_: pumpkin.Context) !void {
        try config.load();
    }

    fn onJoin(_: pumpkin.Server, ev: *pumpkin.EventData(.player_join)) void {
        const c = config.value;
        ev.player.sendSystemMessage(msg.fmt(c.color, "{s}", .{c.message}), false);
        if (c.title.enabled) {
            ev.player.sendTitleAnimation(10, c.title.stay, 20);
            ev.player.showTitle(msg.plain(c.title.text));
        }
    }

    fn reload(_: cmd.Sender, _: pumpkin.Server, _: cmd.Args) cmd.Result {
        config.load() catch return cmd.fail("the config has an error, see the server log");
        return cmd.ok(1);
    }
};

comptime {
    pumpkin.register(MyPlugin);
}
```
<!-- #endregion example -->

插件首次加载时，`load` 会使用默认值写入 `plugins/data/my-zig-plugin/config.toml`：

```toml
message = "Welcome to the server!"
color = "gold"

[title]
enabled = true
text = "Welcome"
stay = 60
```

将 `[title]` 下的 `stay = 60` 改为 `stay = 20`。执行 `/welcome reload` 后重新加入游戏。在 20 TPS 下，标题会停留一秒，淡入淡出时间另计。再试试 `stay = "20"`。引号使数字变成字符串，重新加载时会报告类型错误并保留之前的设置。继续之前请去掉引号。

之后，`load` 会将文件内容读入 `config.value`。TOML 写入器将嵌套结构体写成表，将枚举值写成名称，将 `message` 等文本写成字符串，将数字列表写成数组。使用上面的 `/welcome reload` 即可应用文件更改，无需重启。

本例设置了 `.add_missing = false`。首次启动仍会创建文件。此后，缺少的设置只在内存中使用默认值。这样可以避免 SDK v0.3.0 重新加载时的一个问题。如果写入缺少的默认值失败，`config.value` 中的字符串可能失效。

文件与结构体不必完全一致：

- 默认启用 `add_missing = true` 时，文件缺少的设置使用默认值，且 `load` 会将其添加到文件中。插件新版本增加的设置就是通过这种方式进入现有配置的。可选字段可以省略，不会被添加。
- 如果文件中有结构体未定义的设置，SDK 会将这些设置写入日志，暂时保留文件中的原值。下次保存配置或为补齐缺失的设置而重写文件时，SDK 只会写入结构体中定义的字段。
- 遇到语法错误时，日志会标出出错的位置。设置的类型不匹配时，日志会报告转换错误。两种情况都会返回错误，并保留原来的 `config.value`。

`config.save()` 将 `config.value` 写回文件，`config.deinit()` 释放已加载的值。除非显式设置 `format`，否则以 `.json` 结尾的文件使用 JSON，其他文件都使用 TOML。

每次玩家加入时都请重新读取 `config.value.message`，因为重新加载可能导致之前保存的切片失效。玩家上次登录时间等经常变化的值请存入[玩家数据](./player-data)。

## 选择文件行为

`File(T)` 为配置加载的各个环节提供了默认值：

| 字段 | 行为 |
| --- | --- |
| `format` | `.toml` 或 `.json`；`null` 根据文件名选择。 |
| `create` | `false` 在文件缺失时返回 `error.FileNotFound`，而不是创建文件。 |
| `add_missing` | `false` 为缺失设置使用默认值，但不将其写入文件。 |
| `report_unknown` | `false` 抑制有关结构体没有的设置的警告。 |
| `max_size` | 接受的最大文件大小，默认为 16 MiB。 |

例如，`.{ .path = "settings", .format = .toml, .create = false, .add_missing = false }` 读取现有 TOML 文件，不创建它，也不向其中添加默认值。显式调用 `save()` 时仍会写入当前值。

`pumpkin.config.toml` 公开了供其他文件使用的 TOML 解析器和写入器。`parse(allocator, text, diagnostics)` 返回 `std.json.Value` 树，`stringify(allocator, value)` 将值转换为 TOML。`Diagnostics` 报告解析错误的行、列和消息。

## 其他文件

拥有任一 `fs` 权限后，插件会将其数据文件夹视为当前目录，因此其中的文件通过 `std.Io.Dir.cwd()` 打开。文件函数还需要一个 `std.Io`，可由 `pumpkin.io()` 返回：

```zig
const io = pumpkin.io();
const dir = std.Io.Dir.cwd();

try dir.writeFile(io, .{ .sub_path = "notes.txt", .data = "hello" });
const notes = try dir.readFileAlloc(io, "notes.txt", pumpkin.abi.heap, .limited(64 * 1024));
defer pumpkin.abi.heap.free(notes);
std.log.info("Read {d} bytes", .{notes.len});
```

离开当前作用域时，`defer` 会释放 `notes`。如果只在本次回调中使用数据，可以用 `pumpkin.abi.arena()` 并去掉 `free`。如果要保留数据，请用堆分配，由持有者在使用完毕后释放。参见[句柄与内存](./memory)。

`examples/config.zig` 使用配置中的消息和标题欢迎玩家，并通过 `/welcome reload` 重新加载配置。

## 包含数组的配置

TOML 写入器支持数组中的结构体和元组。配置可以保存一组命名目的地，而无需改用 JSON：

```zig
const Config = struct {
    destinations: []const struct { name: []const u8, x: i32, z: i32 } = &.{
        .{ .name = "spawn", .x = 0, .z = 0 },
        .{ .name = "market", .x = 100, .z = -20 },
    },
};
```

写入器将每个目的地序列化为 TOML 内联表。`load()` 不会验证最小页数或允许的坐标范围等应用程序规则；读取 `config.value` 后请自行检查，就像[仓库示例](./menus#带页面的仓库)检查容量那样。

## 异步文件读写 {#async-files}

使用 `pumpkin.files` 可以在限定大小的文件读写期间将控制权交还 Pumpkin。这些函数在插件数据目录中操作。本例需要 `fs.write.data` 和 `fs.read.data` 两项权限。使用 `_ = pumpkin.tasks.after(.fromTicks(1), save, {});` 调度 `save`。

```zig
fn save(_: pumpkin.Server) void {
    pumpkin.tasks.then(pumpkin.files.writeAsync("status.txt", "ready"), saved, {});
}

fn saved(result: pumpkin.files.Error!void, _: void) void {
    result catch |err| {
        std.log.err("Write failed with {t}", .{err});
        return;
    };
    pumpkin.tasks.then(pumpkin.files.readAsync("status.txt", 1024), loaded, {});
}

fn loaded(result: pumpkin.files.Error![]const u8, _: void) void {
    const bytes = result catch |err| {
        std.log.err("Read failed with {t}", .{err});
        return;
    };
    std.log.info("Read {d} bytes", .{bytes.len});
}
```

将 `writeAsync` 交给任务时，它会复制输入数据，并创建或截断目标文件。请等写入成功后再开始读取。路径不是有效的 UTF-8 时会返回 `error.InvalidPath`，文件超过大小限制时会返回 `error.TooLarge`。读取的字节保存在[任务的临时内存池](./async)中。使用标准文件 I/O 时，请先将缓冲区中的数据写出或关闭写入器，再通过路径检查文件大小。
