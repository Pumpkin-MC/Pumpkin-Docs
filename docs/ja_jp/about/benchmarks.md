# ベンチマーク

ここでは、一般的な Minecraft サーバーソフトウェア（**Paper** と **Folia**）を、**Minecraft Java Edition 26.3（プロトコル 777）** 上で **Pumpkin** と比較しています。

> [!CAUTION]
> **機能の完全性に関する注意:** Pumpkin は地形生成、ライティング、チャンクロード、Mob のスポーン、AI ゴール、エンティティ物理を実装していますが、バニラのすべてのメカニクスをまだ実装しているわけではありません。欠落しているメカニクスにより、成熟したバニラのフォークと比べてベースラインのオーバーヘッドが小さくなる可能性があります。

::: tip 概要
- **コールドスタートとシャットダウン:** Pumpkin は **`9.6 ms – 12.9 ms`** で起動して TCP 接続を受け付け（Paper と Folia では **`3,707 ms – 4,905 ms`**）、**`41 ms – 71 ms`** でクリーンにシャットダウンします（Paper と Folia では **`1.2 s – 2.8 s`**）。
- **メモリフットプリント:** Pumpkin のアイドル時は **`60.0 MiB` RAM** で、**400 – 700 人の同時プレイヤーを `1.38 GiB – 1.74 GiB` RAM** で処理します。対して、動的な `-Xms512M` の JVM ヒープでは **`2.4 GiB – 4.4 GiB` RAM**、Paper と Folia で 10 GiB の Aikar's Flags を使用した場合は **`10.8 GiB – 11.7 GiB` RAM** です。
- **CPU とティックの効率:** 共有リージョンで 50 – 300 人のプレイヤーがいる場合、Pumpkin はプロセス全体の CPU 使用率が Paper と Folia より **2 倍 – 4 倍少なく**、MSPT は **2 倍 – 5 倍低く**保ちます。**20.0 TPS** で **2 vCPU で `250` 人**、**8 vCPU で `700+` 人**を持続します。
- **マルチリージョン容量:** 8,192 ブロック間隔で配置された 8 リージョンにまたがる場合、Pumpkin は単一のグローバルワールドティックを維持しつつ、**20.0 TPS で 600 人の同時プレイヤー（`2.05 GiB` RAM）**を持続します。Paper では **100 人**です。
:::

## 仕様

### 技術情報

#### ソフトウェア

- ディストリビューション: Manjaro Linux
- アーキテクチャ: x86_64 (64-bit)
- カーネルバージョン: 7.2.15-1-MANJARO

#### ハードウェア

- マザーボード: MAG B650 TOMAHAWK WIFI
- CPU: AMD Ryzen 9 9950X 16-Core
- RAM: Corsair 2x16GB DDR5 6000Mhz
- ストレージ: Samsung 990 PRO 1TB PCIe 4.0 M.2 SSD
- 冷却: be quiet Dark Rock Elite

#### Rust

- ツールチェーン: stable-x86_64-unknown-linux-gnu (1.99.1)
- Rust コンパイラ: rustc 1.99.1 (58cf8f9c3 2026-10-13)

#### Java

- JDK バージョン: OpenJDK 27.0.1.0.3 64-Bit 2026-10-24
- JRE バージョン: OpenJDK Runtime Environment (build 27.0.1.0.3)
- ベンダー: Arch Linux

#### ゲーム

- Minecraft バージョン: 26.3
- ワールドシード: `42`（通常のオーバーワールド地形）
- 描画距離: 8
- シミュレーション距離: 8
- オンラインモード: false

<sub><sup>非プレミアムアカウントでのテストを容易にするため、オンラインモードは無効にしました。</sup></sub>

### テスト対象ビルドとアクティブなワークロード

