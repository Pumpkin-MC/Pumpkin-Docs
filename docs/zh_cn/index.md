# 快速开始

本文档使用 Pumpkin `0.3.0+26.4-26.70`（提交 [`6f6321a82`](https://github.com/Pumpkin-MC/Pumpkin/commit/6f6321a824462476d958f854b29c11bf005e6993)）。

::: tip 性能基准：Pumpkin vs. Paper vs. Folia (MC 26.3)
- **冷启动耗时**：Pumpkin 仅需 **`9.6 ms – 12.9 ms`**，相比之下 Paper 与 Folia 为 **`4,650 ms – 4,905 ms`**（**提速约 380x – 480x**）。
- **内存占用**：Pumpkin **空载 `60 MiB`**，在 **400 – 700 名并发玩家时占用 `1.42 GiB – 1.78 GiB`**；相比之下 Paper 与 Folia 占用 **`10.8 GiB – 11.7 GiB`**（Aikar 10G 参数）。
- **单区域承载能力（20.0 TPS）**：1 核 / 2 vCPU 上可承载 **`250 名玩家`**（Paper 与 Folia 为 `150`）；4 核 / 8 vCPU 上可承载 **`700+ 名玩家`**（300 人时 MSPT 为 `13.17 ms`，400 人时为 `18.89 ms`，相比之下 Paper 与 Folia 仅为 **`300 名玩家`**）。
- **多区域承载能力（8 个区域 @ 20.0 TPS）**：Pumpkin 可承载 **`600 名玩家`**（`42.79 ms` MSPT，`2.05 GiB` RAM），相比之下 Paper 为 **`100 名玩家`**（`30.10 ms` MSPT，`11.26 GiB` RAM）（在统一全局世界 Tick 下达到 **Paper 的 6 倍承载能力**）。

阅读完整的可复现**[性能基准](/zh_cn/about/benchmarks)**。
:::

## 下载 Pumpkin

打开 [Pumpkin `0.3.0+26.4-26.70`](https://github.com/Pumpkin-MC/Pumpkin/releases/tag/0.3.0%2B26.4-26.70) 发布页，下载与你的操作系统和处理器架构匹配的二进制文件。

## 从源码构建（Rust）

要编译 Pumpkin，请确保已安装 [Rust](https://www.rust-lang.org/tools/install)。

1. **克隆仓库**并进入该目录：

```shell
git clone --branch 0.3.0+26.4-26.70 --recurse-submodules https://github.com/Pumpkin-MC/Pumpkin.git
cd Pumpkin
```

2. **可选**：要使用原版世界，请将世界文件夹放入 `Pumpkin/` 目录，并将文件夹命名为 `world`。

3. 编译并启动服务器：

> [!NOTE] 说明
> 编译发布版本时，编译器会执行多项优化，可能需要一些时间。

```shell
cargo run --release
```

4. **可选**：要针对本机 CPU 优化性能，请为 Rust 编译器设置 `target-cpu=native`：

```shell
RUSTFLAGS='-C target-cpu=native' cargo run --release
```

> [!NOTE] 说明
> 如果 Minecraft 和 Pumpkin 在同一台电脑上运行，请依次选择“多人游戏”→“添加服务器”，在“服务器地址”中输入以下地址。即使终端没有列出这个地址，也可以用它连接。
```text
localhost:25565
```

## Docker

> [!IMPORTANT] 重要
> Docker 支持目前处于实验阶段。

先[安装 Docker](https://docs.docker.com/engine/install/)，再运行以下命令启动服务器：

```shell
docker run --rm \
    -p <exposed_port>:25565  \
    -v <server_data_location>:/pumpkin \
    -it ghcr.io/pumpkin-mc/pumpkin:0.3.0_26.4-26.70@sha256:5f3f8de8da4222d34e6fa2f217b5e93cf7e421248feab449b32ffa3005ea9aa5
```

- `<exposed_port>`：用于连接 Pumpkin 的端口，例如 `25565`。
- `<server_data_location>`：希望存储服务器配置和数据的位置，例如 `./data`。

### 示例

要在端口 `25565` 上运行 Pumpkin 并将数据存储在名为 `./data` 的目录中，请运行以下命令：

```shell
docker run --rm \
    -p 25565:25565 \
    -v ./data:/pumpkin \
    -it ghcr.io/pumpkin-mc/pumpkin:0.3.0_26.4-26.70@sha256:5f3f8de8da4222d34e6fa2f217b5e93cf7e421248feab449b32ffa3005ea9aa5
```

## Nix / NixOS

请启用 `nix-command` 和 `flakes`。下面两个示例都从指定发布提交构建 Pumpkin，更新 nixpkgs 时服务器版本保持不变。

### 无需安装即可试用

```shell
nix run github:Pumpkin-MC/Pumpkin/6f6321a824462476d958f854b29c11bf005e6993
```

### NixOS 模块

将以下内容添加到你的 `configuration.nix`：

```nix
services.pumpkin = {
  enable = true;
  package = (builtins.getFlake "github:Pumpkin-MC/Pumpkin/6f6321a824462476d958f854b29c11bf005e6993")
    .packages.${pkgs.stdenv.hostPlatform.system}.default;
  openFirewall = true;
};
```

这会在 `/var/lib/pumpkin` 下以经过安全加固的 systemd 服务运行 Pumpkin（`DynamicUser`、`ProtectSystem = "strict"`，无额外权能）。该模块为 `pumpkin.toml` 中的大部分配置提供了带类型的选项，包括 Java/基岩版/RCON/Query/代理网络、白名单、世界存储、日志、PvP 等，另有一个 `settings` 自由格式选项，可用于尚未覆盖的配置。

> [!NOTE] 说明
> RCON 密码和 Velocity 转发密钥会在服务启动时从文件中读取（通过 `settings.networking.rcon.passwordFile` / `settings.networking.proxy.velocity.secretFile`），而不会存储在 Nix store 中，因此可与 `sops-nix` 或 `agenix` 等密钥管理器配合使用。

完整选项列表请参阅[模块源码](https://github.com/NixOS/nixpkgs/blob/28bcf71a2c924a772718637481dcd4302f5e21a4/nixos/modules/services/games/pumpkin.nix)，或运行：

```shell
nixos-option services.pumpkin
```

## 测试服务器

@kralverde 维护的公共测试服务器可能运行其他版本。要复现本文档中的示例，请在本地运行 `0.3.0+26.4-26.70`。

- **IP**：pumpkin.kralverde.dev

**硬件与系统配置**：

- 操作系统：Debian GNU/Linux bookworm 12.7 x86_64
- 内核：Linux 6.1.0-21-cloud-amd64
- CPU：Intel Core (Haswell, no TSX) (2) @ 2.40 GHz
- 内存：4GB DIMM
