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
| `fs.read.data` | 讀取插件資料目錄中的檔案 |
| `fs.write.data` | 讀取和寫入插件資料目錄中的檔案 |
| `sys.env` | 讀取伺服器的環境變量 |

[網絡](./networking#權限)列出了網絡存取所需的權限。

伺服器載入請求權限的插件時，會在控制台詢問管理員是否授予這些權限，並記住答案。這些權限控制插件自身可以執行的操作。它們與控制哪些玩家可以執行[指令](./commands)的權限節點相互獨立。

## 設定檔案

`pumpkin.config` 將插件設定儲存在其資料目錄的檔案中。設定由一個結構表示，其欄位預設值就是預設設定：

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

插件首次載入時，`load` 會使用預設值寫入 `plugins/data/my-zig-plugin/config.toml`：

```toml
message = "Welcome to the server!"
color = "gold"

[title]
enabled = true
text = "Welcome"
stay = 60
```

將 `[title]` 下的 `stay = 60` 改為 `stay = 20`。執行 `/welcome reload` 後重新加入遊戲。在 20 TPS 下，標題會停留一秒，淡入淡出時間另計。再試試 `stay = "20"`。引號使數字變成字符串，重新載入時會報告類型錯誤並保留之前的設定。繼續之前請去掉引號。

之後，`load` 會將檔案內容讀入 `config.value`。TOML 寫入器將巢狀結構寫成表，將列舉值寫成名稱，將 `message` 等文字寫成字符串，將數字清單寫成陣列。使用上面的 `/welcome reload` 即可套用檔案變更，無需重啟。

本例設定了 `.add_missing = false`。首次啟動仍會建立檔案。此後，缺少的設定只在記憶體中使用預設值。這樣可以避免 SDK v0.3.0 重新載入時的一個問題。如果寫入缺少的預設值失敗，`config.value` 中的字符串可能失效。

檔案與結構不必完全一致：

- 預設啟用 `add_missing = true` 時，檔案缺少的設定使用預設值，且 `load` 會將其新增到檔案中。插件新版本增加的設定就是透過這種方式進入現有設定的。可選欄位可以省略，不會被新增。
- 如果檔案中有結構體未定義的設定，SDK 會將這些設定寫入日誌，暫時保留檔案中的原值。下次儲存設定或為補齊缺失的設定而重寫檔案時，SDK 只會寫入結構體中定義的欄位。
- 遇到語法錯誤時，日誌會標出出錯的位置。設定的類型不匹配時，日誌會報告轉換錯誤。兩種情況都會返回錯誤，並保留原來的 `config.value`。

`config.save()` 將 `config.value` 寫回檔案，`config.deinit()` 釋放已載入的值。除非明確設定 `format`，否則以 `.json` 結尾的檔案使用 JSON，其他檔案都使用 TOML。

每次玩家加入時都請重新讀取 `config.value.message`，因為重新載入可能導致之前儲存的切片失效。玩家上次登入時間等經常變化的值請存入[玩家資料](./player-data)。

## 選擇檔案行為

`File(T)` 為設定載入的各個環節提供了預設值：

| 欄位 | 行為 |
| --- | --- |
| `format` | `.toml` 或 `.json`；`null` 根據檔名選擇。 |
| `create` | `false` 在檔案缺失時返回 `error.FileNotFound`，而不是建立檔案。 |
| `add_missing` | `false` 為缺失設定使用預設值，但不將其寫入檔案。 |
| `report_unknown` | `false` 抑制有關結構沒有的設定的警告。 |
| `max_size` | 接受的最大檔案大小，預設為 16 MiB。 |

例如，`.{ .path = "settings", .format = .toml, .create = false, .add_missing = false }` 讀取現有 TOML 檔案，不建立它，也不向其中新增預設值。顯式調用 `save()` 時仍會寫入目前值。

`pumpkin.config.toml` 公開了供其他檔案使用的 TOML 解析器和寫入器。`parse(allocator, text, diagnostics)` 返回 `std.json.Value` 樹，`stringify(allocator, value)` 將值轉換為 TOML。`Diagnostics` 報告解析錯誤的行、列和訊息。

## 其他檔案

擁有任一 `fs` 權限後，插件會將其資料目錄視為目前目錄，因此其中的檔案透過 `std.Io.Dir.cwd()` 開啟。檔案函數還需要一個 `std.Io`，可由 `pumpkin.io()` 返回：

```zig
const io = pumpkin.io();
const dir = std.Io.Dir.cwd();

try dir.writeFile(io, .{ .sub_path = "notes.txt", .data = "hello" });
const notes = try dir.readFileAlloc(io, "notes.txt", pumpkin.abi.heap, .limited(64 * 1024));
defer pumpkin.abi.heap.free(notes);
std.log.info("Read {d} bytes", .{notes.len});
```

離開目前作用域時，`defer` 會釋放 `notes`。若只在本次回調中使用資料，可以用 `pumpkin.abi.arena()` 並移除 `free`。若要保留資料，請使用堆積配置，由持有者在用完後釋放。參閱[句柄與記憶體](./memory)。

`examples/config.zig` 使用設定中的訊息和標題歡迎玩家，並透過 `/welcome reload` 重新載入設定。

## 包含數組的設定

TOML 寫入器支援數組中的結構和元組。設定可以儲存一組命名目的地，而無需改用 JSON：

```zig
const Config = struct {
    destinations: []const struct { name: []const u8, x: i32, z: i32 } = &.{
        .{ .name = "spawn", .x = 0, .z = 0 },
        .{ .name = "market", .x = 100, .z = -20 },
    },
};
```

寫入器將每個目的地序列化為 TOML 內聯表。`load()` 不會驗證最小頁數或允許的座標範圍等應用程式規則；讀取 `config.value` 後請自行檢查，就像[倉庫範例](./menus#帶頁面的倉庫)檢查容量那樣。

## 非同步檔案讀寫 {#async-files}

使用 `pumpkin.files` 可以在限定大小的檔案讀寫期間將控制權交還 Pumpkin。這些函數在插件資料目錄中操作。本例需要 `fs.write.data` 和 `fs.read.data` 兩項權限。使用 `_ = pumpkin.tasks.after(.fromTicks(1), save, {});` 排程 `save`。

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

將 `writeAsync` 交給任務時，它會複製輸入資料，並建立或截斷目標檔案。請等寫入成功後再開始讀取。路徑不是有效的 UTF-8 時會返回 `error.InvalidPath`，檔案超過大小限制時會返回 `error.TooLarge`。讀取的位元組儲存在[任務的暫存記憶體池](./async)中。使用標準檔案 I/O 時，請先將緩衝區中的資料寫出或關閉寫入器，再透過路徑檢查檔案大小。