- **Pumpkin:** `0.2.1+26.3`（[コミット `bc494ec66`](https://github.com/Pumpkin-MC/Pumpkin/commit/bc494ec664abcf2244bb01897365fef50a05e966)、`--release` でコンパイル）
- **Paper:** [26.3 build 244](https://papermc.io/downloads/paper)
- **Folia:** [26.3 build 6](https://papermc.io/downloads/folia)（Tier 3 では `threaded-regions.threads: 8`）
- **テスト中のアクティブなメカニクス:** 通常のオーバーワールド地形（`seed = 42`、測定前にディスク上で事前ウォームアップして初回のチャンク生成が定常状態のティック測定に影響しないようにしています）、自然な Mob スポーンと Mob AI ゴール、エンティティのバウンディングボックス衝突、チャンクロード（`view-distance = 8`）、パケット圧縮（`threshold = 256`）、および接続しているすべてのボットからの継続的な **20 Hz** のプレイヤー移動（`SetPlayerPositionAndRotation` + `SwingArm`）。
- **ハードウェア分離:** テスト対象サーバーは `taskset -c` により **CCD0** の物理コアに固定されます（Tier 1 は `0,16`、Tier 2 は `0-3,16-19`、Tier 3 は `0-7,16-23`）。一方、8 つのクライアントボットワーカープロセスは **CCD1**（`8-15,24-31`）に厳密に固定されます。
- **JVM ヒープ設定:** Paper と Folia は、[PaperMC 公式の Aikar's Flags](https://docs.papermc.io/paper/aikars-flags/)（`-Xms10G -Xmx10G -XX:+UseG1GC -XX:+AlwaysPreTouch`）を使用した場合と、動的ヒープ（`-XX:+AlwaysPreTouch` なしの `-Xms512M -Xmx10G`）を使用した場合の両方でテストされ、固定されていないメモリ使用量を測定しています。

### 計算方法とデータセット

以下の表のすべての値は、次の定義と式を用いてベンチマークハーネス（<a href="/benchmarks/benchmark_suite.py" target="_blank"><code>benchmark_suite.py</code></a>、生の出力は <a href="/benchmarks/results_full_tiers.json" target="_blank"><code>results_full_tiers.json</code></a> と <a href="/benchmarks/extra_metrics.json" target="_blank"><code>extra_metrics.json</code></a>）により自動収集されます:

- **コールドスタート起動時間 (`ms`):**
  `subprocess.Popen` から、サーバーが準備完了行（Pumpkin では `"Server is now running"`、Paper と Folia では `"Done ("`）を出力**し、かつ** TCP クライアントが `127.0.0.1:25566` で 3 ウェイハンドシェイク（`connect()`）を完了するまでの、単調な実時間（`time.perf_counter()`）。**3 回連続のコールド実行の中央値**として報告します（`boot_ms = median((t_tcp_ready - t_spawn) * 1000)`）。
- **シャットダウン時間 (`ms`):**
  `stop\n` をサーバーの `stdin` パイプに書き込んでから、`proc.poll() is not None`（OS プロセス終了）までの単調な実時間（`time.perf_counter()`）。
- **ティック時間（`MSPT`、`P50`、`P95`、`P99`。単位 `ms`）と `TPS`:**
  各ボットステップ（`50`、`100`、`150`、...）で、すべてのボットが完全なログインとスポーンのシーケンス（`Handshake` -> `LoginStart` -> `ClientInformation` -> `FinishConfiguration` -> `SynchronizePlayerPosition` -> `AcceptTeleportation` -> `PlayerLoaded`）を完了した後、ハーネスは定常状態の安定化のために **`8.0 seconds`（`160` ティック）** 待ってから、`stdin` 経由で `tick query` と `tps` を送信します:
  - **Pumpkin と Paper:** `MSPT`（`Average time per tick`）と `P50` / `P95` / `P99` パーセンタイルは、サーバー内蔵の 100 ティックのローリングサンプルウィンドウ（`Sample: 100`）から直接読み取られます。`MSPT <= 50.0 ms` のとき `TPS = 20.0`、`MSPT > 50.0 ms` のとき `TPS = min(reported_tps, 1000.0 / MSPT)` です。
  - **Folia:** Folia はグローバルワールドティックを廃止しており `/tick query` をサポートしないため、`TPS`（`Median Region TPS`）とリージョンごとの `MSPT` は Folia の `/tps` の `Server Health Report` から読み取られます。
- **メモリ使用量（`RSS` と `PSS`。単位 `MiB`）:**
  各ステップの `8.0 s` の安定化ウィンドウ後に、Linux カーネルの `/proc/<pid>/status`（KiB 単位の `VmRSS:`）と `/proc/<pid>/smaps_rollup`（KiB 単位の `Pss:`。共有ライブラリのページを比例配分します）からサンプリングします（`RSS_MiB = VmRSS_KiB / 1024.0`、`PSS_MiB = Pss_KiB / 1024.0`）。
- **プロセス CPU 使用率（割り当て vCPU に対する `%`）:**
  すべての接続ボットが 20 Hz でアクティブに移動している **`3.0 s` の定常ウィンドウ**で、`/proc/<pid>/stat` のフィールド 14（`utime`、ユーザー空間のクロックティック）と 15（`stime`、カーネル空間のクロックティック）を `SC_CLK_TCK = 100 Hz` でサンプリングし、`taskset -c` で固定された論理 CPU 数（`N_vcpu` は `{2, 8, 16}`）で正規化します:
  ```text
  CPU % = (((utime_1 + stime_1) - (utime_0 + stime_0)) / CLK_TCK) / ((t_1 - t_0) * N_vcpu) * 100
  ```
- **ボットの運動学とリージョンデータセット:**
  - **単一リージョン (Tier 1 & Tier 2):** すべてのボットは `seed = 42` のワールドスポーンにスポーンします。
  - **マルチリージョン (Tier 3):** ボットは `4 x 2` グリッド上で `8,192` ブロック（`512` チャンク）間隔の 8 リージョンに、`<uuid>.dat` の `Pos` NBT タグで事前に割り当てられます: `(0.5, 120.0, 0.5)`、`(8192.5, 120.0, 0.5)`、`(16384.5, 120.0, 0.5)`、`(24576.5, 120.0, 0.5)`、`(0.5, 120.0, 8192.5)`、`(8192.5, 120.0, 8192.5)`、`(16384.5, 120.0, 8192.5)`、`(24576.5, 120.0, 8192.5)`。
  - **20 Hz 移動ループ:** ボット `i` は `50 ms` ごとに角度を `angle += 0.06 rad` 進め（初期値 `angle_0 = (0.37 * i) % (2 * pi)`）、スポーン地点の周りの半径 `0.10 blocks` の円に沿って移動し、`TCP_NODELAY` を有効にして `SetPlayerPositionAndRotation`（`0x1F`）+ `SwingArm`（`0x0D`）を送信します。

::: details サーバー設定ファイルと再現可能なデータセット
- **生の JSON データセット（マルチ Tier の MSPT、P50/P95/P99、TPS、RSS/PSS）:** <a href="/benchmarks/results_full_tiers.json" target="_blank"><code>/benchmarks/results_full_tiers.json</code></a>
- **生の JSON データセット（プロセス CPU %、動的 `-Xms512M` ヒープの RSS、シャットダウン時間、バイナリサイズ）:** <a href="/benchmarks/extra_metrics.json" target="_blank"><code>/benchmarks/extra_metrics.json</code></a>
- **ベンチマークハーネススクリプト（Python 3 `asyncio` + `multiprocessing`）:** <a href="/benchmarks/benchmark_suite.py" target="_blank"><code>/benchmarks/benchmark_suite.py</code></a>

**Paper と Folia の `server.properties`:**
```ini
level-seed=42
view-distance=8
simulation-distance=8
online-mode=false
max-players=2000
spawn-protection=0
network-compression-threshold=256
enforce-secure-profile=false
pause-when-empty-seconds=-1
server-port=25566
```

**Paper と Folia の `config/paper-global.yml` と `bukkit.yml`:**
```yaml
# bukkit.yml
settings:
  connection-throttle: -1

# config/paper-global.yml
packet-limiter:
  all-packets:
    action: DROP
    interval: 7.0
    max-packet-rate: 999999.0
chunk-loading-advanced:
  auto-config-send-distance: true
  player-max-concurrent-chunk-generates: 0
  player-max-concurrent-chunk-loads: 0
```

**Pumpkin の `pumpkin.toml`（対応するフィールド）:**
```toml
seed = "42"
default_difficulty = "Normal"
default_gamemode = "Survival"
tps = 20.0
spawn_protection = 0

[networking.java]
enabled = true
address = "0.0.0.0:25566"
encryption = false
online_mode = false
max_players = 2000
view_distance = 8
simulation_distance = 8

[networking.java.compression]
enabled = true
threshold = 256
level = 6

[networking.java.packet_limiter]
enabled = false
```
:::

---

## 起動、シャットダウン、ベースラインフットプリント

| 指標 | Pumpkin 26.3 | Paper 26.3 | Folia 26.3 |
| :--- | :--- | :--- | :--- |
| **バイナリ / バンドラーサイズ** | `103.3 MiB`（スタンドアロンバイナリ） | `52.7 MiB`（jar + JVM ランタイム） | `53.0 MiB`（jar + JVM ランタイム） |
| **コールドスタート時間 (2 vCPU)** | **`12.9 ms`** | `4,650 ms` | `4,905 ms` |
| **コールドスタート時間 (8 vCPU)** | **`9.6 ms`** | `3,787 ms` | `3,707 ms` |
| **シャットダウン時間（`stop` から終了まで）** | **`41 ms – 71 ms`** | `1,169 ms – 1,962 ms` | `1,232 ms – 2,836 ms` |
| **アイドル CPU 使用率** | **`0.0%`** | `0.3% – 2.0%` | `0.1% – 0.3%` |
| **アイドルメモリ（`-Xms512M` 動的ヒープ）** | **`60.0 MiB`** | `1,589 – 2,457 MiB` | `1,614 – 1,859 MiB` |
| **アイドルメモリ（Aikar's `10G` 事前タッチ）** | **`60.0 MiB`** | `10,825 MiB` | `10,826 MiB` |

---

## Tier 1: シングルコア（`1 Physical Core / 2 vCPUs`、単一リージョン）

プレイヤーが共有リージョンに集まる 2 vCPU のインスタンスまたはコンテナスライスを表します。サーバーは `20.0 TPS` を維持するために MSPT を `50.0 ms` 未満に保つ必要があります。

### ティックパフォーマンス（`MSPT` と `TPS`）

| プレイヤー数 | Pumpkin 26.3 | Paper 26.3 (Aikar 10G) | Folia 26.3 (Aikar 10G) |
| :--- | :--- | :--- | :--- |
| **50** | **`2.31 ms`** (`20.0 TPS`) | `10.18 ms` (`20.0 TPS`) | `10.45 ms` (`20.0 TPS`) |
| **100** | **`3.95 ms`** (`20.0 TPS`) | `19.61 ms` (`20.0 TPS`) | `18.30 ms` (`20.0 TPS`) |
| **150** | **`7.62 ms`** (`20.0 TPS`) | `31.80 ms` (`20.0 TPS`) | `33.32 ms` (`20.0 TPS`) |
| **200** | **`12.71 ms`** (`20.0 TPS`) | `60.60 ms` (`16.5 TPS`) | `55.56 ms` (`18.0 TPS`) |
| **250** | **`8.96 ms`** (`20.0 TPS`) | *飽和 (< 15 TPS)* | *飽和 (< 16 TPS)* |
| **20 TPS 時の最大値** | **`250 players`** | `150 players` | `150 players` |

### CPU 使用率（割り当て 2 vCPU に対する `%`）

サーバープロセス全体（ティックスレッド、ネットワーク、JVM GC）について `/proc/<pid>/stat`（`utime + stime`）から測定:

| プレイヤー数 | Pumpkin 26.3 | Paper 26.3 | Folia 26.3 |
| :--- | :--- | :--- | :--- |
| **アイドル (0)** | **`0.0%`** | `2.0%` | `0.3%` |
| **50** | **`18.0%`** | `56.8%` | `32.8%` |
| **100** | **`12.3%`** | `43.1%` | `46.5%` |
| **150** | **`20.8%`** | `74.1%` | `78.2%` |
| **200** | **`35.8%`** | `87.2%` (`16.5 TPS`) | `91.4%` (`18.0 TPS`) |

### メモリ使用量（`RAM RSS`）

| プレイヤー数 | Pumpkin 26.3 | Paper 26.3 (`-Xms512M`) | Paper 26.3 (Aikar `10G`) | Folia 26.3 (`-Xms512M`) | Folia 26.3 (Aikar `10G`) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **アイドル (0)** | **`60 MiB`** | `1,589 MiB` | `10,829 MiB` | `1,614 MiB` | `10,860 MiB` |
| **50** | **`527 MiB`** | `3,516 MiB` (`15.9 TPS`) | `10,937 MiB` | `3,917 MiB` (`14.7 TPS`) | `11,005 MiB` |
| **100** | **`882 MiB`** | *飽和* | `11,012 MiB` | *飽和* | `11,048 MiB` |
| **150** | **`1,057 MiB`** | *飽和* | `11,095 MiB` | *飽和* | `11,110 MiB` |
| **200** | **`1,118 MiB`** | *飽和* | `11,180 MiB` | *飽和* | `11,165 MiB` |
| **250** | **`1,156 MiB`** | *飽和* | *飽和* | *飽和* | *飽和* |

<sub><sup>`-Xms10G -XX:+AlwaysPreTouch` なしの 2 vCPU では、G1GC のヒープ拡張と OS のページフォールトにより、Paper と Folia は 50 人で 16 TPS を下回りますが、それでも `3.5 – 3.9 GiB` の RSS を消費します。</sup></sub>

---

## Tier 2: クアッドコア（`4 Physical Cores / 8 vCPUs`、単一リージョン）

プレイヤーが同じリージョン内でやり取りする、サバイバルのスポーン地点、ハブ、ボスイベント、または PvP アリーナをホストする 4 コア / 8 スレッドのサーバーを表します。

### ティックパフォーマンス（`MSPT` と `TPS`）

| プレイヤー数 | Pumpkin 26.3 (`MSPT`) | Pumpkin 26.3 (`P99`) | Paper 26.3 (`MSPT`) | Folia 26.3 (`MSPT`) |
| :--- | :--- | :--- | :--- | :--- |
| **アイドル (0)** | **`0.04 ms`** (`20.0 TPS`) | **`0.1 ms`** | `0.20 ms` (`20.0 TPS`) | `0.00 ms` (`20.0 TPS`) |
| **50** | **`1.86 ms`** (`20.0 TPS`) | **`3.5 ms`** | `10.70 ms` (`20.0 TPS`) | `4.13 ms` (`20.0 TPS`) |
| **100** | **`3.02 ms`** (`20.0 TPS`) | **`4.5 ms`** | `12.00 ms` (`20.0 TPS`) | `6.74 ms` (`20.0 TPS`) |
| **150** | **`4.82 ms`** (`20.0 TPS`) | **`6.4 ms`** | `17.70 ms` (`20.0 TPS`) | `9.34 ms` (`20.0 TPS`) |
| **200** | **`7.00 ms`** (`20.0 TPS`) | **`9.7 ms`** | `24.60 ms` (`20.0 TPS`) | `16.29 ms` (`20.0 TPS`) |
| **250** | **`9.91 ms`** (`20.0 TPS`) | **`13.6 ms`** | `33.20 ms` (`20.0 TPS`) | `24.51 ms` (`20.0 TPS`) |
| **300** | **`13.17 ms`** (`20.0 TPS`) | **`19.7 ms`** | `41.80 ms` (`20.0 TPS`) | `30.93 ms` (`20.0 TPS`) |
| **400** | **`18.89 ms`** (`20.0 TPS`) | **`49.3 ms`** | *ウォッチドッグクラッシュ（60 秒フリーズ）* | `44.48 ms` (`19.2 TPS`) |
| **500 – 700** | **`9.57 – 23.28 ms`** (`20.0 TPS`) | **`71.9 – 91.8 ms`** | *クラッシュ* | *飽和 (< 20 TPS)* |
| **20 TPS 時の最大値** | **`700+ players`** | | `300 players` | `300 players` |

### CPU 使用率（割り当て 8 vCPU に対する `%`）

| プレイヤー数 | Pumpkin 26.3 | Paper 26.3 | Folia 26.3 |
| :--- | :--- | :--- | :--- |
| **アイドル (0)** | **`0.0%`** | `0.3%` | `0.1%` |
| **50** | **`1.9%`** | `7.8%` | `6.0%` |
| **100** | **`4.1%`** | `9.2%` | `7.4%` |
| **150** | **`6.8%`** | `16.0%` | `12.0%` |
| **200** | **`10.9%`** | `26.9%` | `19.9%` |
| **250** | **`15.8%`** | `38.9%` | `30.6%` |
| **300** | **`24.2%`** | `25.5%` *(メインスレッドが飽和)* | `44.8%` |
| **400** | **`32.6%`** (`20.0 TPS`) | *クラッシュ* | `57.4%` (`19.2 TPS`) |
| **500 – 700** | **`37.3% – 45.1%`** (`20.0 TPS`) | *クラッシュ* | *飽和* |

### メモリ使用量（`RAM RSS`）

| プレイヤー数 | Pumpkin 26.3 | Paper 26.3 (`-Xms512M`) | Paper 26.3 (Aikar `10G`) | Folia 26.3 (`-Xms512M`) | Folia 26.3 (Aikar `10G`) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **アイドル (0)** | **`60 MiB`** | `2,457 MiB` | `10,825 MiB` | `1,859 MiB` | `10,826 MiB` |
| **50** | **`584 MiB`** | `4,052 MiB` | `10,936 MiB` | `4,058 MiB` | `10,980 MiB` |
| **100** | **`771 MiB`** | `4,124 MiB` | `10,982 MiB` | `4,115 MiB` | `11,004 MiB` |
| **150** | **`895 MiB`** | `4,166 MiB` | `11,034 MiB` | `4,317 MiB` | `11,041 MiB` |
| **200** | **`1,053 MiB`** | `4,218 MiB` | `11,084 MiB` | `4,372 MiB` | `11,077 MiB` |
| **250** | **`1,087 MiB`** | `4,194 MiB` | `11,131 MiB` | `4,337 MiB` | `11,117 MiB` |
| **300** | **`1,146 MiB`** | `4,026 MiB` | `11,203 MiB` | `4,186 MiB` | `11,162 MiB` |
| **400** | **`1,416 MiB`** | *クラッシュ* | *クラッシュ* | `4,268 MiB` (`19.2 TPS`) | `11,276 MiB` (`19.2 TPS`) |
| **500 – 700** | **`1,575 – 1,782 MiB`** | *クラッシュ* | *クラッシュ* | *飽和* | *飽和* |

::: info 共有リージョンで Pumpkin が Paper と Folia の両方を上回る理由
プレイヤーが単一のリージョンに集まると、Folia はプレイヤーを別々のリージョンスレッドに分割できず（`Regions: 1`）、すべてのプレイヤーを単一のスレッドでティックする必要があります。Pumpkin はプレイヤー移動のブロードキャスト、パケットエンコード、エンティティトラッカーの更新、チャンクティック、および互いに素な **Entity Islands** を Rayon のワーカースレッド上で並列化しつつ、動的ヒープの Paper/Folia（`-Xms512M`）より **3.5 倍 – 7 倍少ない RAM**、Aikar's 10G 設定より **6 倍 – 9 倍少ない RAM** を使用します。
:::

---

## Tier 3: マルチリージョン分散（`8 Physical Cores / 16 vCPUs`、8,192 ブロック間隔の 8 リージョン）

このワークロードでは、プレイヤーは **`8,192` ブロック（`512` チャンク）間隔の 8 つの独立したリージョン**（合計 `~2,312` のアクティブなロード済みチャンク）に均等に分散されます。

### ティックパフォーマンス（`MSPT` と `TPS`）

| プレイヤー数（8 リージョン全体） | Pumpkin 26.3（統一ワールドティック） | Paper 26.3（統一ワールドティック） | Folia 26.3（8 つの独立したリージョンクロック） |
| :--- | :--- | :--- | :--- |
| **100** | **`9.56 ms`** (`20.0 TPS`) | `30.10 ms` (`20.0 TPS`) | `6.31 ms/region` (`19.9 TPS`) |
| **200** | **`11.78 ms`** (`20.0 TPS`) | `51.40 ms` (`19.5 TPS`) | `4.19 ms/region` (`20.0 TPS`) |
| **300** | **`16.54 ms`** (`20.0 TPS`) | *飽和 (< 20 TPS)* | `4.76 ms/region` (`20.0 TPS`) |
| **400** | **`23.97 ms`** (`20.0 TPS`) | *飽和 (< 20 TPS)* | `5.38 ms/region` (`20.0 TPS`) |
| **500** | **`34.86 ms`** (`20.0 TPS`) | *飽和 (< 20 TPS)* | `6.12 ms/region` (`20.0 TPS`) |
| **600** | **`42.79 ms`** (`20.0 TPS`) | *飽和 (< 20 TPS)* | `7.18 ms/region` (`20.0 TPS`) |
| **750 – 1,200** | *750 人で飽和（`52.6 ms`）* | *飽和 (< 20 TPS)* | `8.40 – 12.16 ms/region` (`20.0 TPS`) |
| **20 TPS 時の最大値** | **`600 players`**（統一ティック） | `100 players`（統一ティック） | `1,200+ players`（分割クロック） |

### CPU 使用率（割り当て 16 vCPU に対する `%`）

| プレイヤー数（8 リージョン全体） | Pumpkin 26.3 | Paper 26.3 | Folia 26.3 |
| :--- | :--- | :--- | :--- |
| **アイドル (0)** | **`0.0%`** | `0.1%` | `0.1%` |
| **100** | **`4.2%`** | `7.2%` | `4.8%` |
| **200** | **`6.1%`** | `9.6%` (`19.5 TPS`, シングルスレッド律速) | `3.7%` |
| **300** | **`11.0%`** | *飽和* | `5.4%` |
| **400** | **`23.0%`** | *飽和* | `6.8%` |
| **500** | **`39.8%`** | *飽和* | `8.6%` |
| **600** | **`46.0%`** | *飽和* | `11.8%` |
| **750 – 1,200** | *飽和* | *飽和* | `14.8% – 32.2%` |

### メモリ使用量（`RAM RSS`）

| プレイヤー数（8 リージョン全体） | Pumpkin 26.3 | Paper 26.3 (`-Xms512M`) | Paper 26.3 (Aikar `10G`) | Folia 26.3 (`-Xms512M`) | Folia 26.3 (Aikar `10G`) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **100** | **`1,186 MiB`** | `4,442 MiB` | `11,265 MiB` | `4,421 MiB` | `11,276 MiB` |
| **200** | **`1,445 MiB`** | `4,682 MiB` | `11,341 MiB` | `4,609 MiB` | `11,333 MiB` |
| **300** | **`1,750 MiB`** | *飽和* | *飽和* | `4,829 MiB` | `11,365 MiB` |
| **400** | **`1,900 MiB`** | *飽和* | *飽和* | `4,874 MiB` | `11,398 MiB` |
| **500** | **`2,011 MiB`** | *飽和* | *飽和* | `5,129 MiB` | `11,480 MiB` |
| **600** | **`2,097 MiB`** | *飽和* | *飽和* | `5,041 MiB` | `11,554 MiB` |
| **750 – 1,200** | *飽和* | *飽和* | *飽和* | `4,993 – 5,185 MiB` | `11,741 MiB` |

### 統一ワールドティック vs. 分割リージョンクロック

- **Pumpkin vs. Paper（統一ワールドティック、6 倍の容量）:**
  Pumpkin と Paper はどちらも、バニラ Minecraft の**統一されたグローバルワールドティック**を維持しているため、レッドストーン、コマンド、グローバルなゲームルール、プラグインはディメンション全体で一貫した単一のティック順序を観測します。8 つの遠く離れたリージョンが同時にアクティブな場合（`~2,312` チャンク）、Paper の単一メインスレッドは **100 人（MSPT `30.10 ms`）** で飽和し、200 人で 20 TPS を下回ります。Pumpkin は各ワールドティック内でチャンクティック、液体/ランダムティック、ブロックエンティティ、エンティティトラッカーの更新、および互いに素な **Entity Islands** を Rayon 上で並列化することで、**`2.05 GiB` RAM** で **20.0 TPS（MSPT `42.79 ms`）の 600 人**を持続します。
- **Folia が分散したワールドで異なるスケーリングをする理由:**
  Folia は**グローバルワールドティックを廃止**し、ディメンションを 8 つの非同期リージョンスレッドに分割（`Regions: 8`、ワールド全体の CPU 時間ではなくリージョンごとの MSPT を報告）することで、分散した `1,200+` 人のプレイヤーを処理します。これはプレイヤー同士が数千ブロック離れているサバイバルサーバーではうまく機能しますが、2 つのトレードオフがあります:
  - **プラグインとバニラの互換性:** プラグイン、コマンド、クロスリージョンのメカニクスは、単一のティック内でリージョンをまたいだワールド状態を安全に読み取ったり変更したりできません。
  - **共有リージョンのボトルネック:** プレイヤーが同じリージョンに集まる場合（上記の Tier 1 と Tier 2）、Folia は単一のリージョンスレッド（`Regions: 1`）に戻ります。そこでは Pumpkin が **2.3 倍を超えるプレイヤー数（`700+` 対 `300`）** を処理しつつ、**3.5 倍 – 8 倍少ない RAM** を使用します。

<sub><sup>2026 年 11 月 7 日にベンチマークを実施</sup></sub>
