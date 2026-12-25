# Pumpkin を systemd サービスとして実行する

Linux サーバーでは通常、Pumpkin を起動時に自動で開始し、クラッシュしたら再起動し、ログアウト後も実行し続けるようにしたいものです。systemd を使用するディストリビューション（Debian、Ubuntu、Fedora、Arch、openSUSE など大部分）では、*ユニットファイル* がそのすべてを担います。このページでは、Pumpkin サーバー向けの最小限で強化されたユニットを順を追って説明します。

::: tip NixOS
NixOS ユーザーはユニットを手で書く必要はありません。[クイックスタート](../#nixos-module)ページで説明されている `services.pumpkin-mc` モジュールが、Pumpkin をすでに systemd サービスとして実行します。
:::

## 1. ユーザーとディレクトリを作成する

Pumpkin は作業ディレクトリ内の `pumpkin.toml`、`world/`、`plugins/`、`latest.log` を読み書きするため、専用のディレクトリとそれを所有するシステムユーザーを用意します:

```bash
sudo useradd --system --user-group --home-dir /opt/pumpkin --shell /usr/sbin/nologin pumpkin
sudo mkdir -p /opt/pumpkin
sudo chown pumpkin:pumpkin /opt/pumpkin
```

## 2. バイナリをインストールする

[ダウンロードページ](https://pumpkinmc.org/download)からアーキテクチャに合った Linux バイナリをダウンロードするか、[ソースからビルドする](../#build-from-source-rust)の説明に従って自分でビルドし、ディレクトリに配置して実行権限を付与します:

```bash
sudo mv pumpkin /opt/pumpkin/pumpkin
sudo chown pumpkin:pumpkin /opt/pumpkin/pumpkin
sudo chmod 755 /opt/pumpkin/pumpkin
```

## 3. 対話型コンソールを無効にする

systemd はターミナルなしでサーバーを実行します。コンソールコマンドは利用可能なままにし、`pumpkin.toml` で TTY の行編集を無効にします（このファイルは初回起動時に生成されます。事前に作成しておくこともできます）:

```toml
[commands]
use_console = true
use_tty = false

[logging]
enabled = true
color = false # journald stores the raw text; ANSI codes would only add noise
```

## 4. ユニットファイルを書く

`/etc/systemd/system/pumpkin.service` を作成します:

```ini
[Unit]
Description=Pumpkin Minecraft server
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=pumpkin
Group=pumpkin
WorkingDirectory=/opt/pumpkin
ExecStart=/opt/pumpkin/pumpkin

# Pumpkin saves the world and shuts down cleanly on SIGTERM.
KillSignal=SIGTERM
TimeoutStopSec=90

# Restart on crashes, but not after a clean `stop` from the console.
Restart=on-failure
RestartSec=5

# Optional: the server has no fixed heap like the JVM, so cap it here.
# MemoryMax=4G

# Hardening. Pumpkin only needs to write inside its own directory.
NoNewPrivileges=true
ProtectSystem=strict
ProtectHome=true
PrivateTmp=true
PrivateDevices=true
ProtectKernelTunables=true
ProtectKernelModules=true
ProtectControlGroups=true
RestrictSUIDSGID=true
ReadWritePaths=/opt/pumpkin

[Install]
WantedBy=multi-user.target
```

重要な行の役割:

| 行 | 理由 |
| :--- | :--- |
| `WorkingDirectory=/opt/pumpkin` | Pumpkin はカレントディレクトリ内の `pumpkin.toml`、`world/`、`plugins/` を探します。 |
| `KillSignal=SIGTERM` / `TimeoutStopSec=90` | `systemctl stop` は `SIGTERM` を送信し、Pumpkin は保存して終了します。タイムアウトにより、systemd が `SIGKILL` する前に大きなワールドを保存する時間が得られます。 |
| `Restart=on-failure` | クラッシュすると 5 秒後にサーバーが再起動します。クリーンな終了（例えば `stop` コマンド）の場合は再起動しません。`stop` の後でも再起動したい場合は `Restart=always` を使用してください。 |
| `ProtectSystem=strict` + `ReadWritePaths=` | サーバーディレクトリを除き、サービスにとってファイルシステム全体が読み取り専用になります。 |
| `MemoryMax=` | Pumpkin はメモリを動的に割り当てるため `-Xmx` はありません。厳密な上限が必要な場合はここで設定してください。 |

::: warning プラグインの権限確認プロンプト
`[plugins]` の下で `ask_permission_confirmation = true` の場合、新しいケイパビリティを要求するプラグインはコンソールでの回答を待ちますが、systemd の下ではコンソールを利用できません。`allowed_permissions` でケイパビリティを事前に承認するか、`pumpkin.toml` で `ask_permission_confirmation = false` を設定してください（[プラグイン設定](../config/plugins)を参照）。
:::

## 5. 有効化して起動する

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now pumpkin.service
```

起動したことを確認します（準備完了行は `Server is now running` です）:

```bash
systemctl status pumpkin.service
journalctl -u pumpkin.service -f
```

## 日常的なコマンド

| タスク | コマンド |
| :--- | :--- |
| 起動 / 停止 / 再起動 | `sudo systemctl start pumpkin`, `sudo systemctl stop pumpkin`, `sudo systemctl restart pumpkin` |
| 起動時の自動開始（有効 / 無効） | `sudo systemctl enable pumpkin` / `sudo systemctl disable pumpkin` |
| ログを追う | `journalctl -u pumpkin -f` |
| 前回の起動以降のログ | `journalctl -u pumpkin -b` |
| 変更したユニットファイルを反映する | `sudo systemctl daemon-reload && sudo systemctl restart pumpkin` |

## コンソールコマンドを送信する

このサービスには接続されたターミナルがないため、サーバーコンソールに直接入力することはできません。2 つの選択肢があります:

- **管理プロトコル（推奨）:** `pumpkin.toml` で `[networking.management]` を有効にし、WebSocket の [MSMP](../config/management) インターフェースを使用します。別のマシンからコマンドを実行することもできます。
- **stdin 用の名前付きパイプ:** どうしても stdin を使う必要がある場合は、FIFO をユニットの外で作成してください。systemd は `ExecStartPre=` を実行する前に `StandardInput=` を開くため、新規インストールではユニット内からパイプを作成するのは手遅れになります。代わりに `systemd-tmpfiles` に作成させてください — `/etc/tmpfiles.d/pumpkin.conf` に以下を記述します:

  ```
  p /opt/pumpkin/console.fifo 0600 pumpkin pumpkin -
  ```

  一度 `sudo systemd-tmpfiles --create` で適用してから、`[Service]` セクションに `StandardInput=file:/opt/pumpkin/console.fifo` を追加します。コマンドは `echo "say hello" > /opt/pumpkin/console.fifo` で送信できます。これは MSMP より壊れやすく、サーバーの停止には必要ありません（`systemctl stop` がすでに `SIGTERM` を通じて処理します）。

## 1 台のマシンで複数のサーバーを動かす

`WorkingDirectory=/opt/pumpkin/%i` と `ExecStart=/opt/pumpkin/pumpkin`（またはディレクトリごとに 1 つのバイナリ）を持つ `pumpkin@.service` という[テンプレートユニット](https://www.freedesktop.org/software/systemd/man/latest/systemd.unit.html#Description)を使用し、`systemctl enable --now pumpkin@survival pumpkin@creative` を実行します。各インスタンスは独自の `pumpkin.toml` を保持するため、それぞれに独自のリッスンポートを割り当ててください: Java クライアント向けの `networking.java.address`（デフォルト `0.0.0.0:25565`）、および Bedrock と NetherNet がデフォルトで有効なため、追加のインスタンスごとに `networking.bedrock.enabled = false` または別個の `networking.bedrock.nethernet.address`（デフォルト `0.0.0.0:19132`）を設定してください。
