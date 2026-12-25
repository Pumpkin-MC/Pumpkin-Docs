# 快速入門

此插件在載入時會向主控台寫入一行，並在每次有玩家加入時再寫入一行。你會使用 [`pumpkin-api-zig`](https://github.com/Pumpkin-MC/pumpkin-api-zig) 建置它，並將一個 `.wasm` 檔案複製到伺服器的 `plugins` 資料夾。

已經有插件？在變更相依套件之前，請先參閱[從 v0.1 遷移](./migration)。舊的 Zig 套件標籤 `v0.2.0` 仍以 v0.1 插件 API 為目標。

## 前置需求

你需要在 `PATH` 中安裝 [Zig](https://ziglang.org/download/) 0.17.1 和 [`wasm-tools`](https://github.com/bytecodealliance/wasm-tools)。請使用支援 `pumpkin:plugin@0.2.0` 與 WASI Preview 3 的 Pumpkin 伺服器。

## 設定專案

為插件建立一個目錄：

```bash
mkdir my-zig-plugin
cd my-zig-plugin
zig init
```

插件 API `pumpkin:plugin@0.2.0` 對應 Zig SDK `v0.3.0`。此 SDK 會自動引入 [zig-wasi-p3](https://github.com/MegalithOfficial/zig-wasi-p3)。

```bash
zig fetch --save "git+https://github.com/Pumpkin-MC/pumpkin-api-zig#v0.3.0"
```

[釋出版本](https://github.com/Pumpkin-MC/pumpkin-api-zig/releases)列出了所有已釋出的版本。若要更新，請使用新版本再次執行該指令。

將生成的 `build.zig` 替換為此建置腳本。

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

`addPlugin` 會為 `wasm32-wasi` 編譯 `src/main.zig`，讓它能以 `pumpkin` 模組使用 API，並將結果轉換為元件。

若要在本機開發，請將 v0.3.0 SDK 放在插件旁邊。替換生成清單中的 `.dependencies` 欄位，並保留專案名稱與指紋。

```zig [build.zig.zon]
.dependencies = .{
    .pumpkin_api_zig = .{ .path = "../pumpkin-api-zig" },
},
```

## 撰寫插件

將 `src/main.zig` 的內容替換為此插件。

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

將你的插件結構傳給 `pumpkin.register`，它會生成伺服器呼叫插件所需的一切。結構中的宣告描述插件。`metadata` 是唯一必需的宣告：它包含伺服器顯示的名稱、版本、作者與描述，也可以列出對其他插件的 `dependencies` 以及插件需要的 `permissions`，後者在[檔案與設定](./files)中說明。`events` 列出要監聽的事件。`onLoad` 會在插件的事件與指令註冊完成後執行，`onUnload` 則在插件卸載前執行。

將 `std_options.logFn` 設定為 `pumpkin.logFn` 會把 `std.log` 輸出傳送到伺服器主控台；若使用 `std.log.scoped`，輸出前面還會加上作用域。

API 提供的一切（包括事件的 `player`）都只存活到回呼返回為止。[控制代碼與記憶體](./memory)說明如何延長保留時間。

## 建置與執行

```bash
zig build
wasm-tools validate zig-out/my-zig-plugin.wasm
cp zig-out/my-zig-plugin.wasm /path/to/pumpkin/plugins/
```

啟動或重新啟動伺服器，日誌中應該會顯示插件的訊息：

```text
[INFO] Hello from Zig!
```

> [!WARNING] 警告
> 每個釋出版本都會標明其建置時所依據的插件 API 修訂。伺服器與插件需要相容的修訂，否則伺服器會拒絕該插件，並顯示 `Plugin was built against a different iteration of the API`。更新任一方之前，請先檢查 [WIT 修訂](./changelog)。

## 範例

在 SDK 的檢出目錄中執行 `zig build`，即可將這些範例建置到 `zig-out/`。請使用與你的相依套件相同修訂版本的範例。

| 範例 | 展示內容 |
| --- | --- |
| `examples/async.zig` | 獨立呼叫和[任務延續](./async) |
| `examples/wasitest.zig` | WASI 轉接器與非同步檔案探測 |
| `examples/realm/` | 商店、付款與持久化玩家資料 |
| `examples/hello.zig` | 事件、指令與帶樣式的文字 |
| `examples/heal.zig` | 使用 `cmd.typed` 讀取的指令引數 |
| `examples/menu.zig` | 帶按鈕與自由欄位的物品欄選單 |
| `examples/prompt.zig` | 在聊天中回答的問題與可點選的選項 |
| `examples/vault.zig` | 支援頁面選擇、使用狀態指示與可設定容量的個人儲存 |
| `examples/items.zig` | 建構、編輯與識別物品，以及給予和收取物品 |
| `examples/tasks.zig` | 攜帶一個值的延遲與重複任務 |
| `examples/config.zig` | 可重新載入的 TOML 設定檔案 |
| `examples/store.zig` | 在各自檔案中儲存每位玩家的資料 |
| `examples/https.zig` | 使用 `pumpkin.http` 的 Web 請求 |
| `examples/tcp-server.zig` | 橋接聊天的 TCP 伺服器 |
| `examples/udp.zig` | 接收並回覆 UDP 資料報 |
| `examples/dns.zig` | 查詢主機名稱的位址 |
| `examples/http.zig` | 帶超時的 TCP 連線，傳送純 HTTP 請求 |
| `examples/nettest.zig` | 以 `/nettest` 執行所有網路路徑並回報各項結果 |

[插件如何執行](./runtime)
