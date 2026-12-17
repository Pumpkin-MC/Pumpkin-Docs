# Guide for Server Hosters

Use this guide to integrate Pumpkin into Pterodactyl, Pelican, PufferPanel, Crafty, or a custom container platform.

---

## 1. Setup & File Layout Differences (Java Servers vs. Pumpkin)

When adapting a hosting template for vanilla Minecraft, Spigot, or Paper, account for these differences.

| Feature | Vanilla / Paper / Spigot | Pumpkin |
| :--- | :--- | :--- |
| **EULA Check (`eula.txt`)** | Requires `eula=true` in `eula.txt` before starting | **Not required** (GPL-licensed implementation; boots immediately on first run) |
| **Configuration File** | `server.properties`, `spigot.yml`, `config/paper-global.yml` | Single `pumpkin.toml` in the working directory (auto-generated on first boot) |
| **Server Icon** | `server-icon.png` | `icon.png` (or custom path via `favicon_path` in `pumpkin.toml`) |
| **Log File Path** | `logs/latest.log` | `latest.log` in the root directory (configurable via `[logging] file`) |
| **Default Chunk Format** | Vanilla Anvil (`.mca`) | Native `.pump` format (`[world.chunk] type = "pump"`, or `"anvil"` / `"linear"`) |
| **Plugin Format & Directory** | `.jar` files in `plugins/` | `.wasm` WebAssembly components in `plugins/` (`.jar` via optional PatchBukkit) |
| **Plugin Marketplace** | Hangar / Modrinth / SpigotMC | [Pumpkin Marketplace](https://market.pumpkinmc.org) (Ed25519 signature verification built-in) |
| **Remote Management** | Legacy TCP RCON / MSMP | WebSocket [MSMP](../config/management) only (`[networking.management]`; legacy TCP RCON is not supported) |

### World Format & Switching Server Software
By default, Pumpkin saves chunks in its native `.pump` format (`[world.chunk] type = "pump"`). If your panel offers a **World Importer/Exporter** or allows users to switch between Paper/Vanilla and Pumpkin on the same world folder, set the chunk format to `"anvil"` in `pumpkin.toml` so standard `.mca` region files are used:

```toml
[world.chunk]
type = "anvil"
```

### Persisting Bedrock Identity Keys
When you enable Bedrock with NetherNet, Pumpkin generates `nethernet-key.der` for trust on first use (TOFU) authentication. Set the key path with `[networking.bedrock.nethernet] identity_key`. Keep the file on a persistent data volume so returning clients can reconnect after you rebuild the container.

---

## 2. Runtime & Binary Distribution

### No JVM Required
Pumpkin is a standalone native executable compiled from Rust (`pumpkin` on Linux/macOS, `pumpkin.exe` on Windows):
- **Minimal Base Images**: You do not need a Java Runtime Environment (JRE/JDK) inside your container unless a user explicitly installs the optional [PatchBukkit](./migrating-from-bukkit#bukkit-plugin-compatibility-patchbukkit) compatibility layer. Minimal Linux images (such as `debian:bookworm-slim` or `ghcr.io/pumpkin-mc/pumpkin:0.3.0_26.4-26.70@sha256:5f3f8de8da4222d34e6fa2f217b5e93cf7e421248feab449b32ffa3005ea9aa5`) work out of the box.
- **Pre-built binaries** are available on the [Pumpkin `0.3.0+26.4-26.70`](https://github.com/Pumpkin-MC/Pumpkin/releases/tag/0.3.0%2B26.4-26.70) release page. Choose the asset for your operating system and CPU architecture.
- **Direct Startup**: Execute `./pumpkin` directly in the server's working directory. Do **not** pass JVM flags (`-Xms`, `-Xmx`, `-XX:+UseG1GC`, `-jar`, or `--nogui`), as the binary will reject unknown flags.

---

## 3. Process Lifecycle & Console Integration

| Lifecycle Hook | Expected Behavior / Value |
| :--- | :--- |
| **Working Directory** | Reads and writes `pumpkin.toml`, `world/`, `plugins/`, and `latest.log` in `cwd`. |
| **First-Boot Config** | Automatically generates a default `pumpkin.toml` if none is present. |
| **Startup Readiness Log** | `Server is now running` |
| **Graceful Shutdown** | Write `stop\n` to `stdin`, or send `SIGINT` / `SIGTERM`. |
| **Diagnostics Commands** | `tps` and `tick query` (reports TPS, MSPT, and P50/P95/P99 tick percentiles). |

### Non-Interactive Console (`stdin` / `stdout` Pipes)
If your panel connects to the server through standard pipes without a pseudo-terminal (PTY), disable interactive `rustyline` line editing and keep console commands enabled in `pumpkin.toml`.

```toml
[commands]
use_console = true
use_tty = false

[logging]
enabled = true
color = true # Set to false if your panel log viewer does not support ANSI escape codes
```

### Environment Variables
- **`RUST_LOG`**: Overrides `[logging] level` (e.g., `RUST_LOG=debug` or `RUST_LOG=info`) without modifying `pumpkin.toml`.
- **`RAYON_NUM_THREADS`**: Overrides the number of worker threads spawned by Pumpkin's Rayon parallel compute pool (useful in shared container environments where `/proc/cpuinfo` exposes all host cores).

### Unattended Plugin Permission Prompts
By default, `ask_permission_confirmation = true` under `[plugins]` prompts in the server console when a WebAssembly plugin requests unapproved capabilities. In headless hosting environments, ensure users can send input via the web console during startup, or allow configuring `ask_permission_confirmation` and `allowed_permissions` in `pumpkin.toml` (see [Plugins Configuration](../config/plugins)).

---

## 4. Port Allocation, Proxies, & Outbound Networking

Instead of `server.properties`, Pumpkin configures all listeners and proxy modes in `pumpkin.toml`.

> [!IMPORTANT]
> **Single-Port Shared Nodes**: Pumpkin enables **both** Java Edition (`25565`) and Bedrock Edition via NetherNet (`19132`) by default. On shared nodes where a container is only assigned a single port, multiple instances will collide on port `19132` unless your panel either allocates a secondary port for `[networking.bedrock.nethernet]` or sets `[networking.bedrock] enabled = false`.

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

### Status Monitoring & Remote Management (No Legacy RCON)
- **No Legacy TCP RCON**: Legacy TCP RCON is not supported in Pumpkin. Panels must send commands via `stdin` or use the WebSocket-based [Minecraft Server Management Protocol (MSMP)](../config/management) under `[networking.management]`.
- **Server List Ping & Query**: Standard TCP status pings work on the Java address, and UDP [GameSpy4 Query](../config/query) can be enabled under `[networking.query]`.

### Proxy Networks (Velocity, BungeeCord, Vine)
If your panel automates proxy setups (such as Velocity modern forwarding, BungeeCord/BungeeGuard, or Vine), all proxy settings live under `[networking.proxy]` in `pumpkin.toml` rather than separate `spigot.yml` or `paper-global.yml` files (see [Proxy Configuration](../config/proxy)).

### Outbound HTTPS Endpoints
Ensure container firewall rules permit outbound HTTPS (`443`) to:
- **Mojang / Xbox Live Authentication**: For online-mode session and texture verification.
- **Pumpkin Marketplace (`https://market.pumpkinmc.org`)**: Used on startup when verifying signed marketplace Wasm plugins (`[plugins] verify_signatures = true`) and for optional anonymous heartbeats (`[telemetry] enabled = true`, see [Telemetry Configuration](../config/telemetry)).

---

## 5. Resource Limits & Sizing

- **Memory Enforcement**: Because native Rust binaries allocate and free OS memory dynamically without a fixed JVM heap (`-Xms` / `-Xmx`), enforce memory caps at the container or OS level (Docker `--memory`, `cgroup` limits, or systemd `MemoryMax`). Per-plugin Wasm memory can also be capped via `max_memory_mb` under `[plugins]`.
- **CPU & Threading**: Pumpkin uses Tokio for asynchronous network I/O and Rayon for parallel chunk generation, lighting, and entity ticking. Use standard container CPU constraints (`--cpus`, `cpuset-cpus`, or `RAYON_NUM_THREADS`) to control multi-core utilization on shared hosts.
- **Baseline Footprint**: Pumpkin boots in ~10 ms, idles at ~60 MiB RAM, and serves hundreds of concurrent players within 1.5–2 GiB RAM (see the [Benchmarks](../about/benchmarks) for per-tier CPU and memory profiles).

---

## 6. Pterodactyl / Pelican Egg Reference

When creating a Pterodactyl or Pelican egg for Pumpkin, use the following configuration parser and process settings:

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
