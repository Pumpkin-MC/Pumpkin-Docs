# Quick Start

This plugin writes a line to the console when it loads and another whenever a player joins. You'll build it with [`pumpkin-api-zig`](https://github.com/Pumpkin-MC/pumpkin-api-zig/tree/v0.3.0) and copy one `.wasm` file into the server's `plugins` folder.

Already have a plugin? See [Migrating from v0.1](./migration) before changing the dependency. The old Zig package tag `v0.2.0` still targets the v0.1 plugin API.

## Prerequisites

You need [Zig](https://ziglang.org/download/) 0.17.1 and [`wasm-tools`](https://github.com/bytecodealliance/wasm-tools) in your `PATH`. Use a Pumpkin 0.3 server that supports `pumpkin:plugin@0.2.0` and WASI Preview 3.

## Setting up a project

Create a directory for the plugin:

```bash
mkdir my-zig-plugin
cd my-zig-plugin
zig init
```

Use Zig SDK [`v0.3.0`](https://github.com/Pumpkin-MC/pumpkin-api-zig/tree/v0.3.0) for the `pumpkin:plugin@0.2.0` API. The SDK fetches [zig-wasi-p3](https://github.com/MegalithOfficial/zig-wasi-p3) automatically.

```bash
zig fetch --save "git+https://github.com/Pumpkin-MC/pumpkin-api-zig#v0.3.0"
```

The [releases](https://github.com/Pumpkin-MC/pumpkin-api-zig/releases) list every published version. To update, run the command again with the new one.

Replace the generated `build.zig` with this build script.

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

`addPlugin` compiles `src/main.zig` for `wasm32-wasi`, makes the API available to it as the `pumpkin` module and turns the result into a component.

For local development, put the SDK checkout at `v0.3.0` next to the plugin. Replace the `.dependencies` field in the generated manifest. Keep the project name and fingerprint.

```zig [build.zig.zon]
.dependencies = .{
    .pumpkin_api_zig = .{ .path = "../pumpkin-api-zig" },
},
```

## Writing the plugin

Replace the contents of `src/main.zig` with this plugin.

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

Pass your plugin struct to `pumpkin.register`, which generates everything the server needs to call into it. The struct's declarations describe the plugin. `metadata` is the only one that's required: it holds the name, version, authors and description the server shows, and can also list `dependencies` on other plugins and the `permissions` the plugin needs, which [Files and Configuration](./files) covers. `events` lists the events to listen to. `onLoad` runs after the plugin's events and commands have been registered, and `onUnload` runs before it is unloaded.

Setting `std_options.logFn` to `pumpkin.logFn` sends `std.log` output to the server console, with the scope in front if you use `std.log.scoped`.

Everything the API gives you, the event's `player` included, only lives until the callback returns. [Handles and Memory](./memory) explains how to keep things for longer.

## Building and running

```bash
zig build
wasm-tools validate zig-out/my-zig-plugin.wasm
wasm-tools component wit zig-out/my-zig-plugin.wasm
cp zig-out/my-zig-plugin.wasm /path/to/pumpkin/plugins/
```

Start or restart the server, and the log should show the plugin's message:

```text
[INFO] Hello from Zig!
```

> [!WARNING]
> Check that the output includes `pumpkin:plugin/metadata@0.2.0`. If Pumpkin reports `Plugin was built against a different iteration of the API`, compare your [WIT revision](./changelog) with the server build.

## Examples

Run `zig build` in the SDK checkout to build these examples into `zig-out/`. Use the examples from the same revision as your dependency.

| Example | Shows |
| --- | --- |
| `examples/async.zig` | Independent calls and [task continuations](./async) |
| `examples/wasitest.zig` | WASI adapter and async file probes |
| `examples/realm/` | Shops, payments and persistent player data |
| `examples/hello.zig` | Events, a command and styled text |
| `examples/heal.zig` | Command arguments read with `cmd.typed` |
| `examples/menu.zig` | Inventory menus with buttons and free slots |
| `examples/prompt.zig` | Questions answered in chat and choices to click |
| `examples/vault.zig` | Personal storage with page selection, usage indicators and configurable capacity |
| `examples/items.zig` | Building, editing and recognizing items, and giving and taking them |
| `examples/tasks.zig` | Delayed and repeating tasks that carry a value |
| `examples/config.zig` | A TOML config file that can be reloaded |
| `examples/store.zig` | Data kept for every player in a file of its own |
| `examples/https.zig` | Web requests with `pumpkin.http` |
| `examples/tcp-server.zig` | A TCP server that bridges the chat |
| `examples/udp.zig` | Receiving and answering UDP datagrams |
| `examples/dns.zig` | Looking up the addresses of a host name |
| `examples/http.zig` | A TCP connection with a timeout, sending a plain HTTP request |
| `examples/nettest.zig` | Runs every networking path with `/nettest` and reports each one |

[How a plugin runs](./runtime)
