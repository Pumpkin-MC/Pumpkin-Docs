# nginx の背後で Vine を実行する

このガイドでは、[Vine](https://github.com/Pumpkin-MC/Vine) の前に [nginx](https://nginx.org/) を置く方法を説明します。最も単純で安全な構成（すべてを 1 台のマシン上に置く）から始め、任意の追加設定で終わります。

すべての詳細を理解する必要はありません。手順を順番に進め、最後にある**守らなければならないルール**のセクションを読んでください。

## 構築するもの

```text
Players
   |
   v
nginx            public, port 25565        (only passes bytes along)
   |
   v
Vine             private, 127.0.0.1:25577  (routing, login, forwarding)
   |
   v
Your servers     private, 127.0.0.1:25566  (Pumpkin, Paper, ...)
```

インターネットから到達可能なのは nginx だけです。Vine とサーバーには到達できません。

なぜ nginx なのでしょうか？ それは強化された玄関口であり、不正な接続を吸収し、プレイヤーを複数の Vine マシンに分散でき、誰もキックせずにリロードできます。

## 始める前に

必要なもの:

- root (sudo) アクセスがある Linux マシン。
- `stream` モジュールを備えた nginx。次で確認します:

```bash
nginx -V 2>&1 | grep -o with-stream
```

何も出力されない場合は、ディストリビューションの stream パッケージ（Debian/Ubuntu では `libnginx-mod-stream` など）をインストールしてください。

- 実行中の Vine と少なくとも 1 つのバックエンドサーバー（Vine の README を参照）。

## ステップ 1: Vine を設定する

`vine.toml` を開き、次の値を設定します:

```toml
[server]
# Listen on this machine only. Players never connect here directly.
bind_address = "127.0.0.1:25577"

[network]
# nginx will send the real player address in a small header (PROXY protocol).
proxy_protocol = true
```

`proxy_protocol` はなぜ必要なのでしょうか？ これがないと、すべてのプレイヤーが 127.0.0.1（nginx）から来たように見えます。その結果、接続レート制限がすべてのプレイヤーを 1 人として扱い、サーバーは全員について誤った IP アドレスを認識します。

`bind_address` を変更した後は Vine を再起動してください。

## ステップ 2: nginx を設定する

`/etc/nginx/nginx.conf` を編集します。`stream` ブロックは `http` の内側ではなく、最上位に置きます:

```nginx
worker_processes auto;
worker_rlimit_nofile 65535;

events {
    worker_connections 16384;
}

stream {
    server {
        listen 25565 so_keepalive=on;
        listen [::]:25565 so_keepalive=on ipv6only=on;

        proxy_pass 127.0.0.1:25577;
        proxy_protocol on;             # must match proxy_protocol = true in Vine
        proxy_connect_timeout 5s;
    }
}
```

テストして適用します:

```bash
sudo nginx -t
sudo systemctl reload nginx
```

リロードする前に、`nginx -t` が "syntax is ok" と表示する必要があります。

## ステップ 3: nginx 以外をすべて閉じる

このステップはあなたを守るものです。省略しないでください。

ufw を使用する Ubuntu/Debian では（先に SSH を許可しないと締め出されます）:

```bash
sudo ufw allow OpenSSH
sudo ufw allow 25565/tcp
sudo ufw enable
```

25577（Vine）や 25566（あなたのサーバー）を開かないでください。127.0.0.1 でリッスンしているため、同じマシンからしか到達できません。

Docker で実行している場合: 公開したポートは ufw をバイパスします。localhost にのみ公開してください（例: `127.0.0.1:25577:25565`）。

## ステップ 4: テストする

1. 一度のテスト実行用にデバッグログで Vine を起動します:

```bash
RUST_LOG=debug ./vine
```

2. 別のコンピュータ（サーバー自体ではない）から Minecraft クライアントで参加します。
3. Vine のログで `PROXY protocol resolved client IP: <your public IP>` のような行を探します。

実際の IP が表示されれば、セットアップは動作しています。127.0.0.1 が表示される場合、nginx と Vine が PROXY protocol について一致していません（トラブルシューティングを参照）。

## 任意: 複数のドメイン

nginx は Minecraft のハンドシェイクをそのまま透過させるため、Vine は各ドメインを別々のサーバーに送ることができます:

```toml
[routing]
default_server = "lobby"

[routing.forced_hosts]
"survival.example.com" = "survival"
"minigames.example.com" = "minigames"
```

nginx 自体は Minecraft でドメインごとにサーバーを選択できません。Vine に任せてください。

## 任意: Bedrock Edition

Java プレイヤーのみをホストする場合はスキップしてください。Bedrock はポート 19132 で TCP と UDP を使用し、Java よりテストが少ないです。

`vine.toml` で設定します:

```toml
[bedrock]
enabled = true
bind_address = "127.0.0.1:19132"
external_ip = "YOUR.PUBLIC.IP"      # the public IP of this machine
backend_address = "127.0.0.1:19133"
```

`stream` ブロックに追加します（`listen` の両方の行で実際のパブリック IP を使用してください。単純な `listen 19132` は同じポートで Vine と衝突します）:

```nginx
    server {
        listen YOUR.PUBLIC.IP:19132;
        proxy_pass 127.0.0.1:19132;
    }
    server {
        listen YOUR.PUBLIC.IP:19132 udp;
        proxy_pass 127.0.0.1:19132;
        proxy_timeout 120s;
    }
```

ここでは `proxy_protocol on;` を追加しないでください。Bedrock はそれを使用しません。

両方のプロトコルでポートを開きます:

```bash
sudo ufw allow 19132/tcp
sudo ufw allow 19132/udp
```

パブリックポートは Vine の Bedrock ポートと同じに保ってください（両方とも 19132）。Bedrock クライアントには Vine 自身のポートが通知されるため、パブリックポートが異なると参加できなくなります。

## 任意: 複数の Vine マシン

単一の `proxy_pass` をグループに置き換えると、nginx はプレイヤーを分散し、停止したマシンをスキップします:

```nginx
stream {
    upstream vine_java {
        hash $remote_addr consistent;
        server 10.0.0.11:25577 max_fails=3 fail_timeout=10s;
        server 10.0.0.12:25577 max_fails=3 fail_timeout=10s;
    }

    server {
        listen 25565 so_keepalive=on;
        proxy_pass vine_java;
        proxy_protocol on;
        proxy_connect_timeout 5s;
        proxy_next_upstream on;
        proxy_next_upstream_tries 2;
    }
}
```

次に Vine は 127.0.0.1 ではなく、プライベートネットワークアドレス（例: 10.0.0.11:25577）でリッスンする必要があります。nginx マシンだけが接続できるようファイアウォールで制限してください:

```bash
sudo ufw allow from 10.0.0.5 to any port 25577 proto tcp
```

（この例では 10.0.0.5 が nginx マシンです。）

すべての Vine マシンで同じ `vine.toml` を使用してください。Bedrock の場合は、TCP グループと UDP グループに同じサーバーリストと `hash` ルールを使用してください。

## 後から変更する

| 変更する内容 | 行うこと | プレイヤーはキックされますか？ |
| :--- | :--- | :--- |
| `vine.toml` のサーバー、ドメイン、MOTD、レート制限 | `/vine reload` を実行 | いいえ |
| `vine.toml` の `bind_address` | Vine を再起動 | はい |
| nginx の設定 | `sudo nginx -t` の後に `sudo systemctl reload nginx` | いいえ |

nginx を何度もリロードすると、プレイヤーが接続したままの間に古い nginx ワーカーが生き残ることがあります。最終的にそれらをクリーンアップするために、`nginx.conf` の最上位にこれを記述してください:

```nginx
worker_shutdown_timeout 10m;
```

## 守らなければならないルール

1. **PROXY protocol は両側で一致させる必要があります。** nginx の `proxy_protocol on;` と Vine の `proxy_protocol = true`、または両方ともオフにしてください。片側だけが使用している場合、すべてのプレイヤーが接続できなくなります。
2. **Vine やバックエンドサーバーをインターネットに公開しないでください。** 127.0.0.1 またはプライベートアドレスにバインドし、ファイアウォールでは nginx が必要とするポートのみを許可してください。
3. **バックエンドは Vine のみを受け付ける必要があります。** プレイヤーがバックエンドに直接到達できる場合、ログイン確認を回避して任意の名前で参加できます。バックエンドでフォワーディング（シークレット付きの Velocity または Vine モード）を使用し、プライベートに保ってください。
4. **Minecraft に `http` ブロックを使用しないでください。** `stream` ブロックのみが動作します。
5. **ファイル制限を引き上げてください。** 各プレイヤーは nginx で 2 接続、Vine で 2 接続を使用します。上記のように `worker_rlimit_nofile` と `worker_connections` を維持し、systemd の場合は Vine に `LimitNOFILE=65535` を設定してください。そうしないと負荷時に "Too many open files" が発生します。
6. **リロード前に設定を確認してください。** 常に最初に `sudo nginx -t` を実行してください。壊れた設定は nginx がリロードしないことを意味します。
7. **すべてのマシンで時計を同期させてください**（NTP を使用）。Vine フォワーディングを使用する場合はタイムスタンプをチェックするためです。
8. **パブリックな Bedrock ポートを変更する場合は、Vine の Bedrock ポートも併せて変更してください。**

## トラブルシューティング

| 症状 | 考えられる原因 | 修正 |
| :--- | :--- | :--- |
| すべての参加が失敗し、Vine のログに "PROXY protocol error" | nginx が PROXY protocol を送信していないが、Vine が期待している | nginx の server ブロックに `proxy_protocol on;` を追加する |
| すべての参加が失敗し、Vine がデコードエラーやハンドシェイクタイムアウトをログに記録する | nginx が PROXY protocol を送信しているが、Vine が期待していない | `vine.toml` で `proxy_protocol = true` を設定し `/vine reload` を実行する |
| 混雑時にプレイヤーが "Connection throttled" になる、または切断される | Vine に nginx の IP しか見えていない | 両側で PROXY protocol を有効にする（ルール 1） |
| サーバーリストは機能するが参加がタイムアウトする | Vine がバックエンドに到達できない | `[servers]` のサーバーアドレスとバックエンドのファイアウォールを確認する |
| `nginx -t` が `stream` についてエラーを出す | stream モジュールがインストールされていない | ディストリビューションの nginx stream モジュールをインストールする |
| Bedrock プレイヤーは参加できないが Java は動作する | `external_ip` またはポートが間違っている、あるいは UDP が閉じている | Bedrock のセクションと `ufw allow 19132/udp` を確認する |
| ログに "Too many open files" | ファイル制限が低すぎる | ルール 5 を参照する |

## 関連ページ

- [Pumpkin バックエンドのプロキシ設定](../config/proxy)
- [Vine モダンフォワーディング](/developer/networking/proxy/vine)
