# ネットワーク

プレイヤーがコマンドを実行して、別の Minecraft サーバーに何人がいるか確認します。そのサーバー用の HTTP エンドポイントがあれば `pumpkin.http` を使ってください。自分でプロトコルを実装する場合は [TCP](#a-tcp-server) または [UDP](#udp) を使ってください。

処理を譲れる GET には、[`http.getAsync`](./async) を `tasks.then` と組み合わせ、`http.outbound` を要求します。TLS は Pumpkin が処理します。下記のソケット権限と証明書バンドルは同期クライアントに適用されます。

## 権限 {#permissions}

| 権限 | 付与される内容 |
| --- | --- |
| `network.dns` | ホスト名の検索 |
| `network.tcp.connect` | TCP サーバーへの接続（同期 HTTP を含む） |
| `network.tcp.bind` | TCP 接続の待ち受け |
| `network.udp` | UDP ソケット |

ホスト名への同期リクエストには `network.dns` と `network.tcp.connect` の両方が必要です。サーバー管理者は `pumpkin.toml` の `[plugins]` セクションで `loopback_only` を使い、プラグインをループバックインターフェースに制限することもできます。

## 同期 Web リクエスト

サンプルの URL を自分の HTTP エンドポイントに置き換えてください。このハンドラーは `cmd = pumpkin.cmd` と `msg = pumpkin.msg` を使います。Web サービスから JSON を期待しているので、Minecraft のゲームポートに向けても動作しません。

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

HTTP ステータス 200 の 2 つの応答を試してください。`{"online":true,"players":0}` はサーバーがオンラインで空いていることを意味します。`{"online":false}` はオフラインを意味します。`res.ok()` は HTTP ステータスだけを確認します。ゲームサーバーの状態は JSON が教えてくれます。

`http.get`、`head`、`delete` は URL を、`post`、`put`、`patch` は URL と本文を取ります。`http.sendJson(method, url, value, options)` は任意の値を JSON として送信します。オプションでは `headers`、`content_type`、`authorization`、`user_agent`、そして受け付ける最大の応答本文長である `max_body` を設定します。`max_body` は設定しない限り 8 MiB です。

応答には `status`、`body`、そして 2 つのヘルパーがあります。`ok()` はステータスが 2xx の範囲かを教え、`json(T)` は本文を解析します。本文と解析済みの値は、コールバックが戻るまでのみ有効です。

上のコマンドは応答全体を待ちます。エンドポイントが止まるとハンドラーも止まります。公開されたコマンドでは、[先に応答を返して](./commands#commands-that-reply-later)タスクが終わったときに結果を送信してください。

HTTPS にはサーバーを検証するための証明書が必要です。システムの証明書バンドルをプラグインのデータフォルダーにコピーし（Linux では `/etc/ssl/certs/ca-certificates.crt` など）、`fs.read.data` 権限を追加してください。これがないと HTTPS リクエストは `error.NoCertificates` で失敗し、ログにメッセージが出ます。

デフォルトのファイルは `ca-certificates.crt` です。最初の HTTPS リクエストより前に `http.ca_file` を設定すると、データフォルダーに対する別のパスを使えます:

```zig
http.ca_file = "certs/roots.pem";
```

共有クライアントはバンドルを 1 回読み込みます。リクエスト後に置き換えるには、`http.deinit()` を先に呼び、次に `ca_file` を設定します。次の HTTPS リクエストが新しいバンドルを読み込みます。

## TCP サーバー {#a-tcp-server}

`net.listen` は、受け取った各行をコールバックに渡す TCP サーバーを起動します:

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

`onChat` は `player_chat` に登録されているため、チャットメッセージは接続しているすべてのクライアントに送られます。`host` を指定しない限りサーバーは `127.0.0.1` で待ち受けるので、同じマシン上のプログラムだけが接続できます。他のマシンからの接続を受け付けるには `.host = "0.0.0.0"` を設定してください。

ソケットはティックごとに 1 回確認され、ソケットで何かが起きるまでそのソケットのために何も実行されないので、静かなソケットのコストはほとんどなく、ゲームを遅らせることもありません。`on_connect` はサーバーが接続を受け付けたときに実行され、各接続には次のコールバックがあります:

- `on_line`: 1 行が届くと、行末を含まない 1 行ずつ渡されます。これがデフォルトのフレーミングです。
- `on_data`: `framing` が `.raw` のとき、データが届くチャンク単位のバイト列で呼ばれます。
- `on_close`: 接続がどちらかの側から閉じられたとき。

これらの接続で `conn.send` と `conn.print` は決してブロックしません。相手がまだ受け取れないデータは後のティックで送られ、待機中のバイト列が `max_outgoing`（デフォルトは 1 MiB）を超えた接続は、読み取りが遅すぎるとして閉じられます。`listener.broadcast` はすべての接続に送信し、`close` は接続またはサーバー全体を終了します。`conn.data` はプラグインが接続を区別するために使える数値です。

`read_buffer_size` はリスナーが受け付けるすべての接続、または `net.connect` の発信接続の受信バッファ容量を設定します。デフォルトは 4096 バイトです。行フレーミングでは、行末を含む行全体が収まる必要があります。改行がないままバッファがいっぱいになると、ポーリングされる接続は閉じられます。`readLine()` は `error.LineTooLong` を返します。サイズ 0 は `listen` または `connect` から `error.InvalidBufferSize` を返します。

```zig
server = try net.listen(.{
    .port = 25580,
    .read_buffer_size = 16 * 1024,
    .callbacks = .{ .on_line = onLine },
});
```

プラグインのアンロード時にまだ開いているソケットは自動的に閉じられます。

## サーバーへの接続

```zig
const conn = try net.connect("chat.example.com", 4000, .{ .callbacks = .{ .on_line = onReply } });
try conn.send("hello\n");
```

`net.connect` はホスト名または IP アドレスを受け取り、接続を受け付けるまでそのアドレスを順に試します。ホスト検索と接続試行は呼び出し元のコールバックをブロックします。デフォルト 10 秒の `timeout_ms` は接続の期限を設定しますが、ここでは DNS 検索に別の上限付きタイムアウトがなく、より長くかかることがあります。IP アドレスならその検索を避けられます。応答性が重要な場合は接続の期限を短く保ってください。

接続後、コールバック付きの接続はサーバーの接続と同じくティックごとに確認されます。コールバックなしの場合、プラグインは `conn.readLine()` で自分で読みます。これは最大 `read_timeout_ms` まで 1 行を待ち、`conn.send` はすべてのバイトがソケットに書き込まれるかエラーが起きるまでブロックします。

## UDP {#udp}

```zig
pub fn onLoad(_: pumpkin.Context) !void {
    _ = try net.udp(.{ .port = 25581, .on_datagram = onDatagram });
}

fn onDatagram(socket: *net.Udp, from: net.Address, data: []const u8) void {
    std.log.info("{f} sent {d} bytes", .{ from, data.len });
    socket.sendTo(from, "got it\n") catch {};
}
```

## `std.Io.net` を直接使う

`pumpkin.io()` はネットワーク機能を持つ `std.Io` を返すので、`std.Io.net` は他の Zig プログラムと同じように動作します。たとえばホスト名を検索したり、タイムアウト付きで接続したりできます:

```zig
const io = pumpkin.io();
const host: std.Io.net.HostName = try .init("example.com");
const stream = try host.connect(io, 80, .{
    .mode = .stream,
    .timeout = .{ .duration = .{ .raw = .fromSeconds(5), .clock = .awake } },
});
defer stream.close(io);
```

これらの呼び出しは完了までブロックするので、ゲームはそれらを待ちます。`net.ready(handle)` は生のソケットに接続、データ、またはデータグラムが待っているかを教えるので、プラグインはタスクからブロックせずに自分のソケットを確認できます。

サンプルはこれらすべてを扱っています。Web リクエストには `examples/https.zig`、TCP サーバーには `examples/tcp-server.zig`、UDP には `examples/udp.zig`、`std.Io.net` には `examples/dns.zig` と `examples/http.zig`、そして `examples/nettest.zig` は `/nettest` ですべてのネットワーク経路を実行します。

## バッファの所有権と配信

各 TCP 接続は自身の受信バッファを所有します。リスナーの `read_buffer_size` は受け付けた接続ごとに適用されるので、増やすとクライアントごとのメモリが増えます。raw フレーミングでは、コールバックのチャンクは完全なメッセージではなく任意のバイト範囲です。メッセージが複数のコールバックにまたがる場合は、独自のフレーミング状態を保持してください。

`readLine()` は改行と末尾のキャリッジリターンを除去し、現在のコールバックが終わるまで有効なコピーを返します。ソケットのコールバックのスライスも、保持するならコピーが必要です。`close()` は接続を使用不能にし、そのポインターは次のポーリングで解放されることがあるので、使い続けないでください。

ポーリングされた `send` の成功は、データがローカルで受け付けられたかキューに入ったことを意味します。リモートでの配信を保証するものではありません。`close()` はすぐに送れるものをフラッシュしようとし、キューの残りを破棄することがあります。`read_timeout_ms` は手動の `readLine()` 呼び出しに適用され、アイドル接続のタイマーではありません。

上限付きの HTTP 応答には `max_body` を設定します。それより大きい応答は `error.BodyTooLong` を返します。`http.Options` にはリクエストタイムアウトのオプションがありません。同期リクエストを予約したタスクで実行すると開始は遅れますが、非ブロッキングにはなりません。

`examples/nettest.zig` には 22 個のサーバー側チェックがあり、大きなカスタム受信バッファや、終端のない行がバッファを埋めたときに接続が閉じられるケースを含みます。要求されたネットワーク権限を付与し、`/nettest` を実行して個々の結果を確認してください。
