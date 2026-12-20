# サーバーホスター向けガイド

このガイドでは、Minecraft ホスティングプロバイダーおよびゲームパネルのメンテナー（Pterodactyl、Pelican、PufferPanel、Crafty、およびカスタムコンテナプラットフォーム）が Pumpkin サーバーを統合して実行するために必要なすべてを説明します。

---

## 1. セットアップとファイルレイアウトの違い（Java サーバー vs. Pumpkin）

Vanilla、Spigot、または Paper からテンプレートを移行するホスティングパネルは、以下のセットアップの違いを考慮する必要があります:

| 機能 | Vanilla / Paper / Spigot | Pumpkin |
| :--- | :--- | :--- |
| **EULA チェック (`eula.txt`)** | 起動前に `eula.txt` で `eula=true` が必要 | **不要**（GPL ライセンスの実装。初回実行ですぐに起動） |
| **設定ファイル** | `server.properties`、`spigot.yml`、`config/paper-global.yml` | 作業ディレクトリ内の単一の `pumpkin.toml`（初回起動時に自動生成） |
| **サーバーアイコン** | `server-icon.png` | `icon.png`（または `pumpkin.toml` の `favicon_path` でカスタムパスを指定） |
| **ログファイルのパス** | `logs/latest.log` | ルートディレクトリの `latest.log`（`[logging] file` で設定可能） |
| **デフォルトのチャンク形式** | バニラ Anvil (`.mca`) | ネイティブの `.pump` 形式（`[world.chunk] type = "pump"`、または `"anvil"` / `"linear"`） |
| **プラグイン形式とディレクトリ** | `plugins/` 内の `.jar` ファイル | `plugins/` 内の `.wasm` WebAssembly コンポーネント（オプションの PatchBukkit 経由で `.jar` も可） |
| **プラグインマーケットプレイス** | Hangar / Modrinth / SpigotMC | [Pumpkin Marketplace](https://market.pumpkinmc.org)（Ed25519 署名検証を内蔵） |
| **リモート管理** | 従来の TCP RCON / MSMP | WebSocket の [MSMP](../config/management) のみ（`[networking.management]`。従来の TCP RCON は非対応） |

### ワールド形式とサーバーソフトウェアの切り替え
デフォルトでは、Pumpkin はチャンクをネイティブの `.pump` 形式（`[world.chunk] type = "pump"`）で保存します。パネルが**ワールドインポーター/エクスポーター**を提供している場合、またはユーザーが同じワールドフォルダで Paper/Vanilla と Pumpkin を切り替えられるようにする場合は、`pumpkin.toml` でチャンク形式を `"anvil"` に設定して、標準的な `.mca` リージョンファイルが使用されるようにしてください:

```toml
[world.chunk]
type = "anvil"
```

### Bedrock の ID キーを永続化する
Bedrock / NetherNet が有効な場合、Pumpkin はクライアントの Trust On First Use (TOFU) 認証のために `nethernet-key.der`（`[networking.bedrock.nethernet] identity_key` で設定）を生成します。コンテナの再構築をまたいで既存の Bedrock クライアントが拒否されないよう、このファイルがサーバーのデータボリュームに永続化されることを確認してください。

---

## 2. ランタイムとバイナリ配布

### JVM は不要
Pumpkin は Rust でコンパイルされたスタンドアロンのネイティブ実行ファイルです（Linux/macOS では `pumpkin`、Windows では `pumpkin.exe`）:
- **最小限のベースイメージ**: ユーザーがオプションの [PatchBukkit](./migrating-from-bukkit#bukkit-plugin-compatibility-patchbukkit) 互換レイヤーを明示的にインストールしない限り、コンテナ内に Java Runtime Environment (JRE/JDK) は必要ありません。最小限の Linux イメージ（`debian:bookworm-slim` や `ghcr.io/pumpkin-mc/pumpkin:master` など）がそのまま動作します。
- **ビルド済みバイナリ**: `x86_64` と `aarch64`（Linux、Windows、macOS）向けの公式バイナリは [GitHub Releases](https://github.com/Pumpkin-MC/Pumpkin/releases) と [ダウンロードページ](https://pumpkinmc.org/download)で公開されています。
- **直接起動**: サーバーの作業ディレクトリで `./pumpkin` を直接実行します。JVM フラグ（`-Xms`、`-Xmx`、`-XX:+UseG1GC`、`-jar`、`--nogui`）は不要です。認識されない引数は警告を付けて無視されます。サポートされる起動フラグについては[起動オプションとワールド変換](./startup-options)を参照してください。

---

## 3. プロセスライフサイクルとコンソール統合

| ライフサイクルフック | 期待される動作 / 値 |
| :--- | :--- |
| **作業ディレクトリ** | `cwd` 内の `pumpkin.toml`、`world/`、`plugins/`、`latest.log` を読み書きします。 |
| **初回起動時の設定** | 存在しない場合はデフォルトの `pumpkin.toml` を自動生成します。 |
| **起動準備完了ログ** | `Server is now running` |
| **正常なシャットダウン** | `stdin` に `stop\n` を書き込むか、`SIGINT` / `SIGTERM` を送信します。 |
| **診断コマンド** | `tps` と `tick query`（TPS、MSPT、および P50/P95/P99 のティックパーセンタイルを報告します）。 |

### 非対話型コンソール（`stdin` / `stdout` パイプ）
完全な疑似端末 (PTY) ではなく標準パイプでサーバープロセスに接続するパネルでは、`pumpkin.toml` でコンソールコマンドの実行を有効にしたまま、対話型の `rustyline` による TTY 行編集を無効にしてください:

```toml
[commands]
use_console = true
use_tty = false

[logging]
enabled = true
color = true # Set to false if your panel log viewer does not support ANSI escape codes
```

### 環境変数
- **`RUST_LOG`**: `pumpkin.toml` を変更せずに `[logging] level` を上書きします（例: `RUST_LOG=debug` や `RUST_LOG=info`）。
- **`RAYON_NUM_THREADS`**: Pumpkin の Rayon 並列計算プールが生成するワーカースレッド数を上書きします（`/proc/cpuinfo` がホストの全コアを公開する共有コンテナ環境で有用です）。

### 無人環境でのプラグイン権限プロンプト
デフォルトでは、`[plugins]` の下の `ask_permission_confirmation = true` により、WebAssembly プラグインが未承認のケイパビリティを要求するとサーバーコンソールでプロンプトが表示されます。ヘッドレスなホスティング環境では、起動中にユーザーが Web コンソール経由で入力できるようにするか、`pumpkin.toml` で `ask_permission_confirmation` と `allowed_permissions` を設定できるようにしてください（[プラグイン設定](../config/plugins)を参照）。

---

## 4. ポート割り当て、プロキシ、アウトバウンドネットワーク

`server.properties` の代わりに、Pumpkin はすべてのリスナーとプロキシモードを `pumpkin.toml` で設定します。

> [!IMPORTANT]
> **単一ポートの共有ノード:** Pumpkin はデフォルトで、Java Edition (`25565`) と NetherNet 経由の Bedrock Edition (`19132`) の**両方**を有効にします。コンテナに 1 つのポートしか割り当てられない共有ノードでは、パネルが `[networking.bedrock.nethernet]` 用にセカンダリポートを割り当てるか、`[networking.bedrock] enabled = false` を設定しない限り、複数のインスタンスがポート `19132` で衝突します。

```toml
[networking.java]
enabled = true
address = "0.0.0.0:25565"
max_players = 1000

[networking.bedrock]
enabled = true # Set to false if no Bedrock port is allocated

[networking.bedrock.nethernet]
enabled = true
address = "0.0.0.0:19132"
external_ip = "" # Optional: set to the node's public IP when running behind NAT

[networking.query]
enabled = false
address = "0.0.0.0:25565"

[networking.management]
enabled = false
address = "127.0.0.1:25585"
secret = ""
```

### ステータス監視とリモート管理（従来の RCON なし）
- **従来の TCP RCON なし**: 従来の TCP RCON は Pumpkin でサポートされていません。パネルは `stdin` 経由でコマンドを送信するか、`[networking.management]` の下で WebSocket ベースの [Minecraft Server Management Protocol (MSMP)](../config/management) を使用する必要があります。
- **サーバーリスト Ping と Query**: 標準の TCP ステータス Ping は Java のアドレスで動作し、UDP の [GameSpy4 Query](../config/query) は `[networking.query]` の下で有効にできます。

### プロキシネットワーク（Velocity、BungeeCord、Vine）
パネルがプロキシのセットアップ（Velocity のモダンフォワーディング、BungeeCord/BungeeGuard、Vine など）を自動化する場合、すべてのプロキシ設定は個別の `spigot.yml` や `paper-global.yml` ではなく、`pumpkin.toml` の `[networking.proxy]` の下にあります（[プロキシの設定](../config/proxy)を参照）。

### アウトバウンドの HTTPS エンドポイント
コンテナのファイアウォールルールが、以下へのアウトバウンド HTTPS (`443`) を許可していることを確認してください:
- **Mojang / Xbox Live 認証**: オンラインモードのセッションとテクスチャ検証用。
- **Pumpkin Marketplace (`https://market.pumpkinmc.org`)**: 署名付きマーケットプレイス WASM プラグインを検証する起動時に使用されます（`[plugins] verify_signatures = true`）。
- **Pumpkin アップデートチェッカー (`https://api.github.com`)**: `[update_checker] enabled = true` のときに起動時に問い合わせます（[アップデートチェッカーの設定](../config/update-checker)を参照）。
- **Pumpkin テレメトリ (`https://telemetry.pumpkinmc.org`)**: オプションの匿名ハートビートを受信します（`[telemetry] enabled = true`、[テレメトリの設定](../config/telemetry)を参照）。これがデフォルトのホストです。アップグレード後は `pumpkin.toml` の `telemetry.endpoint` を確認してください。それがまだ Marketplace を指している場合は、設定されたホストを許可するか、エンドポイントを `https://telemetry.pumpkinmc.org/v1/heartbeat` に更新してください。

---

## 5. リソース制限とサイジング

- **メモリの強制**: ネイティブの Rust バイナリは固定の JVM ヒープ（`-Xms` / `-Xmx`）なしで OS メモリを動的に割り当て・解放するため、メモリ上限はコンテナまたは OS レベルで強制してください（Docker の `--memory`、`cgroup` の制限、systemd の `MemoryMax`）。プラグインごとの WASM メモリも `[plugins]` の下の `max_memory_mb` で制限できます。
- **CPU とスレッド**: Pumpkin は非同期のネットワーク I/O に Tokio を、並列のチャンク生成、ライティング、エンティティのティックに Rayon を使用します。共有ホスト上でのマルチコア利用を制御するには、標準的なコンテナの CPU 制約（`--cpus`、`cpuset-cpus`、または `RAYON_NUM_THREADS`）を使用してください。
- **ベースラインフットプリント**: Pumpkin は約 10 ms で起動し、約 60 MiB の RAM でアイドルし、1.5–2 GiB の RAM で数百人の同時プレイヤーを処理します（Tier ごとの CPU とメモリのプロファイルについては[ベンチマーク](../about/benchmarks)を参照してください）。

---

## 6. Pterodactyl / Pelican Egg リファレンス

Pumpkin 用の Pterodactyl または Pelican の egg を作成する場合は、以下の設定パーサーとプロセス設定を使用してください:

:::code-group

```json [Process Configuration]
{
  "startup": {
    "done": "Server is now running"
  },
  "stop": "stop",
  "configs": {
    "pumpkin.toml": {
      "parser": "file",
      "find": {
        "[networking.java]": "[networking.java]\nenabled = true\naddress = \"0.0.0.0:{{server.build.default.port}}\"",
        "use_tty = true": "use_tty = false"
      }
    }
  }
}
```

:::
