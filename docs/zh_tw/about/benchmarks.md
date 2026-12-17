# 效能基準

本文在 **Minecraft Java 版 26.3（通訊協定版本 777）** 上，將常見的 Minecraft 伺服器軟體（**Paper** 與 **Folia**）與 **Pumpkin** 進行效能基準對比。

> [!CAUTION] 注意事項
> **功能完整性說明**：儘管 Pumpkin 已經實作了地形生成、光照、區塊載入、生物生成、AI 目標和實體物理，但尚未實作所有的原版機制。與成熟的原版衍生分支相比，某些機制的缺失可能會降低其基準開銷。

::: tip 概覽
- **冷啟動與關閉**：Pumpkin 僅需 **`9.6 ms – 12.9 ms`** 即可完成開機並接受 TCP 連線（相比之下 Paper 和 Folia 為 **`3,707 ms – 4,905 ms`**）；在 **`41 ms – 71 ms`** 內即可完成正常關閉（相比之下 Paper 和 Folia 為 **`1.2 s – 2.8 s`**）。
- **記憶體佔用**：Pumpkin 閒置僅需 **`60.0 MiB` RAM**，並在並行 400 – 700 名玩家時僅佔用 **`1.38 GiB – 1.74 GiB` RAM**；相比之下，Paper 和 Folia 在動態 `-Xms512M` JVM 堆積記憶體下佔用 **`2.4 GiB – 4.4 GiB` RAM**，在設定 10 GiB Aikar's Flags 時佔用 **`10.8 GiB – 11.7 GiB` RAM**。
- **CPU 與 Tick 效率**：在單一區域內有 50 – 300 名玩家時，Pumpkin 的整體行程 CPU 使用率比 Paper 和 Folia 低 **2x – 4x**，MSPT 保持低 **2x – 5x**，在 2 個 vCPU 上穩定維持 **`250` 名玩家**，在 8 個 vCPU 上穩定維持 **`700+` 名玩家**處於 **20.0 TPS**。
- **多區域承載能力**：在相距 8,192 格的 8 個區域中，Pumpkin 可穩定承載 **600 名並行玩家處於 20.0 TPS（`2.05 GiB` RAM）**，相比之下 Paper 僅能承載 **100 名玩家**，同時 Pumpkin 完整保留了單一全域世界 Tick。
:::

## 測試規格

### 技術指標

#### 軟體環境

- 發行版：Manjaro Linux
- 架構：x86_64（64 位元）
- 核心版本：7.2.15-1-MANJARO

#### 硬體配置

- 主機板：MAG B650 TOMAHAWK WIFI
- CPU：AMD Ryzen 9 9950X 16-Core
- 記憶體：Corsair 2x16GB DDR5 6000Mhz
- 儲存：Samsung 990 PRO 1TB PCIe 4.0 M.2 SSD
- 散熱：be quiet Dark Rock Elite

#### Rust

- 工具鏈：stable-x86_64-unknown-linux-gnu (1.99.1)
- Rust 編譯器：rustc 1.99.1 (58cf8f9c3 2026-10-13)

#### Java

- JDK 版本：OpenJDK 27.0.1.0.3 64-Bit 2026-10-24
- JRE 版本：OpenJDK Runtime Environment (build 27.0.1.0.3)
- 發行商：Arch Linux

#### 遊戲設定

- Minecraft 版本：26.3
- 世界種子（World seed）：`42`（普通主世界地形）
- 視野距離（View distance）：8
- 模擬距離（Simulated distance）：8
- 正版驗證（Online mode）：false
- RCON：false

<sub><sup>關閉正版驗證以便於使用非正版測試帳號進行批次測試。</sup></sub>

### 測試組建版本與運作負載

