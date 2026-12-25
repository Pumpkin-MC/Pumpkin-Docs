# 文件与配置

Zig 插件面向 `wasm32-wasi` 构建，因此其中的标准 `std.Io` 文件函数可以正常工作。不过插件运行在沙盒中：插件只能访问其元数据中请求访问的内容，而服务器管理员仍然可以撤销该访问权限。

## 请求访问权限

插件所需的权限写在 `metadata.permissions` 中：

```zig
pub const metadata: pumpkin.Metadata = .{
    .name = "my-zig-plugin",
    .version = "0.1.0",
    .permissions = &.{ "fs.read.data", "fs.write.data" },
};
```

| 权限 | 授予的权限 |
| --- | --- |
| `fs.read.data` | 读取插件数据文件夹中的文件 |
| `fs.write.data` | 读取和写入插件数据文件夹中的文件 |
| `sys.env` | 服务器的环境变量 |

[网络](./networking#permissions)列出了网络访问所需的权限。

当服务器加载请求权限的插件时，会在控制台询问管理员是否授予这些权限，并记住答案。这些权限控制插件本身能做什么。它们与控制哪些玩家可以运行你的[命令](./commands)的权限节点相互独立。

## 配置文件

`pumpkin.config` 将插件的设置保存在其数据文件夹中的一个文件里。设置是一个结构体，字段的默认值就是默认配置：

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

插件第一次加载时，`load` 会用默认值写入 `plugins/data/my-zig-plugin/config.toml`：

```toml
message = "Welcome to the server!"
color = "gold"

[title]
enabled = true
text = "Welcome"
stay = 60
```

尝试把 `[title]` 下的 `stay = 60` 改成 `stay = 20`。运行 `/welcome reload` 后重新加入。在 20 TPS 下，标题现在会停留一秒，另加淡入淡出时间。接着试试 `stay = "20"`。引号会把数字变成字符串。重载会报告类型错误，之前的设置仍然生效。继续之前请去掉引号。

之后，`load` 会把文件读入 `config.value`。TOML 写入器对嵌套结构体使用表，对枚举使用名称，对 `message` 这类文本使用字符串。数字列表会变成数组。上面的 `/welcome reload` 无需重启即可将文件中的更改应用生效。

这个示例设置了 `.add_missing = false`。首次启动仍会创建文件。之后，缺失的设置会在内存中获得默认值。这避免了 SDK v0.3.0 中的一个重载问题：写入缺失默认值失败时，可能会使 `config.value` 中的字符串失效。

当文件与结构体不一致时会发生什么？

- 在默认的 `add_missing = true` 下，文件中缺少的设置会获得默认值，并且 `load` 会把它们添加到文件中。插件新版本中增加的设置就是这样进入现有配置的。可选字段可以省略，不会被添加。
- 结构体中没有的设置会在日志中报告。它们会保留在文件中，直到一次保存或缺失设置重写将类型化配置序列化，从而省略未知字段。
- 语法错误会连同其位置一起记录；类型错误的设置会记录为转换错误。两者都会返回错误，并保留之前的 `config.value`。

`config.save()` 会把 `config.value` 写回文件，`config.deinit()` 会释放已加载的值。除非显式设置 `format`，否则文件名以 `.json` 结尾会选择 JSON，其他所有文件名都会选择 TOML。

每次玩家加入时都要读取 `config.value.message`。重载可能使已保存的切片失效。对于会变化的值，例如玩家的上次登录时间，请把它们放在[玩家数据](./player-data)中。

## 选择文件行为

`File(T)` 为加载配置的每个部分提供了默认值：

| 字段 | 行为 |
| --- | --- |
| `format` | `.toml` 或 `.json`；`null` 根据文件名选择。 |
| `create` | `false` 在文件缺失时返回 `error.FileNotFound`，而不是创建文件。 |
| `add_missing` | `false` 为缺失设置使用默认值，但不将其写入文件。 |
| `report_unknown` | `false` 抑制有关结构体没有的设置的警告。 |
| `max_size` | 接受的最大文件大小，默认为 16 MiB。 |

例如，`.{ .path = "settings", .format = .toml, .create = false, .add_missing = false }` 会读取现有的 TOML 文件，既不创建它，也不向其中添加默认值。显式调用时，`save()` 仍会写入当前值。

`pumpkin.config.toml` 为其他文件公开了 TOML 解析器和写入器。`parse(allocator, text, diagnostics)` 返回一棵 `std.json.Value` 树，`stringify(allocator, value)` 将值转换为 TOML。`Diagnostics` 报告解析错误的行号、列号和消息。

## 其他文件

拥有任一 `fs` 权限后，插件会把其数据文件夹视为当前目录，因此其中的文件通过 `std.Io.Dir.cwd()` 打开。文件函数还需要一个 `std.Io`，由 `pumpkin.io()` 返回：

```zig
const io = pumpkin.io();
const dir = std.Io.Dir.cwd();

try dir.writeFile(io, .{ .sub_path = "notes.txt", .data = "hello" });
const notes = try dir.readFileAlloc(io, "notes.txt", pumpkin.abi.heap, .limited(64 * 1024));
defer pumpkin.abi.heap.free(notes);
std.log.info("Read {d} bytes", .{notes.len});
```

当该作用域结束时，`defer` 会释放 `notes`。如果读取的数据只在回调期间需要，请传入 `pumpkin.abi.arena()` 并省略 `free`。如果之后还要保留这些字节，请使用堆，并把清理工作交给拥有它们的代码。参见[句柄与内存](./memory)。

`examples/config.zig` 使用配置中的消息和标题问候玩家，并通过 `/welcome reload` 重新加载配置。

## 包含数组的配置

TOML 写入器支持数组中的结构体和元组。配置可以保存一组命名目的地，而不必改用 JSON：

```zig
const Config = struct {
    destinations: []const struct { name: []const u8, x: i32, z: i32 } = &.{
        .{ .name = "spawn", .x = 0, .z = 0 },
        .{ .name = "market", .x = 100, .z = -20 },
    },
};
```

写入器会把每个目的地序列化为 TOML 内联表。`load()` 不会验证最小页数或允许的坐标范围等应用规则；请在读取 `config.value` 后检查这些规则，就像[仓库示例](./menus#a-vault-with-pages)对容量所做的那样。

## 异步文件 {#async-files}

使用 `pumpkin.files` 进行可以有界地读取或写入，并在需要时让出执行权给 Pumpkin。这些函数在插件数据目录中操作。此示例需要 `fs.write.data` 和 `fs.read.data` 两个权限。用 `_ = pumpkin.tasks.after(.fromTicks(1), save, {});` 调度 `save`。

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

`writeAsync` 在附加时复制输入，并创建或截断目标文件。请在写入成功后再开始读取。无效的 UTF-8 路径会返回 `error.InvalidPath`。超过限制的文件会返回 `error.TooLarge`。字节数据保存在[任务 arena](./async)中。对于标准文件 I/O，在按路径检查文件大小之前，请先刷新或关闭写入器。
