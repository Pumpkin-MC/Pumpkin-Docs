# 快速入门

此插件在加载时向控制台写入一行，并在每次有玩家加入时再写入一行。你将使用 [`pumpkin-api-zig`](https://github.com/Pumpkin-MC/pumpkin-api-zig) 构建它，并将一个 `.wasm` 文件复制到服务器的 `plugins` 文件夹。

已经有插件？在更改依赖之前，请参阅[从 v0.1 迁移](./migration)。旧的 Zig 包标签 `v0.2.0` 仍针对 v0.1 插件 API。

## 前置要求

你需要在 `PATH` 中安装 [Zig](https://ziglang.org/download/) 0.17.1 和 [`wasm-tools`](https://github.com/bytecodealliance/wasm-tools)。请使用支持 `pumpkin:plugin@0.2.0` 和 WASI Preview 3 的 Pumpkin 服务器。

## 设置项目

为插件创建一个目录：

```bash
mkdir my-zig-plugin
cd my-zig-plugin
zig init
```

插件 API `pumpkin:plugin@0.2.0` 对应 Zig SDK `v0.3.0`。该 SDK 会自动引入 [zig-wasi-p3](https://github.com/MegalithOfficial/zig-wasi-p3)。

```bash
zig fetch --save "git+https://github.com/Pumpkin-MC/pumpkin-api-zig#v0.3.0"
```

[发布页面](https://github.com/Pumpkin-MC/pumpkin-api-zig/releases)列出了每个已发布版本。若要更新，请使用新版本再次运行该命令。

将生成的 `build.zig` 替换为此构建脚本。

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

`addPlugin` 会针对 `wasm32-wasi` 编译 `src/main.zig`，将 API 作为 `pumpkin` 模块提供给它，并将结果转换为组件。

对于本地开发，请将 v0.3.0 SDK 放在插件旁边。替换生成清单中的 `.dependencies` 字段。保留项目名称和指纹。

```zig [build.zig.zon]
.dependencies = .{
    .pumpkin_api_zig = .{ .path = "../pumpkin-api-zig" },
},
```

## 编写插件

将 `src/main.zig` 的内容替换为此插件。

```zig [src/main.zig]
const std = @import("std");
const pumpkin = @import("pumpkin");

pub const std_options: std.Options = .{ .logFn = pumpkin.logFn };

const MyPlugin = struct {
    pub const metadata: pumpkin.Metadata = .{
        .name = "my-zig-plugin",
        .version = "0.1.0",
        .authors = &.{"You"},
        .description = "An example plugin in Zig.",
    };

    pub const events = .{
        .player_join = onJoin,
    };

    pub fn onLoad(_: pumpkin.Context) !void {
        std.log.info("Hello from Zig!", .{});
    }

    fn onJoin(_: pumpkin.Server, ev: *pumpkin.EventData(.player_join)) void {
        std.log.info("{s} joined", .{ev.player.getName()});
    }
};

comptime {
    pumpkin.register(MyPlugin);
}
```

将你的插件结构体传给 `pumpkin.register`，它会生成服务器调用插件所需的一切。结构体的声明描述插件。只有 `metadata` 是必需的：它保存服务器显示的名称、版本、作者和描述，还可以列出对其他插件的 `dependencies` 以及插件需要的 `permissions`，后者在[文件与配置](./files)中介绍。`events` 列出要监听的事件。`onLoad` 在插件的事件和命令注册后运行，`onUnload` 在插件卸载前运行。

将 `std_options.logFn` 设置为 `pumpkin.logFn` 会把 `std.log` 输出发送到服务器控制台；如果使用 `std.log.scoped`，输出前还会带上作用域。

API 提供的一切（包括事件的 `player`）都只存活到回调返回。[句柄与内存](./memory)介绍了如何延长其保留时间。

## 构建和运行

```bash
zig build
wasm-tools validate zig-out/my-zig-plugin.wasm
cp zig-out/my-zig-plugin.wasm /path/to/pumpkin/plugins/
```

启动或重启服务器，日志中应显示插件的消息：

```text
[INFO] Hello from Zig!
```

> [!WARNING] 警告
> 每个发布版本都会指明其构建所针对的插件 API 修订。服务器和插件需要兼容的修订；否则服务器会拒绝插件并提示 `Plugin was built against a different iteration of the API`。更新任一方之前，请检查 [WIT 修订](./changelog)。

## 示例

在 SDK 检出中运行 `zig build`，即可将这些示例构建到 `zig-out/` 中。请使用与你的依赖同一修订版本的示例。

| 示例 | 展示内容 |
| --- | --- |
| `examples/async.zig` | 独立调用和[任务延续](./async) |
| `examples/wasitest.zig` | WASI 适配器和异步文件探测 |
| `examples/realm/` | 商店、支付和持久化玩家数据 |
| `examples/hello.zig` | 事件、命令和带样式的文本 |
| `examples/heal.zig` | 使用 `cmd.typed` 读取命令参数 |
| `examples/menu.zig` | 带按钮和自由槽位的物品栏菜单 |
| `examples/prompt.zig` | 在聊天中回答的问题和可点击的选项 |
| `examples/vault.zig` | 支持页面选择、占用指示和可配置容量的个人存储 |
| `examples/items.zig` | 构建、编辑和识别物品，以及给予和收取物品 |
| `examples/tasks.zig` | 携带一个值的延迟任务和重复任务 |
| `examples/config.zig` | 可重新加载的 TOML 配置文件 |
| `examples/store.zig` | 在独立文件中保存每个玩家的数据 |
| `examples/https.zig` | 使用 `pumpkin.http` 发起 Web 请求 |
| `examples/tcp-server.zig` | 桥接聊天的 TCP 服务器 |
| `examples/udp.zig` | 接收和回复 UDP 数据报 |
| `examples/dns.zig` | 查询主机名的地址 |
| `examples/http.zig` | 带超时的 TCP 连接，发送纯 HTTP 请求 |
| `examples/nettest.zig` | 通过 `/nettest` 运行所有网络路径并报告各项结果 |

[插件如何运行](./runtime)