- **Pumpkin**：`0.2.1+26.3`（[commit `bc494ec66`](https://github.com/Pumpkin-MC/Pumpkin/commit/bc494ec664abcf2244bb01897365fef50a05e966)，以 `--release` 編譯）
- **Paper**：[26.3 build 244](https://papermc.io/downloads/paper)
- **Folia**：[26.3 build 6](https://papermc.io/downloads/folia)（在 Tier 3 下 `threaded-regions.threads: 8`）
- **測試期間啟用的機制**：普通主世界地形（`seed = 42`，在測量前已在磁碟上預先生成暖機，避免初始區塊生成影響穩態 Tick 測量）、自然生物生成與生物 AI 目標、實體碰撞箱碰撞、區塊載入（`view-distance = 8`）、封包壓縮（`threshold = 256`），以及來自所有連線的 Bot 發出的持續 **20 Hz** 玩家移動（`SetPlayerPositionAndRotation` + `SwingArm`）。
- **硬體核心隔離**：受測伺服器透過 `taskset -c` 繫結至 **CCD0** 的實體核心（Tier 1 繫結 `0,16`，Tier 2 繫結 `0-3,16-19`，Tier 3 繫結 `0-7,16-23`），而 8 個用戶端 Bot 工作程序嚴格繫結至 **CCD1**（`8-15,24-31`）。
- **JVM 堆積記憶體設定**：Paper 與 Folia 分別在 [PaperMC 官方推薦的 Aikar's Flags](https://docs.papermc.io/paper/aikars-flags/)（`-Xms10G -Xmx10G -XX:+UseG1GC -XX:+AlwaysPreTouch`）和動態堆積記憶體（`-Xms512M -Xmx10G` 且不啟用 `-XX:+AlwaysPreTouch`）下進行了測試，以評估非預先配置記憶體的使用情況。

### 計算方法與資料集

下表中的每一項資料均由基準測試套件（<a href="/benchmarks/benchmark_suite.py" target="_blank"><code>benchmark_suite.py</code></a>，原始資料記錄於 <a href="/benchmarks/results_full_tiers.json" target="_blank"><code>results_full_tiers.json</code></a> 與 <a href="/benchmarks/extra_metrics.json" target="_blank"><code>extra_metrics.json</code></a>）依據以下定義和公式自動採集：

- **冷啟動耗時（`ms`）**：
  從 `subprocess.Popen` 啟動到**同時**滿足：伺服器在終端機輸出就緒提示（Pumpkin 為 `"Server is now running"`，Paper 和 Folia 為 `"Done ("`）**並且** TCP 用戶端在 `127.0.0.1:25566` 完成三次交握（`connect()`）的單調時鐘流逝時間（`time.perf_counter()`）。以 **3 次連續冷啟動測試的中位數**（`boot_ms = median((t_tcp_ready - t_spawn) * 1000)`）回報。
- **關閉耗時（`ms`）**：
  從向伺服器的 `stdin` 管道寫入 `stop\n` 起，直到作業系統程序結束終止（`proc.poll() is not None`）的單調時鐘流逝時間（`time.perf_counter()`）。
- **Tick 耗時（`MSPT`、`P50`、`P95`、`P99`，單位 `ms`）與 `TPS`**：
  在每個 Bot 階段（`50`、`100`、`150`……），當所有 Bot 完成完整登入和生成流程（`Handshake` -> `LoginStart` -> `ClientInformation` -> `FinishConfiguration` -> `SynchronizePlayerPosition` -> `AcceptTeleportation` -> `PlayerLoaded`）之後，測試套件會等待 **`8.0 秒`（`160` 個 Tick）** 以使伺服器進入平穩狀態，然後透過 `stdin` 傳送 `tick query` 和 `tps` 指令：
  - **Pumpkin 與 Paper**：直接從伺服器內建的 100-Tick 滾動抽樣視窗（`Sample: 100`）中讀取 `MSPT`（`Average time per tick`，每個 Tick 的平均耗時）以及 `P50` / `P95` / `P99` 百分位數。當 `MSPT <= 50.0 ms` 時，`TPS = 20.0`；當 `MSPT > 50.0 ms` 時，`TPS = min(reported_tps, 1000.0 / MSPT)`。
  - **Folia**：由於 Folia 移除了全域世界 Tick 且不支援 `/tick query`，因此 `TPS`（`Median Region TPS`，各區域 TPS 的中位數）和各區域 `MSPT` 直接從 Folia 的 `/tps` `Server Health Report` 中讀取。
- **記憶體佔用（`RSS` 與 `PSS`，單位 `MiB`）**：
  在每個階段的 `8.0 秒` 穩定等待視窗後，透過 Linux 核心的 `/proc/<pid>/status`（`VmRSS:`，單位 KiB）以及 `/proc/<pid>/smaps_rollup`（`Pss:`，單位 KiB，按比例分攤共享庫實體記憶體）進行取樣（`RSS_MiB = VmRSS_KiB / 1024.0`，`PSS_MiB = Pss_KiB / 1024.0`）。
- **程序 CPU 使用率（佔配置 vCPU 的 `%`）**：
  在所有已連線 Bot 以 20 Hz 持續活動的 **`3.0 秒` 穩態視窗**內，取樣 `/proc/<pid>/stat` 的第 14 欄位（`utime`，使用者態時鐘 Tick）和第 15 欄位（`stime`，核心態時鐘 Tick）（基準時鐘頻率 `SC_CLK_TCK = 100 Hz`），並按透過 `taskset -c` 繫結的邏輯 CPU 數量（`N_vcpu` 分別為 `{2, 8, 16}`）進行正規化計算：
  ```text
  CPU % = (((utime_1 + stime_1) - (utime_0 + stime_0)) / CLK_TCK) / ((t_1 - t_0) * N_vcpu) * 100
  ```
- **Bot 運動學與區域資料集**：
  - **單區域（Tier 1 與 Tier 2）**：所有 Bot 均在種子 `seed = 42` 的世界重生點生成。
  - **多區域（Tier 3）**：Bot 預先透過 `<uuid>.dat` 的 `Pos` NBT 標籤分配在以 `4 x 2` 網格排列、彼此相距 `8,192` 格（`512` 區塊）的 8 個區域中：`(0.5, 120.0, 0.5)`、`(8192.5, 120.0, 0.5)`、`(16384.5, 120.0, 0.5)`、`(24576.5, 120.0, 0.5)`、`(0.5, 120.0, 8192.5)`、`(8192.5, 120.0, 8192.5)`、`(16384.5, 120.0, 8192.5)` 和 `(24576.5, 120.0, 8192.5)`。
  - **20 Hz 移動迴圈**：每隔 `50 ms`，每個編號為 `i` 的 Bot 會在其重生座標周圍半徑 `0.10 格` 的圓周上推進角度 `angle += 0.06 rad`（初始角度 `angle_0 = (0.37 * i) % (2 * pi)`），並在啟用 `TCP_NODELAY` 的通訊端上傳送 `SetPlayerPositionAndRotation`（`0x1F`）+ `SwingArm`（`0x0D`）。

::: details 伺服器設定檔與可重現資料集
- **原始 JSON 資料集（多 Tier 的 MSPT、P50/P95/P99、TPS、RSS/PSS）**：<a href="/benchmarks/results_full_tiers.json" target="_blank"><code>/benchmarks/results_full_tiers.json</code></a>
- **原始 JSON 資料集（程序 CPU %、動態 `-Xms512M` 堆積 RSS、關閉耗時、二進位大小）**：<a href="/benchmarks/extra_metrics.json" target="_blank"><code>/benchmarks/extra_metrics.json</code></a>
- **基準測試套件指令碼（Python 3 `asyncio` + `multiprocessing`）**：<a href="/benchmarks/benchmark_suite.py" target="_blank"><code>/benchmarks/benchmark_suite.py</code></a>

**Paper 與 Folia `server.properties`**：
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

**Paper 與 Folia `config/paper-global.yml` 及 `bukkit.yml`**：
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

**Pumpkin `pumpkin.toml`（對應相符欄位）**：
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

## 啟動、關閉與基準資源佔用

| 指標 | Pumpkin 26.3 | Paper 26.3 | Folia 26.3 |
| :--- | :--- | :--- | :--- |
| **二進位檔案 / 打包大小** | `103.3 MiB`（獨立二進位） | `52.7 MiB`（jar + JVM 執行環境） | `53.0 MiB`（jar + JVM 執行環境） |
| **冷啟動耗時（2 vCPU）** | **`12.9 ms`** | `4,650 ms` | `4,905 ms` |
| **冷啟動耗時（8 vCPU）** | **`9.6 ms`** | `3,787 ms` | `3,707 ms` |
| **關閉耗時（輸入 `stop` 至退出）** | **`41 ms – 71 ms`** | `1,169 ms – 1,962 ms` | `1,232 ms – 2,836 ms` |
| **閒置 CPU 使用率** | **`0.0%`** | `0.3% – 2.0%` | `0.1% – 0.3%` |
| **閒置記憶體（`-Xms512M` 動態堆積）** | **`60.0 MiB`** | `1,589 – 2,457 MiB` | `1,614 – 1,859 MiB` |
| **閒置記憶體（Aikar's `10G` 預先配置）** | **`60.0 MiB`** | `10,825 MiB` | `10,826 MiB` |

---

## Tier 1：單核心測試（1 實體核心 / 2 vCPU，單一區域）

代表玩家聚集在同一區域的 2-vCPU 執行個體或容器分區。伺服器必須將 MSPT 控制在 `50.0 ms` 以內才能維持 `20.0 TPS`。

### Tick 效能（`MSPT` 與 `TPS`）

| 玩家數 | Pumpkin 26.3 | Paper 26.3 (Aikar 10G) | Folia 26.3 (Aikar 10G) |
| :--- | :--- | :--- | :--- |
| **50** | **`2.31 ms`** (`20.0 TPS`) | `10.18 ms` (`20.0 TPS`) | `10.45 ms` (`20.0 TPS`) |
| **100** | **`3.95 ms`** (`20.0 TPS`) | `19.61 ms` (`20.0 TPS`) | `18.30 ms` (`20.0 TPS`) |
| **150** | **`7.62 ms`** (`20.0 TPS`) | `31.80 ms` (`20.0 TPS`) | `33.32 ms` (`20.0 TPS`) |
| **200** | **`12.71 ms`** (`20.0 TPS`) | `60.60 ms` (`16.5 TPS`) | `55.56 ms` (`18.0 TPS`) |
| **250** | **`8.96 ms`** (`20.0 TPS`) | *已飽和（< 15 TPS）* | *已飽和（< 16 TPS）* |
| **20 TPS 下最大承載** | **`250 名玩家`** | `150 名玩家` | `150 名玩家` |

### CPU 使用率（佔 2 個配置 vCPU 的 `%`）

透過 `/proc/<pid>/stat`（`utime + stime`）測量整個伺服器程序（Tick 執行緒、網路執行緒與 JVM GC）：

| 玩家數 | Pumpkin 26.3 | Paper 26.3 | Folia 26.3 |
| :--- | :--- | :--- | :--- |
| **閒置（0）** | **`0.0%`** | `2.0%` | `0.3%` |
| **50** | **`18.0%`** | `56.8%` | `32.8%` |
| **100** | **`12.3%`** | `43.1%` | `46.5%` |
| **150** | **`20.8%`** | `74.1%` | `78.2%` |
| **200** | **`35.8%`** | `87.2%` (`16.5 TPS`) | `91.4%` (`18.0 TPS`) |

### 記憶體佔用（`RAM RSS`）

| 玩家數 | Pumpkin 26.3 | Paper 26.3 (`-Xms512M`) | Paper 26.3 (Aikar `10G`) | Folia 26.3 (`-Xms512M`) | Folia 26.3 (Aikar `10G`) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **閒置（0）** | **`60 MiB`** | `1,589 MiB` | `10,829 MiB` | `1,614 MiB` | `10,860 MiB` |
| **50** | **`527 MiB`** | `3,516 MiB` (`15.9 TPS`) | `10,937 MiB` | `3,917 MiB` (`14.7 TPS`) | `11,005 MiB` |
| **100** | **`882 MiB`** | *已飽和* | `11,012 MiB` | *已飽和* | `11,048 MiB` |
| **150** | **`1,057 MiB`** | *已飽和* | `11,095 MiB` | *已飽和* | `11,110 MiB` |
| **200** | **`1,118 MiB`** | *已飽和* | `11,180 MiB` | *已飽和* | `11,165 MiB` |
| **250** | **`1,156 MiB`** | *已飽和* | *已飽和* | *已飽和* | *已飽和* |

<sub><sup>在沒有 `-Xms10G -XX:+AlwaysPreTouch` 的 2 個 vCPU 環境下，G1GC 堆積擴展和作業系統分頁錯誤導致 Paper 和 Folia 在 50 名玩家時 TPS 就跌破 16，同時依然消耗 `3.5 – 3.9 GiB` RSS。</sup></sub>

---

## Tier 2：四核心測試（4 實體核心 / 8 vCPU，單一區域）

代表承載生存重生點、大廳、Boss 戰或 PvP 競技場（玩家在同一區域內互動）的 4 核心 / 8 執行緒伺服器。

### Tick 效能（`MSPT` 與 `TPS`）

| 玩家數 | Pumpkin 26.3 (`MSPT`) | Pumpkin 26.3 (`P99`) | Paper 26.3 (`MSPT`) | Folia 26.3 (`MSPT`) |
| :--- | :--- | :--- | :--- | :--- |
| **閒置（0）** | **`0.04 ms`** (`20.0 TPS`) | **`0.1 ms`** | `0.20 ms` (`20.0 TPS`) | `0.00 ms` (`20.0 TPS`) |
| **50** | **`1.86 ms`** (`20.0 TPS`) | **`3.5 ms`** | `10.70 ms` (`20.0 TPS`) | `4.13 ms` (`20.0 TPS`) |
| **100** | **`3.02 ms`** (`20.0 TPS`) | **`4.5 ms`** | `12.00 ms` (`20.0 TPS`) | `6.74 ms` (`20.0 TPS`) |
| **150** | **`4.82 ms`** (`20.0 TPS`) | **`6.4 ms`** | `17.70 ms` (`20.0 TPS`) | `9.34 ms` (`20.0 TPS`) |
| **200** | **`7.00 ms`** (`20.0 TPS`) | **`9.7 ms`** | `24.60 ms` (`20.0 TPS`) | `16.29 ms` (`20.0 TPS`) |
| **250** | **`9.91 ms`** (`20.0 TPS`) | **`13.6 ms`** | `33.20 ms` (`20.0 TPS`) | `24.51 ms` (`20.0 TPS`) |
| **300** | **`13.17 ms`** (`20.0 TPS`) | **`19.7 ms`** | `41.80 ms` (`20.0 TPS`) | `30.93 ms` (`20.0 TPS`) |
| **400** | **`18.89 ms`** (`20.0 TPS`) | **`49.3 ms`** | *看門狗當機（卡死 60 秒）* | `44.48 ms` (`19.2 TPS`) |
| **500 – 700** | **`9.57 – 23.28 ms`** (`20.0 TPS`) | **`71.9 – 91.8 ms`** | *已當機* | *已飽和（< 20 TPS）* |
| **20 TPS 下最大承載** | **`700+ 名玩家`** | | `300 名玩家` | `300 名玩家` |

### CPU 使用率（佔 8 個配置 vCPU 的 `%`）

| 玩家數 | Pumpkin 26.3 | Paper 26.3 | Folia 26.3 |
| :--- | :--- | :--- | :--- |
| **閒置（0）** | **`0.0%`** | `0.3%` | `0.1%` |
| **50** | **`1.9%`** | `7.8%` | `6.0%` |
| **100** | **`4.1%`** | `9.2%` | `7.4%` |
| **150** | **`6.8%`** | `16.0%` | `12.0%` |
| **200** | **`10.9%`** | `26.9%` | `19.9%` |
| **250** | **`15.8%`** | `38.9%` | `30.6%` |
| **300** | **`24.2%`** | `25.5%` *(主執行緒飽和)* | `44.8%` |
| **400** | **`32.6%`** (`20.0 TPS`) | *已當機* | `57.4%` (`19.2 TPS`) |
| **500 – 700** | **`37.3% – 45.1%`** (`20.0 TPS`) | *已當機* | *已飽和* |

### 記憶體佔用（`RAM RSS`）

| 玩家數 | Pumpkin 26.3 | Paper 26.3 (`-Xms512M`) | Paper 26.3 (Aikar `10G`) | Folia 26.3 (`-Xms512M`) | Folia 26.3 (Aikar `10G`) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **閒置（0）** | **`60 MiB`** | `2,457 MiB` | `10,825 MiB` | `1,859 MiB` | `10,826 MiB` |
| **50** | **`584 MiB`** | `4,052 MiB` | `10,936 MiB` | `4,058 MiB` | `10,980 MiB` |
| **100** | **`771 MiB`** | `4,124 MiB` | `10,982 MiB` | `4,115 MiB` | `11,004 MiB` |
| **150** | **`895 MiB`** | `4,166 MiB` | `11,034 MiB` | `4,317 MiB` | `11,041 MiB` |
| **200** | **`1,053 MiB`** | `4,218 MiB` | `11,084 MiB` | `4,372 MiB` | `11,077 MiB` |
| **250** | **`1,087 MiB`** | `4,194 MiB` | `11,131 MiB` | `4,337 MiB` | `11,117 MiB` |
| **300** | **`1,146 MiB`** | `4,026 MiB` | `11,203 MiB` | `4,186 MiB` | `11,162 MiB` |
| **400** | **`1,416 MiB`** | *已當機* | *已當機* | `4,268 MiB` (`19.2 TPS`) | `11,276 MiB` (`19.2 TPS`) |
| **500 – 700** | **`1,575 – 1,782 MiB`** | *已當機* | *已當機* | *已飽和* | *已飽和* |

::: info 為什麼 Pumpkin 在共享區域中同時超越 Paper 和 Folia
當玩家聚集在單一區域時，Folia 無法將他們劃分至獨立的區域執行緒（`Regions: 1`），必須在單一執行緒上 Tick 所有玩家。而 Pumpkin 借助 Rayon 工作執行緒，平行化了玩家移動廣播、封包編碼、實體追蹤器更新、區塊 Tick 以及不相交的**實體孤島（Entity Islands）**，同時比動態堆積 Paper/Folia（`-Xms512M`）少消耗 **3.5x – 7x 的 RAM**，比 Aikar 10G 設定少消耗 **6x – 9x 的 RAM**。
:::

---

## Tier 3：多區域分散測試（8 實體核心 / 16 vCPU，8 個相距 8,192 格的區域）

在此工作負載下，玩家平均分布在 **8 個相距 `8,192` 格（`512` 區塊）的獨立區域**中（總計約 `2,312` 個活動載入區塊）。

### Tick 效能（`MSPT` 與 `TPS`）

| 玩家數（分布於 8 個區域） | Pumpkin 26.3（統一世界 Tick） | Paper 26.3（統一世界 Tick） | Folia 26.3（8 個獨立區域時鐘） |
| :--- | :--- | :--- | :--- |
| **100** | **`9.56 ms`** (`20.0 TPS`) | `30.10 ms` (`20.0 TPS`) | `6.31 ms/區域` (`19.9 TPS`) |
| **200** | **`11.78 ms`** (`20.0 TPS`) | `51.40 ms` (`19.5 TPS`) | `4.19 ms/區域` (`20.0 TPS`) |
| **300** | **`16.54 ms`** (`20.0 TPS`) | *已飽和（< 20 TPS）* | `4.76 ms/區域` (`20.0 TPS`) |
| **400** | **`23.97 ms`** (`20.0 TPS`) | *已飽和（< 20 TPS）* | `5.38 ms/區域` (`20.0 TPS`) |
| **500** | **`34.86 ms`** (`20.0 TPS`) | *已飽和（< 20 TPS）* | `6.12 ms/區域` (`20.0 TPS`) |
| **600** | **`42.79 ms`** (`20.0 TPS`) | *已飽和（< 20 TPS）* | `7.18 ms/區域` (`20.0 TPS`) |
| **750 – 1,200** | *在 750 名玩家時飽和（`52.6 ms`）* | *已飽和（< 20 TPS）* | `8.40 – 12.16 ms/區域` (`20.0 TPS`) |
| **20 TPS 下最大承載** | **`600 名玩家`**（統一 Tick） | `100 名玩家`（統一 Tick） | `1,200+ 名玩家`（獨立時鐘） |

### CPU 使用率（佔 16 個配置 vCPU 的 `%`）

| 玩家數（分布於 8 個區域） | Pumpkin 26.3 | Paper 26.3 | Folia 26.3 |
| :--- | :--- | :--- | :--- |
| **閒置（0）** | **`0.0%`** | `0.1%` | `0.1%` |
| **100** | **`4.2%`** | `7.2%` | `4.8%` |
| **200** | **`6.1%`** | `9.6%` (`19.5 TPS`，受單執行緒瓶頸限制) | `3.7%` |
| **300** | **`11.0%`** | *已飽和* | `5.4%` |
| **400** | **`23.0%`** | *已飽和* | `6.8%` |
| **500** | **`39.8%`** | *已飽和* | `8.6%` |
| **600** | **`46.0%`** | *已飽和* | `11.8%` |
| **750 – 1,200** | *已飽和* | *已飽和* | `14.8% – 32.2%` |

### 記憶體佔用（`RAM RSS`）

| 玩家數（分布於 8 個區域） | Pumpkin 26.3 | Paper 26.3 (`-Xms512M`) | Paper 26.3 (Aikar `10G`) | Folia 26.3 (`-Xms512M`) | Folia 26.3 (Aikar `10G`) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **100** | **`1,186 MiB`** | `4,442 MiB` | `11,265 MiB` | `4,421 MiB` | `11,276 MiB` |
| **200** | **`1,445 MiB`** | `4,682 MiB` | `11,341 MiB` | `4,609 MiB` | `11,333 MiB` |
| **300** | **`1,750 MiB`** | *已飽和* | *已飽和* | `4,829 MiB` | `11,365 MiB` |
| **400** | **`1,900 MiB`** | *已飽和* | *已飽和* | `4,874 MiB` | `11,398 MiB` |
| **500** | **`2,011 MiB`** | *已飽和* | *已飽和* | `5,129 MiB` | `11,480 MiB` |
| **600** | **`2,097 MiB`** | *已飽和* | *已飽和* | `5,041 MiB` | `11,554 MiB` |
| **750 – 1,200** | *已飽和* | *已飽和* | *已飽和* | `4,993 – 5,185 MiB` | `11,741 MiB` |

### 統一世界 Tick 與獨立區域時鐘對比

- **Pumpkin vs. Paper（統一世界 Tick，6 倍承載能力）**：
  Pumpkin 和 Paper 都保留了原版 Minecraft 的**統一全域世界 Tick**，這代表紅石、指令、全域遊戲規則和插件在整個維度內都能觀察到單一、一致的 Tick 順序。當 8 個遙遠的區域同時處於活動狀態（約 `2,312` 個區塊）時，Paper 的單主執行緒在 **100 名玩家（`30.10 ms` MSPT）** 時便達到飽和，並在 200 名玩家時降至 20 TPS 以下。而 Pumpkin 借助 Rayon 在每個世界 Tick 內平行化區塊 Tick、流體/隨機 Tick、方塊實體、實體追蹤器更新以及不相交的**實體孤島（Entity Islands）**，在僅使用 **`2.05 GiB` RAM** 的情況下便能承載 **600 名玩家穩定運作於 20.0 TPS（`42.79 ms` MSPT）**。
- **為什麼 Folia 在分散世界中的擴展表現不同**：
  Folia 透過**移除全域世界 Tick**，將維度拆分為 8 個不同步的區域執行緒（`Regions: 8`，回報各區域的 MSPT 而非世界總 CPU 時間），進而實現了 `1,200+` 名分散玩家的承載。這種設計非常適合玩家相隔數千格的分散生存伺服器，但帶來了兩個代價：
  - **插件與原版相容性**：插件、指令和跨區域機制無法在單一 Tick 內跨區域安全讀取或修改世界狀態。
  - **共享區域瓶頸**：一旦玩家聚集在同一區域（如上述 Tier 1 和 Tier 2 場景），Folia 會退化回單一區域執行緒（`Regions: 1`），此時 Pumpkin 的承載能力是其 **2.3 倍以上（`700+` 對比 `300`）**，且記憶體佔用比其少 **3.5x – 8x**。

<sub><sup>基準測試於 2026 年 11 月 7 日完成</sup></sub>
