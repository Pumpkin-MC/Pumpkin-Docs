# Files and Configuration

Zig plugins are built for `wasm32-wasi`, so the standard `std.Io` file functions work in them. Plugins run in a sandbox, though. A plugin only gets access to what it asks for in its metadata, and server admins can still take that access away.

## Asking for access

The permissions a plugin needs go in `metadata.permissions`:

```zig
pub const metadata: pumpkin.Metadata = .{
    .name = "my-zig-plugin",
    .version = "0.1.0",
    .permissions = &.{ "fs.read.data", "fs.write.data" },
};
```

| Permission | Grants |
| --- | --- |
| `fs.read.data` | Reading files in the plugin's data folder |
| `fs.write.data` | Reading and writing files in the plugin's data folder |
| `sys.env` | The server's environment variables |

[Networking](./networking#permissions) lists the permissions for network access.

When the server loads a plugin that asks for permissions, it asks the admin in the console whether to grant them, and remembers the answer. These permissions control what the plugin itself can do. They are separate from the permission nodes that control which players can run your [commands](./commands).

## A config file

`pumpkin.config` keeps a plugin's settings in a file in its data folder. The settings are a struct, and the defaults of its fields are the default config:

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

The first time the plugin loads, `load` writes `plugins/data/my-zig-plugin/config.toml` with the defaults:

```toml
message = "Welcome to the server!"
color = "gold"

[title]
enabled = true
text = "Welcome"
stay = 60
```

Try changing `stay = 60` under `[title]` to `stay = 20`. Run `/welcome reload` and rejoin. The title now stays for one second at 20 TPS, plus the fades. Next, try `stay = "20"`. The quotes turn the number into a string. Reload reports a type error and the previous settings remain active. Remove the quotes before continuing.

After that, `load` reads the file into `config.value`. The TOML writer uses tables for nested structs, names for enums and strings for text such as `message`. Lists of numbers become arrays. `/welcome reload` above applies changes to the file without a restart.

This example sets `.add_missing = false`. The first launch still creates the file. Later, a missing setting gets its default in memory. This avoids a reload issue in SDK v0.3.0 where a failed write of missing defaults can invalidate the strings in `config.value`.

What happens when the file and the struct disagree?

- With the default `add_missing = true`, settings the file lacks get their defaults, and `load` adds them to the file. That's how settings added in a new version of the plugin reach existing configs. Optional fields can be left out without being added.
- Settings the struct does not have are reported in the log. They remain in the file until a save or a missing-setting rewrite serializes the typed config, which omits unknown fields.
- A syntax error is logged with its position; a wrong-type setting is logged as a conversion error. Both return an error and preserve the previous `config.value`.

`config.save()` writes `config.value` back to the file, and `config.deinit()` frees the loaded values. Unless you set `format` explicitly, a `.json` suffix selects JSON and every other filename selects TOML.

Read `config.value.message` each time a player joins. A reload can invalidate a saved slice. Keep changing values such as a player’s last login in [Player Data](./player-data).

## Choosing file behavior

`File(T)` has defaults for each part of loading a config:

| Field | Behavior |
| --- | --- |
| `format` | `.toml` or `.json`; `null` chooses from the file name. |
| `create` | `false` returns `error.FileNotFound` instead of creating a missing file. |
| `add_missing` | `false` uses defaults for missing settings without writing them to the file. |
| `report_unknown` | `false` suppresses warnings about settings the struct does not have. |
| `max_size` | The largest file accepted, 16 MiB by default. |

For example, `.{ .path = "settings", .format = .toml, .create = false, .add_missing = false }` reads an existing TOML file without creating it or adding defaults to it. `save()` still writes the current value when called explicitly.

`pumpkin.config.toml` exposes the TOML parser and writer for other files. `parse(allocator, text, diagnostics)` returns a `std.json.Value` tree, and `stringify(allocator, value)` turns a value into TOML. `Diagnostics` reports the line, column and message for a parse error.

## Other files

With either `fs` permission, the plugin sees its data folder as its current directory, so files in it are opened through `std.Io.Dir.cwd()`. The file functions also need an `std.Io`, which `pumpkin.io()` returns:

```zig
const io = pumpkin.io();
const dir = std.Io.Dir.cwd();

try dir.writeFile(io, .{ .sub_path = "notes.txt", .data = "hello" });
const notes = try dir.readFileAlloc(io, "notes.txt", pumpkin.abi.heap, .limited(64 * 1024));
defer pumpkin.abi.heap.free(notes);
std.log.info("Read {d} bytes", .{notes.len});
```

The `defer` frees `notes` when this scope ends. For a read you only need during the callback, pass `pumpkin.abi.arena()` and omit the `free`. If you keep the bytes for later, use the heap and move the cleanup to the code that owns them. See [Handles and Memory](./memory).

`examples/config.zig` greets players with a message and a title from its config, and reloads it with `/welcome reload`.

## Configurations with arrays

The TOML writer supports structs and tuples inside arrays. A configuration can keep a list of named destinations without switching to JSON:

```zig
const Config = struct {
    destinations: []const struct { name: []const u8, x: i32, z: i32 } = &.{
        .{ .name = "spawn", .x = 0, .z = 0 },
        .{ .name = "market", .x = 100, .z = -20 },
    },
};
```

The writer serializes each destination as a TOML inline table. `load()` does not validate application rules such as a minimum page count or allowed coordinate range; check those after reading `config.value`, as the [vault example](./menus#a-vault-with-pages) does for capacity.

## Async files

Use `pumpkin.files` for a bounded read or write that can yield to Pumpkin. These functions operate inside the plugin data directory. This example needs both `fs.write.data` and `fs.read.data`. Schedule `save` with `_ = pumpkin.tasks.after(.fromTicks(1), save, {});`.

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

`writeAsync` copies the input when attached and creates or truncates the target. Start the read after the write succeeds. Invalid UTF-8 paths return `error.InvalidPath`. A file exceeding the limit returns `error.TooLarge`. The bytes live in the [task arena](./async). For standard file I/O, flush or close a writer before checking file size by path.
