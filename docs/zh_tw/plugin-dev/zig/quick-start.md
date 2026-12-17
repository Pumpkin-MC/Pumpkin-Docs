# 快速入門

這個插件會在載入時向主控台寫入一行日誌，每當玩家加入時再寫入一行。使用 [`pumpkin-api-zig`](https://github.com/Pumpkin-MC/pumpkin-api-zig/tree/v0.3.0) 建置後，只需把產生的 `.wasm` 檔案複製到伺服器的 `plugins` 目錄。

已有插件？更改依賴前，請先閱讀[從 v0.1 遷移](./migration)。舊的 Zig 套件標籤 `v0.2.0` 仍使用 v0.1 插件 API。

## 前置要求

請將 [Zig](https://ziglang.org/download/) 0.17.1 和 [`wasm-tools`](https://github.com/bytecodealliance/wasm-tools) 加入 `PATH`，並使用支援 `pumpkin:plugin@0.2.0` 和 WASI Preview 3 的 Pumpkin 0.3 伺服器。

## 設定專案

為插件建立一個目錄：

```bash
mkdir my-zig-plugin
cd my-zig-plugin
zig init
```

請使用 Zig SDK [`v0.3.0`](https://github.com/Pumpkin-MC/pumpkin-api-zig/tree/v0.3.0) 提供的 `pumpkin:plugin@0.2.0` 綁定。SDK 會自動下載 [zig-wasi-p3](https://github.com/MegalithOfficial/zig-wasi-p3)。

```bash
zig fetch --save "git+https://github.com/Pumpkin-MC/pumpkin-api-zig#v0.3.0"
```

[釋出頁面](https://github.com/Pumpkin-MC/pumpkin-api-zig/releases)列出了每個已釋出版本。若要更新，請使用新版本再次執行該指令。

用下面的建置腳本替換自動產生的 `build.zig`。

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

`addPlugin` 會針對 `wasm32-wasi` 編譯 `src/main.zig`，將 API 作為 `pumpkin` 模組提供給它，並將結果轉換為元件。

在本機開發時，可將 SDK 切換到 `v0.3.0`，並將 SDK 目錄放在與插件目錄同級的位置。只替換自動產生的清單檔案中的 `.dependencies` 欄位，保留專案名稱與指紋。

```zig [build.zig.zon]
.dependencies = .{
    .pumpkin_api_zig = .{ .path = "../pumpkin-api-zig" },
},
```

## 編寫插件

用下面的插件程式碼替換 `src/main.zig` 的內容。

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

插件是傳給 `pumpkin.register` 的結構，後者會生成伺服器呼叫插件所需的一切。結構的宣告描述插件。只有 `metadata` 是必需的：它儲存伺服器顯示的名稱、版本、作者和描述，還可以列出對其他插件的 `dependencies` 以及插件需要的 `permissions`，後者在[檔案與設定](./files)中介紹。`events` 列出要監聽的事件。`onLoad` 在插件的事件和指令註冊後執行，`onUnload` 在插件卸載前執行。

將 `std_options.logFn` 設定為 `pumpkin.logFn` 會把 `std.log` 輸出傳送到伺服器主控台；如果使用 `std.log.scoped`，輸出前還會帶上作用域。

API 提供的一切（包括事件的 `player`）都只存活到回呼返回。[控制代碼與記憶體](./memory)介紹瞭如何延長其保留時間。

## 建構和執行

```bash
zig build
wasm-tools validate zig-out/my-zig-plugin.wasm
wasm-tools component wit zig-out/my-zig-plugin.wasm
cp zig-out/my-zig-plugin.wasm /path/to/pumpkin/plugins/
```

啟動或重啟伺服器，日誌中應顯示插件的訊息：

```text
[INFO] Hello from Zig!
```

> [!WARNING] 警告
> 請確認輸出中包含 `pumpkin:plugin/metadata@0.2.0`。如果 Pumpkin 提示 `Plugin was built against a different iteration of the API`，請核對 [WIT 提交](./changelog)與伺服器版本是否匹配。

## 範例

在 SDK 目錄中執行 `zig build`，即可將以下範例建置到 `zig-out/`。請使用與專案依賴相同版本的範例。

| 範例 | 展示內容 |
| --- | --- |
| `examples/async.zig` | 互不依賴的呼叫和[任務的後續回呼](./async) |
| `examples/wasitest.zig` | WASI 轉接器與非同步檔案測試 |
| `examples/realm/` | 商店、支付和玩家資料持久化 |
| `examples/hello.zig` | 事件、指令和帶樣式的文字 |
| `examples/heal.zig` | 使用 `cmd.typed` 讀取指令引數 |
| `examples/menu.zig` | 帶按鈕和自由欄位的物品欄選單 |
| `examples/prompt.zig` | 在聊天中回答的問題和可點選的選項 |
| `examples/vault.zig` | 支援頁面選擇、使用情況指示和可設定容量的個人儲存 |
| `examples/items.zig` | 建構、編輯和識別物品，以及給予和收取物品 |
| `examples/tasks.zig` | 攜帶一個值的延遲任務和重複任務 |
| `examples/config.zig` | 可重新載入的 TOML 設定檔案 |
| `examples/store.zig` | 在獨立檔案中儲存每個玩家的資料 |
| `examples/https.zig` | 使用 `pumpkin.http` 發起 Web 請求 |
| `examples/tcp-server.zig` | 橋接聊天的 TCP 伺服器 |
| `examples/udp.zig` | 接收和回覆 UDP 封包 |
| `examples/dns.zig` | 查詢主機名的位址 |
| `examples/http.zig` | 建立帶超時的 TCP 連線併發送純 HTTP 請求 |
| `examples/nettest.zig` | 透過 `/nettest` 執行所有網路路徑並報告各項結果 |

[插件如何運作](./runtime)
