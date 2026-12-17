# Quick Start

This guide uses Pumpkin `0.3.0+26.4-26.70` (commit [`6f6321a82`](https://github.com/Pumpkin-MC/Pumpkin/commit/6f6321a824462476d958f854b29c11bf005e6993)).

::: tip Benchmarks: Pumpkin vs. Paper vs. Folia (MC 26.3)
- **Cold-Start Boot Time:** **`9.6 ms – 12.9 ms`** on Pumpkin vs. **`4,650 ms – 4,905 ms`** on Paper & Folia (**~380x – 480x faster**).
- **Memory Footprint:** **`60 MiB` idle** and **`1.42 GiB – 1.78 GiB` at 400 – 700 concurrent players** on Pumpkin vs. **`10.8 GiB – 11.7 GiB`** on Paper & Folia (Aikar's 10G flags).
- **Single-Region Capacity (20.0 TPS):** **`250 players`** on 1 core / 2 vCPUs (vs. `150` on Paper & Folia) and **`700+ players`** (`13.17 ms` MSPT at 300; `18.89 ms` at 400) on 4 cores / 8 vCPUs (vs. **`300 players`** on Paper & Folia).
- **Multi-Region Capacity (8 Regions @ 20.0 TPS):** **`600 players`** (`42.79 ms` MSPT, `2.05 GiB` RAM) on Pumpkin vs. **`100 players`** (`30.10 ms` MSPT, `11.26 GiB` RAM) on Paper (**6x Paper's capacity** with a unified global world tick).

Read the full reproducible **[Benchmarks](/about/benchmarks)**.
:::

## Download Pumpkin

Download the binary for your operating system and CPU architecture from the [Pumpkin `0.3.0+26.4-26.70`](https://github.com/Pumpkin-MC/Pumpkin/releases/tag/0.3.0%2B26.4-26.70) release page.

## Build from Source (Rust)

To compile Pumpkin, ensure you have [Rust](https://www.rust-lang.org/tools/install) installed.

1. **Clone the repository** and navigate into the directory:

```shell
git clone --branch 0.3.0+26.4-26.70 --recurse-submodules https://github.com/Pumpkin-MC/Pumpkin.git
cd Pumpkin
```

2. **Optional:** If you wish, you can place a Vanilla world into the `Pumpkin/` directory. Just name the world folder `world`.

3. Run:

> [!NOTE]
> The build process may take a while due to heavy optimizations for release builds.

```shell
cargo run --release
```

4. **Optional:** To maximize performance by utilizing your CPU's specific features, you can set the `target-cpu=native` Rust compiler flag:.

```shell
RUSTFLAGS='-C target-cpu=native' cargo run --release
```

> [!NOTE]
> To use (to play on) a server that you are self-hosting on the same local system (e.g. using Prism launcher on Linux to log in and run/play Minecraft and using Pumpkin to host the server), you may need to use "localhost:25565" as the server address through the 'Multiplayer' -> 'Add Server' -> 'Server Address' pathway, though that address is not listed in the terminal's run-server output.
```text
localhost:25565
```

## Docker

> [!IMPORTANT]
> Docker support is currently experimental.

If you haven't already, you need to [install Docker](https://docs.docker.com/engine/install/). After installing Docker, you can run the following command to start the server:

```shell
docker run --rm \
    -p <exposed_port>:25565  \
    -v <server_data_location>:/pumpkin \
    -it ghcr.io/pumpkin-mc/pumpkin:0.3.0_26.4-26.70@sha256:5f3f8de8da4222d34e6fa2f217b5e93cf7e421248feab449b32ffa3005ea9aa5
```

- `<exposed_port>`: The port you want to connect to Pumpkin with, for example `25565`.
- `<server_data_location>`: The location where you want your server config and data to be stored, for example `./data`.

### Example

To run Pumpkin on port `25565` and store data in a directory called `./data`, you would run the following command:

```shell
docker run --rm \
    -p 25565:25565 \
    -v ./data:/pumpkin \
    -it ghcr.io/pumpkin-mc/pumpkin:0.3.0_26.4-26.70@sha256:5f3f8de8da4222d34e6fa2f217b5e93cf7e421248feab449b32ffa3005ea9aa5
```

## Nix / NixOS

Enable the `nix-command` and `flakes` features. Both examples use the Pumpkin flake at the release commit so the server version stays fixed when you update nixpkgs.

### Try it without installing

```shell
nix run github:Pumpkin-MC/Pumpkin/6f6321a824462476d958f854b29c11bf005e6993
```

### NixOS module

Add the following to your `configuration.nix`:

```nix
services.pumpkin = {
  enable = true;
  package = (builtins.getFlake "github:Pumpkin-MC/Pumpkin/6f6321a824462476d958f854b29c11bf005e6993")
    .packages.${pkgs.stdenv.hostPlatform.system}.default;
  openFirewall = true;
};
```

This runs Pumpkin as a hardened systemd service (`DynamicUser`, `ProtectSystem = "strict"`, no extra capabilities) under `/var/lib/pumpkin`. The module exposes typed options for most of `pumpkin.toml`. Java/Bedrock/RCON/query/proxy networking, whitelist, world storage, logging, PvP, and more, plus a `settings` freeform option for anything not yet covered.

> [!NOTE]
> RCON passwords and Velocity forwarding secrets are read from files at service start (via `settings.networking.rcon.passwordFile` / `settings.networking.proxy.velocity.secretFile`) rather than stored in the Nix store, so they work with secret managers like `sops-nix` or `agenix`.

See the [module source](https://github.com/NixOS/nixpkgs/blob/28bcf71a2c924a772718637481dcd4302f5e21a4/nixos/modules/services/games/pumpkin.nix) for the full list of options, or run:

```shell
nixos-option services.pumpkin
```

## Test Server

@kralverde maintains a public test server. Its version may differ from `0.3.0+26.4-26.70`. To reproduce the examples, run the pinned release locally.

- **IP:** pumpkin.kralverde.dev

**Specs:**

- OS: Debian GNU/Linux bookworm 12.7 x86_64
- Kernel: Linux 6.1.0-21-cloud-amd64
- CPU: Intel Core (Haswell, no TSX) (2) @ 2.40 GHz
- RAM: 4GB DIMM
