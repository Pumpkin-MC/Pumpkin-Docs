# Bukkit / Spigot / Paper から Pumpkin への移行

このガイドでは、サーバーを Bukkit、Spigot、または Paper から Pumpkin に移行する際のアーキテクチャおよび設定の違いについて説明します。

---

## 1. アーキテクチャの違い

| 項目 | Bukkit / Spigot / Paper | Pumpkin |
| :--- | :--- | :--- |
| **実行環境** | Java 仮想マシン (Java 17/21+ が必要) | ネイティブ実行ファイル (Rust コンパイル済み、Java 不要) |
| **起動コマンド** | `java [flags] -jar server.jar` | `./pumpkin` |
| **ティックループ** | 非同期ワーカーへのオフロードを伴うシングルスレッドのティックループ | CPU コア全体にわたるマルチスレッドのティック実行 |
| **プラグイン形式** | Bukkit API 向け Java バイトコード (`.jar`) | WebAssembly (`.wasm`)、または PatchBukkit 経由の `.jar` |
| **プラグイン言語** | Java, Kotlin, Scala | Rust, Java, Python, Kotlin, C#, Go, C, D, Zig, TypeScript |
| **設定ファイル** | `server.properties`, `paper.yml`, `spigot.yml` | `pumpkin.toml` (TOML 形式) |
| **メモリ管理** | JVM ガベージコレクション (GC) | OS ネイティブメモリ割り当て |

---

## 2. プラグインと拡張機能

### WebAssembly プラグイン
Pumpkin の主要なプラグイン形式は WebAssembly (`.wasm`) です:
- **分離性**: プラグインはサンドボックス化された WebAssembly ランタイム内で実行されます。
- **言語サポート**: プラグインは Rust、Java、Python、Go、C#、C、Kotlin、D、Zig、または TypeScript から WASM へコンパイルできます。
- **カスタムプラグイン**: 独自の Bukkit プラグインを Pumpkin に移植する場合は、[開発者向け移行ガイド](../plugin-dev/migrating-from-bukkit/index)を参照してください。

### Bukkit プラグインの互換性: PatchBukkit {#bukkit-plugin-compatibility-patchbukkit}
既存の Bukkit/Spigot `.jar` プラグインに依存するサーバー向けに、**PatchBukkit** プロジェクトが互換レイヤーを提供しています:
- **アーキテクチャ**: PatchBukkit は Pumpkin 内に JVM を組み込み、Bukkit API の一部を再実装して、JNI および FFI を介して呼び出しを Pumpkin にブリッジします。
- **プラグインの配置**: 互換性のある `.jar` プラグインは `patchbukkit/patchbukkit-plugins/` に配置します。
- **状況と制限**: PatchBukkit は活発に開発中です。標準的な Bukkit API 呼び出しはサポートされていますが、内部の NMS (`net.minecraft.server`) クラス、CraftBukkit の内部実装、またはバイトコード操作に依存するプラグインは正常に動作しない場合があります。
- **Java の必要性**: PatchBukkit を実行するには、組み込み JVM を実行するためにホストシステムに Java ランタイム (JRE/JDK) がインストールされている必要があります。

---

## 3. 設定とプロパティ

Pumpkin では `server.properties` や YAML の代わりに TOML 設定ファイルを使用します:

| Paper / Spigot (`server.properties`) | Pumpkin (`pumpkin.toml`) |
| :--- | :--- |
| `server-port=25565` | `server_address = "0.0.0.0:25565"` |
| `motd=...` | `motd = "A Pumpkin Server"` |
| `max-players=20` | `max_players = 20` |
| `online-mode=true` | `online_mode = true` |
| `view-distance=10` | `view_distance = 10` |
| `simulation-distance=8` | `simulation_distance = 8` |

---

## 4. ワールドとデータストレージ {#world-data-storage}

