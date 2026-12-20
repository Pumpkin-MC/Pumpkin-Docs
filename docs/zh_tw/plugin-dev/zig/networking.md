# 網路

一名玩家執行指令來檢查另一個 Minecraft 伺服器上有多少人。如果你有該伺服器的 HTTP 端點，請使用 `pumpkin.http`。對於你自己實作的協定，請使用 [TCP](#a-tcp-server) 或 [UDP](#udp)。

對於可以讓出執行權的 GET，請使用 [`http.getAsync`](./async) 搭配 `tasks.then`，並申請 `http.outbound`。Pumpkin 會處理 TLS。下方的通訊端權限與憑證包適用於同步用戶端。

## 權限 {#permissions}

| 權限 | 授予的操作 |
| --- | --- |
| `network.dns` | 查詢主機名稱 |
| `network.tcp.connect` | 連線到 TCP 伺服器，包括同步 HTTP |
| `network.tcp.bind` | 監聽 TCP 連線 |
| `network.udp` | UDP 通訊端 |

對主機名稱發起同步請求需要同時具備 `network.dns` 與 `network.tcp.connect`。伺服器管理員也可以透過 `pumpkin.toml` 的 `[plugins]` 區段中的 `loopback_only`，將插件限制為僅能使用迴環介面。

## 同步 Web 請求

將範例 URL 替換為你自己的 HTTP 端點。此處理函式使用 `cmd = pumpkin.cmd` 與 `msg = pumpkin.msg`。它預期從 Web 服務接收 JSON，因此將它指向 Minecraft 遊戲連接埠不會生效。

<!-- #region example -->
```zig
const http = pumpkin.http;

const Status = struct { online: bool, players: ?u32 = null };

fn checkStatus(sender: cmd.Sender, _: pumpkin.Server, _: cmd.Args) cmd.Result {
    const res = http.get("https://api.example.com/status", .{ .max_body = 4096 }) catch |err| return cmd.fail(@errorName(err));
    if (!res.ok()) return cmd.fail("the API answered with an error");
    const status = res.json(Status) catch return cmd.fail("the API sent something unexpected");
    if (!status.online) return cmd.fail("The server is offline");
    const count = status.players orelse return cmd.fail("Missing player count");
    sender.sendMessage(msg.fmt(.green, "{d} players online", .{count}));
    return cmd.ok(1);
}
```
<!-- #endregion example -->

嘗試兩種 HTTP 狀態碼為 200 的回應。`{"online":true,"players":0}` 表示伺服器在線上但沒有玩家。`{"online":false}` 表示伺服器離線。`res.ok()` 只檢查 HTTP 狀態。JSON 才會告訴你遊戲伺服器的狀態。

`http.get`、`head` 與 `delete` 接受 URL，`post`、`put` 與 `patch` 接受 URL 與請求主體。`http.sendJson(method, url, value, options)` 會將任意值以 JSON 傳送。選項可設定 `headers`、`content_type`、`authorization`、`user_agent` 與 `max_body`，後者是可接受的最長回應主體，除非另行設定，否則為 8 MiB。

回應包含 `status`、`body` 與兩個輔助函式：`ok()` 表示狀態是否位於 2xx 範圍，`json(T)` 會解析主體。主體與解析後的值都只在回呼返回前有效。

上面的指令會等待整個回應。如果端點卡住，處理函式也會卡住。對於公開的指令，請先[確認已接受請求](./commands#commands-that-reply-later)，並在任務完成時傳送結果。

HTTPS 需要憑證來驗證伺服器。請將系統的憑證包複製到插件資料資料夾，例如 Linux 上的 `/etc/ssl/certs/ca-certificates.crt`，並新增 `fs.read.data` 權限。沒有它時，HTTPS 請求會失敗並顯示 `error.NoCertificates`，日誌中還會有一則訊息。

預設檔案是 `ca-certificates.crt`。在第一次 HTTPS 請求之前設定 `http.ca_file`，即可使用相對於資料資料夾的其他路徑：

```zig
http.ca_file = "certs/roots.pem";
```

共用用戶端只會載入憑證包一次。若要在發出請求後替換它，請先呼叫 `http.deinit()`，再設定 `ca_file`；下一次 HTTPS 請求會載入新的憑證包。

## TCP 伺服器 {#a-tcp-server}

`net.listen` 會啟動 TCP 伺服器，將收到的每一行交給回呼：

```zig
const net = pumpkin.net;

var server: *net.Listener = undefined;
var game: pumpkin.Server = undefined;

pub fn onLoad(ctx: pumpkin.Context) !void {
    game = ctx.getServer();
    game.keep();
    errdefer game.deinit();
    server = try net.listen(.{
        .port = 25580,
        .on_connect = onConnect,
        .callbacks = .{ .on_line = onLine },
    });
    pumpkin.on(ctx, .player_chat, onChat, .{});
}

pub fn onUnload(_: pumpkin.Context) !void {
    server.close();
    game.deinit();
}

fn onConnect(conn: *net.Connection) void {
    conn.send("connected to the Minecraft chat\n") catch {};
}

fn onLine(_: *net.Connection, line: []const u8) void {
    if (!std.unicode.utf8ValidateSlice(line)) return;
    pumpkin.msg.broadcast(game, std.fmt.allocPrint(pumpkin.abi.arena(), "[tcp] {s}", .{line}) catch return);
}

fn onChat(_: pumpkin.Server, ev: *pumpkin.EventData(.player_chat)) void {
    server.broadcast(std.fmt.allocPrint(pumpkin.abi.arena(), "<{s}> {s}\n", .{ ev.player.getName(), ev.message }) catch return);
}
```

`onChat` 註冊於 `player_chat`，因此聊天訊息會傳送給每個已連線的用戶端。除非 `host` 另有指定，伺服器會監聽 `127.0.0.1`，因此只有同一臺機器上的程式可以連線。設定 `.host = "0.0.0.0"` 即可接受來自其他機器的連線。

通訊端每個 tick 檢查一次，在通訊端上有事情發生之前不會為它執行任何內容，因此閒置的通訊端幾乎不消耗資源，也絕不會拖慢遊戲。`on_connect` 在伺服器接受連線時執行，每個連線都有以下回呼：

- `on_line`：收到一行時，每次傳入一行，不含行尾。這是預設的分幀方式。
- `on_data`：當 `framing` 為 `.raw` 時，以資料到達的區塊為單位傳入位元組。
- `on_close`：連線從任一端關閉時執行。

在這些連線上，`conn.send` 與 `conn.print` 永遠不會阻塞。對方尚未準備好接收的資料會在之後的 tick 傳送，而等待傳送的資料超過 `max_outgoing` 位元組（預設為 1 MiB）的連線，會因為讀取過慢而關閉。`listener.broadcast` 會傳送給每個連線，`close` 則會結束一個連線或整個伺服器。`conn.data` 是插件可以用來區分連線的數字。

`read_buffer_size` 設定監聽器接受的每個連線的接收緩衝區容量，或 `net.connect` 中對外連線的容量。預設為 4096 位元組。使用行分幀時，包含行尾在內的整行都必須能放進緩衝區。緩衝區已滿卻沒有換行符號時，會關閉被輪詢的連線；`readLine()` 會返回 `error.LineTooLong`。大小為零時，`listen` 或 `connect` 會返回 `error.InvalidBufferSize`。

```zig
server = try net.listen(.{
    .port = 25580,
    .read_buffer_size = 16 * 1024,
    .callbacks = .{ .on_line = onLine },
});
```

插件卸載時仍開啟的通訊端會自動關閉。

## 連線到伺服器

```zig
const conn = try net.connect("chat.example.com", 4000, .{ .callbacks = .{ .on_line = onReply } });
try conn.send("hello\n");
```

`net.connect` 接受主機名稱或 IP 位址，並依序嘗試其位址，直到其中一個接受連線為止。主機查詢與連線嘗試會阻塞發起呼叫的回呼。`timeout_ms` 預設為 10 秒，用於設定連線期限，但此處的 DNS 查詢沒有獨立的有界超時，可能花費更久。使用 IP 位址可以避免該查詢；在重視回應速度的地方，請保持較短的連線期限。

連線之後，帶有回呼的連線會像伺服器的連線一樣每個 tick 檢查一次。沒有回呼時，插件會自行透過 `conn.readLine()` 讀取，它最多等待 `read_timeout_ms` 以取得一行，而 `conn.send` 會阻塞，直到所有位元組都寫入通訊端或發生錯誤。

## UDP

```zig
pub fn onLoad(_: pumpkin.Context) !void {
    _ = try net.udp(.{ .port = 25581, .on_datagram = onDatagram });
}

fn onDatagram(socket: *net.Udp, from: net.Address, data: []const u8) void {
    std.log.info("{f} sent {d} bytes", .{ from, data.len });
    socket.sendTo(from, "got it\n") catch {};
}
```

## 直接使用 `std.Io.net`

`pumpkin.io()` 會返回具備網路功能的 `std.Io`，因此 `std.Io.net` 可以像在任何 Zig 程式中一樣使用，例如查詢主機名稱或建立帶有超時的連線：

```zig
const io = pumpkin.io();
const host: std.Io.net.HostName = try .init("example.com");
const stream = try host.connect(io, 80, .{
    .mode = .stream,
    .timeout = .{ .duration = .{ .raw = .fromSeconds(5), .clock = .awake } },
});
defer stream.close(io);
```

這些呼叫會阻塞直到完成，因此遊戲會等待它們。`net.ready(handle)` 會指出原始通訊端是否有連線、資料或資料報正在等待，讓插件可以從任務中檢查自己的通訊端而不阻塞。

範例涵蓋了上述每一種用法：`examples/https.zig` 用於 Web 請求，`examples/tcp-server.zig` 用於 TCP 伺服器，`examples/udp.zig` 用於 UDP，`examples/dns.zig` 與 `examples/http.zig` 用於 `std.Io.net`，而 `examples/nettest.zig` 會以 `/nettest` 執行所有網路路徑。

## 緩衝區所有權與交付

每個 TCP 連線都擁有自己的接收緩衝區。監聽器的 `read_buffer_size` 會套用到每個已接受的連線，因此增大它會增加每個用戶端的記憶體用量。使用原始分幀時，回呼區塊是任意的位元組範圍，而不是完整訊息；如果一則訊息橫跨多個回呼，請自行維護分幀狀態。

`readLine()` 會移除換行符號與尾隨的歸位字元，並返回在目前回呼結束前有效的複本。若要保留通訊端回呼的切片，也需要複製。`close()` 會讓連線無法使用；其指標可能在下一次輪詢時被釋放，因此請勿繼續使用它。

輪詢式 `send` 成功表示資料已在本地被接受或排入佇列。它不會確認遠端已收到。`close()` 會嘗試送出可立即傳送的資料，並可能捨棄佇列中其餘的資料。`read_timeout_ms` 適用於手動的 `readLine()` 呼叫，而不是閒置連線的計時器。

若要有界地接收 HTTP 回應，請設定 `max_body`；超過大小的回應會返回 `error.BodyTooLong`。`http.Options` 沒有請求超時選項。在排程任務中執行同步請求只會延後其開始時間，並不會讓它變成非阻塞。

`examples/nettest.zig` 包含 22 項伺服器端檢查，包括大型自訂接收緩衝區，以及未終止的行填滿緩衝區時連線被關閉的情況。授予它要求的網路權限、執行 `/nettest`，並檢查個別結果。
