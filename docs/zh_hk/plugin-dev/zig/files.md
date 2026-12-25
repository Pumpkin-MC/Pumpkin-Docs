# 檔案與設定

Zig 插件針對 `wasm32-wasi` 構建，因此可以在其中使用標準的 `std.Io` 檔案函數。不過，插件在沙盒中執行。插件只能存取其元資料中請求的內容，伺服器管理員仍可撤銷這些存取權限。

## 請求存取權限

插件需要的權限放在 `metadata.permissions` 中：

```zig
pub const metadata: pumpkin.Metadata = .{
    .name = "my-zig-plugin",
    .version = "0.1.0",
    .permissions = &.{ "fs.read.data", "fs.write.data" },
};
```

| 權限 | 允許的操作 |
| --- | --- |
| `fs.read.data` | 讀取插件資料資料夾中的檔案 |
| `fs.write.data` | 讀取和寫入插件資料資料夾中的檔案 |
| `sys.env` | 伺服器的環境變數 |

[網絡](./networking#permissions)列出了網絡存取所需的權限。

當伺服器載入請求權限的插件時，會在控制台詢問管理員是否授予這些權限，並記住答案。這些權限控制插件本身能做什麼。它們與控制哪些玩家可以執行你的[指令](./commands)的權限節點相互獨立。

## 設定檔案

`pumpkin.config` 將插件的設定儲存在其資料資料夾中的一個檔案。設定是一個結構，其欄位的預設值就是預設設定：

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

插件第一次載入時，`load` 會使用預設值寫入 `plugins/data/my-zig-plugin/config.toml`：

```toml
message = "Welcome to the server!"
color = "gold"

[title]
enabled = true
text = "Welcome"
stay = 60
```

嘗試把 `[title]` 下的 `stay = 60` 改成 `stay = 20`。執行 `/welcome reload` 後重新加入。在 20 TPS 下，標題現在會停留一秒，另加淡入淡出時間。接著試試 `stay = "20"`。引號會把數字變成字符串。重新載入會報告類型錯誤，之前的設定仍然生效。繼續之前請去掉引號。

之後，`load` 會把檔案讀入 `config.value`。TOML 寫入器對巢狀結構使用表，對列舉使用名稱，對 `message` 這類文字使用字符串。數字列表會變成數組。上面的 `/welcome reload` 無需重啟即可將檔案中的更改應用生效。

這個示例設定了 `.add_missing = false`。首次啟動仍會建立檔案。之後，缺失的設定會在記憶體中獲得預設值。這避免了 SDK v0.3.0 中的一個重新載入問題：寫入缺失預設值失敗時，可能會使 `config.value` 中的字符串失效。

當檔案與結構不一致時會發生什麼？

- 在預設的 `add_missing = true` 下，檔案中缺少的設定會獲得預設值，並且 `load` 會把它們新增到檔案中。插件新版本中增加的設定就是這樣進入現有設定的。可選欄位可以省略，不會被新增。
- 結構中沒有的設定會在日誌中報告。它們會保留在檔案中，直到一次儲存或缺失設定重寫將類型化設定序列化，從而省略未知欄位。
- 語法錯誤會連同其位置一起記錄；類型錯誤的設定會記錄為轉換錯誤。兩者都會返回錯誤，並保留之前的 `config.value`。

`config.save()` 會把 `config.value` 寫回檔案，`config.deinit()` 會釋放已載入的值。除非你顯式設定 `format`，否則檔名以 `.json` 結尾會選擇 JSON，其他所有檔名都會選擇 TOML。

每次玩家加入時都要讀取 `config.value.message`。重新載入可能使已儲存的切片失效。對於會變化的值，例如玩家的上次登入時間，請把它們放在[玩家資料](./player-data)中。

## 選擇檔案行為

`File(T)` 為載入設定的每個部分提供了預設值：

| 欄位 | 行為 |
| --- | --- |
| `format` | `.toml` 或 `.json`；`null` 根據檔名選擇。 |
| `create` | `false` 在檔案缺失時返回 `error.FileNotFound`，而不是建立檔案。 |
| `add_missing` | `false` 為缺失設定使用預設值，但不將其寫入檔案。 |
| `report_unknown` | `false` 抑制有關結構沒有的設定的警告。 |
| `max_size` | 接受的最大檔案大小，預設為 16 MiB。 |

例如，`.{ .path = "settings", .format = .toml, .create = false, .add_missing = false }` 會讀取現有的 TOML 檔案，既不建立它，也不向其中新增預設值。顯式調用時，`save()` 仍會寫入目前值。

`pumpkin.config.toml` 為其他檔案公開了 TOML 解析器和寫入器。`parse(allocator, text, diagnostics)` 返回一棵 `std.json.Value` 樹，`stringify(allocator, value)` 將值轉換為 TOML。`Diagnostics` 報告解析錯誤的行號、列號和訊息。

## 其他檔案

擁有任一 `fs` 權限後，插件會把資料資料夾視為目前目錄，因此其中的檔案透過 `std.Io.Dir.cwd()` 開啟。檔案函數還需要一個 `std.Io`，由 `pumpkin.io()` 返回：

```zig
const io = pumpkin.io();
const dir = std.Io.Dir.cwd();

try dir.writeFile(io, .{ .sub_path = "notes.txt", .data = "hello" });
const notes = try dir.readFileAlloc(io, "notes.txt", pumpkin.abi.heap, .limited(64 * 1024));
defer pumpkin.abi.heap.free(notes);
std.log.info("Read {d} bytes", .{notes.len});
```

當該作用域結束時，`defer` 會釋放 `notes`。如果讀取的資料只在回調期間需要，請傳入 `pumpkin.abi.arena()` 並省略 `free`。如果之後還要保留這些位元組，請使用堆積，並把清理工作交給擁有它們的程式碼。參見[句柄與記憶體](./memory)。

`examples/config.zig` 使用設定中的訊息和標題問候玩家，並透過 `/welcome reload` 重新載入設定。

## 包含數組的設定

TOML 寫入器支援數組中的結構和元組。設定可以儲存一組命名目的地，而不必改用 JSON：

```zig
const Config = struct {
    destinations: []const struct { name: []const u8, x: i32, z: i32 } = &.{
        .{ .name = "spawn", .x = 0, .z = 0 },
        .{ .name = "market", .x = 100, .z = -20 },
    },
};
```

寫入器會把每個目的地序列化為 TOML 內聯表。`load()` 不會驗證最小頁數或允許的座標範圍等應用規則；請在讀取 `config.value` 後檢查這些規則，就像[倉庫示例](./menus#a-vault-with-pages)對容量所做的那樣。

## 非同步檔案 {#async-files}

使用 `pumpkin.files` 進行可以有界地讀取或寫入，並在需要時讓出執行權給 Pumpkin。這些函數在插件資料目錄中操作。此示例需要 `fs.write.data` 和 `fs.read.data` 兩個權限。用 `_ = pumpkin.tasks.after(.fromTicks(1), save, {});` 排程 `save`。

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

`writeAsync` 在附加時複製輸入，並建立或截斷目標檔案。請在寫入成功後再開始讀取。無效的 UTF-8 路徑會返回 `error.InvalidPath`。超過限制的檔案會返回 `error.TooLarge`。位元組資料儲存在[任務 arena](./async)中。對於標準檔案 I/O，在按路徑檢查檔案大小之前，請先刷新或關閉寫入器。