- **形式の互換性**: Pumpkin は標準的な Anvil チャンク形式（`.mca` ファイル）を読み込みます。
- **ディレクトリ配置**: 既存の Paper/Spigot のインストールからワールドフォルダをコピーする際は、ディメンションディレクトリ（`world`、`world_nether`、`world_the_end`）が Pumpkin の想定する配置と一致していることを確認してください。
- **サポートされるワールドバージョン**: Pumpkin は Minecraft 1.21.9 から現在の対象リリース (26.4) までに保存されたワールドを受け付けます。この範囲より古い、または新しいワールドは起動時に拒否されます。
  - **自動アップグレード**: サポートされている古いデータバージョン（現在は 26.3）の `.pump` チャンクを含むワールドの場合、Pumpkin は起動時にバックアップして変換、バックアップなしで変換、またはキャンセルのいずれかを尋ねます。[起動オプションとワールド変換](./startup-options#automatic-world-upgrade)を参照してください。
  - **古いワールドのアップグレード**: サポート対象範囲外のワールドは、先に公式の Minecraft クライアント（**シングルプレイ** → **編集** → **ワールドを最適化**）でアップグレードするか、対象バージョンに一致するバニラサーバーで一度実行してください。
  - **チャンク形式の変換**: `--convert-world <format>` を使用して、`pump`、`anvil`、`linear` のリージョンファイル間で変換できます。[起動オプションとワールド変換](./startup-options#command-line-options)を参照してください。
  - **データパック**: `world/datapacks` にあるすべてのデータパックが、対象リリースで要求されるパック形式に更新されていることを確認してください。

---

## 5. 起動と JVM フラグ

### Java のインストールは不要
純粋な Pumpkin は自己完結型のネイティブ実行ファイルです。サーバーを実行するために、システム上やコンテナ内に Java ランタイム (JRE/JDK) をインストールする必要はありません。

### 起動コマンドの比較
Paper や Spigot サーバーでは通常、ヒープ割り当てやガベージコレクション設定を含む JVM 起動スクリプト（Aikar's Flags など）を使用します:

:::code-group

```bash [Paper (JVM)]
# Common Paper startup command with Aikar's Flags:
java -Xms10G -Xmx10G \
  -XX:+UseG1GC \
  -XX:+ParallelRefProcEnabled \
  -XX:MaxGCPauseMillis=200 \
  -XX:+UnlockExperimentalVMOptions \
  -XX:+DisableExplicitGC \
  -XX:+AlwaysPreTouch \
  -XX:G1NewSizePercent=30 \
  -XX:G1MaxNewSizePercent=40 \
  -XX:G1HeapRegionSize=8M \
  -XX:G1ReservePercent=20 \
  -XX:G1HeapWastePercent=5 \
  -XX:G1MixedGCCountTarget=4 \
  -XX:InitiatingHeapOccupancyPercent=15 \
  -XX:G1MixedGCLiveThresholdPercent=90 \
  -XX:G1RSetUpdatingPauseTimePercent=5 \
  -XX:SurvivorRatio=32 \
  -XX:+PerfDisableSharedMem \
  -XX:MaxTenuringThreshold=1 \
  -Dusing.aikars.flags=https://mcflags.emc.gs \
  -Daikars.new.flags=true \
  -jar paper.jar --nogui
```

```bash [Pumpkin (Native)]
# Linux / macOS:
./pumpkin

# Windows:
./pumpkin.exe

# Docker:
docker run -p 25565:25565 -v ./data:/data pumpkinmc/pumpkin:latest
```

:::

### メモリモデルの違い
- **ガベージコレクターなし**: Pumpkin は Rust で記述されており、コンパイル時の決定論的なメモリ管理 (RAII) を使用します。ランタイムガベージコレクターも GC 一時停止の調整もありません。
- **固定ヒープ割り当てなし**: `-Xms` や `-Xmx` のようなフラグはネイティブバイナリには存在しません。メモリはチャンクやエンティティのロード中に OS から動的に割り当てられ、アンロード時に解放されます。
- **JVM フラグは適用されない**: ガベージコレクション戦略、世代サイズ、JVM 内部を調整するフラグは不要です。認識されない起動引数は警告を付けて無視されます。

---

## 管理者チェックリスト

1. [ ] 既存のサーバーデータとワールドファイルをバックアップし、ワールドとデータパックが対象バージョンと互換性があることを確認する（必要に応じてクライアントでワールドをアップグレードする）。
2. [ ] `server.properties` の設定を `pumpkin.toml` にマップする。
3. [ ] 必要なプラグインを特定し、WebAssembly (`.wasm`) の代替を確認するか、[PatchBukkit](#bukkit-plugin-compatibility-patchbukkit) でテストする。
4. [ ] プロキシネットワークを使用する場合は、`pumpkin.toml` でプロキシ設定 (`Velocity` / `BungeeCord`) を構成する。
5. [ ] 起動スクリプトを更新し、JVM 引数なしで `./pumpkin` を直接起動するようにする。
6. [ ] サーバーを起動し、接続性とログを確認する。
