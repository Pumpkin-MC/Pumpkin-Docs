# 快速開始

本文件使用 Pumpkin `0.3.0+26.4-26.70`（提交 [`6f6321a82`](https://github.com/Pumpkin-MC/Pumpkin/commit/6f6321a824462476d958f854b29c11bf005e6993)）。

::: tip 效能基準：Pumpkin vs. Paper vs. Folia (MC 26.3)
- **冷啟動耗時**：Pumpkin 僅需 **`9.6 ms – 12.9 ms`**，相比之下 Paper 與 Folia 為 **`4,650 ms – 4,905 ms`**（**提速約 380x – 480x**）。
- **記憶體佔用**：Pumpkin **閒置 `60 MiB`**，在 **400 – 700 名並行玩家時佔用 `1.42 GiB – 1.78 GiB`**；相比之下 Paper 與 Folia 佔用 **`10.8 GiB – 11.7 GiB`**（Aikar 10G 旗標）。
- **單區域承載能力（20.0 TPS）**：1 核心 / 2 vCPU 上可承載 **`250 名玩家`**（Paper 與 Folia 為 `150`）；4 核心 / 8 vCPU 上可承載 **`700+ 名玩家`**（300 人時 MSPT 為 `13.17 ms`，400 人時為 `18.89 ms`，相比之下 Paper 與 Folia 僅為 **`300 名玩家`**）。
- **多區域承載能力（8 個區域 @ 20.0 TPS）**：Pumpkin 可承載 **`600 名玩家`**（`42.79 ms` MSPT，`2.05 GiB` RAM），相比之下 Paper 為 **`100 名玩家`**（`30.10 ms` MSPT，`11.26 GiB` RAM）（在統一全域世界 Tick 下達到 **Paper 的 6 倍承載能力**）。

閱讀完整的可重現**[效能基準](/zh_tw/about/benchmarks)**。
:::

## 下載 Pumpkin

前往 [Pumpkin `0.3.0+26.4-26.70`](https://github.com/Pumpkin-MC/Pumpkin/releases/tag/0.3.0%2B26.4-26.70) 發行頁面，下載符合你的作業系統和處理器架構的執行檔。

## 從原始碼建構（Rust）

要編譯 Pumpkin，請確保已安裝 [Rust](https://www.rust-lang.org/tools/install)。

1. **克隆倉庫**並進入該目錄：

```shell
git clone --branch 0.3.0+26.4-26.70 --recurse-submodules https://github.com/Pumpkin-MC/Pumpkin.git
cd Pumpkin
```

2. **選用**：若要使用原版世界，請將世界資料夾放入 `Pumpkin/` 目錄，並將資料夾命名為 `world`。

3. 編譯並啟動伺服器：

> [!NOTE] 說明
> 編譯正式版本時，編譯器會執行多項最佳化作業，可能需要一些時間。

```shell
cargo run --release
```

4. **選用**：若要針對本機 CPU 提升效能，請為 Rust 編譯器設定 `target-cpu=native`：

```shell
RUSTFLAGS='-C target-cpu=native' cargo run --release
```

> [!NOTE] 說明
> 如果 Minecraft 和 Pumpkin 在同一台電腦上執行，請依序選擇「多人遊戲」→「新增伺服器」，在「伺服器位址」輸入以下位址。即使終端機沒有列出這個位址，也可以用它連線。
```text
localhost:25565
```

## Docker

> [!IMPORTANT] 重要
> Docker 支援目前處於實驗階段。

先[安裝 Docker](https://docs.docker.com/engine/install/)，再執行以下指令啟動伺服器：

```shell
docker run --rm \
    -p <exposed_port>:25565  \
    -v <server_data_location>:/pumpkin \
    -it ghcr.io/pumpkin-mc/pumpkin:0.3.0_26.4-26.70@sha256:5f3f8de8da4222d34e6fa2f217b5e93cf7e421248feab449b32ffa3005ea9aa5
```

- `<exposed_port>`：用於連線 Pumpkin 的埠，例如 `25565`。
- `<server_data_location>`：希望儲存伺服器設定和資料的位置，例如 `./data`。

### 範例

要在埠 `25565` 上執行 Pumpkin 並將資料儲存在名為 `./data` 的目錄中，請執行以下指令：

```shell
docker run --rm \
    -p 25565:25565 \
    -v ./data:/pumpkin \
    -it ghcr.io/pumpkin-mc/pumpkin:0.3.0_26.4-26.70@sha256:5f3f8de8da4222d34e6fa2f217b5e93cf7e421248feab449b32ffa3005ea9aa5
```

## Nix / NixOS

請啟用 `nix-command` 和 `flakes`。以下兩個範例都從指定的發行提交建置 Pumpkin，更新 nixpkgs 時伺服器版本會維持不變。

### 無需安裝即可試用

```shell
nix run github:Pumpkin-MC/Pumpkin/6f6321a824462476d958f854b29c11bf005e6993
```

### NixOS 模組

將以下內容新增到你的 `configuration.nix`：

```nix
services.pumpkin = {
  enable = true;
  package = (builtins.getFlake "github:Pumpkin-MC/Pumpkin/6f6321a824462476d958f854b29c11bf005e6993")
    .packages.${pkgs.stdenv.hostPlatform.system}.default;
  openFirewall = true;
};
```

這會在 `/var/lib/pumpkin` 下以經過安全加固的 systemd 服務執行 Pumpkin（`DynamicUser`、`ProtectSystem = "strict"`，無額外權能）。該模組為 `pumpkin.toml` 中的大部分設定提供了帶型別的選項，包括 Java/基岩版/RCON/Query/代理網路、白名單、世界儲存、日誌、PvP 等，另有一個 `settings` 自由格式選項，可用於尚未覆蓋的設定。

> [!NOTE] 說明
> RCON 密碼和 Velocity 轉發金鑰會在服務啟動時從檔案中讀取（透過 `settings.networking.rcon.passwordFile` / `settings.networking.proxy.velocity.secretFile`），而不會儲存在 Nix store 中，因此可與 `sops-nix` 或 `agenix` 等金鑰管理器配合使用。

完整選項列表請參閱[模組原始碼](https://github.com/NixOS/nixpkgs/blob/28bcf71a2c924a772718637481dcd4302f5e21a4/nixos/modules/services/games/pumpkin.nix)，或執行：

```shell
nixos-option services.pumpkin
```

## 測試伺服器

@kralverde 維護的公開測試伺服器可能執行其他版本。若要重現本文件中的範例，請在本機執行 `0.3.0+26.4-26.70`。

- **IP**：pumpkin.kralverde.dev

**硬體與系統設定**：

- 作業系統：Debian GNU/Linux bookworm 12.7 x86_64
- 核心：Linux 6.1.0-21-cloud-amd64
- CPU：Intel Core (Haswell, no TSX) (2) @ 2.40 GHz
- 記憶體：4GB DIMM
