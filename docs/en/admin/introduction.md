# Administration Overview

Pumpkin is a multithreaded Minecraft server written in Rust. It aims to support large numbers of players while keeping resource use low.

---

## Key Features for Server Admins

- **Multithreading**: Pumpkin distributes work across multiple CPU cores.
- **Wasm Plugin Architecture**: Run sandboxed plugins written in Rust, Python, Kotlin, C#, Go, or C without a JVM.
- **Native Proxy Support**: Pumpkin supports Velocity, BungeeCord, and modern proxy forwarding.
- **TOML Configuration**: Edit server settings in `pumpkin.toml` and feature-specific TOML files.

---

## Admin Guides & Topics

Choose a guide for the task you want to perform.

- [Migrating from Bukkit / Paper / Spigot Server](./migrating-from-bukkit) — Key differences in server administration, plugins, world storage, and performance.
- [Guide for Server Hosters](./server-hosters) — Adapting hosting panels, containers, port allocations, and lifecycle hooks for Pumpkin.
- [Server Configuration](../config/introduction) — Detailed breakdown of `pumpkin.toml` settings.
- [Proxy Setup](../config/proxy) — Configuring BungeeCord & Velocity player forwarding.
- [Commands & Permissions](../config/commands) — Managing in-game operator commands and permissions.
- [Authentication](../config/authentication) — Online-mode vs offline-mode and Yggdrasil settings.
- [Troubleshooting & Common Issues](../troubleshooting/common_issues) — Resolving port binding, memory, and plugin loading issues.
