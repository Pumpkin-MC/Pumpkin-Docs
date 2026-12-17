# Migrating Overview & Architecture

When you migrate from **Bukkit, Spigot, or Paper** to Pumpkin, you move from a Java-based object model to **WebAssembly (Wasm)** components that you can compile from several languages.

The examples target Pumpkin 0.3 with `pumpkin:plugin@0.2.0`. Use the matching setup for [Rust](../rust/creating-project), [Python](../python/quick-start), or [Kotlin](../kotlin/quick-start).

---

The table below contrasts the legacy Bukkit/Paper paradigm with Pumpkin's modern WebAssembly architecture:

| Concept | Bukkit / Spigot / Paper | Pumpkin |
| :--- | :--- | :--- |
| **Language Support** | Java / Kotlin / Scala (JVM) | Rust, Python, Kotlin, C, TypeScript, Zig |
| **Binary Output** | `.jar` Java Archive | `.wasm` WebAssembly Component |
| **Plugin Descriptor** | `plugin.yml` file | Programmatic `PluginMetadata` struct |
| **Lifecycle Hooks** | `onEnable()` / `onDisable()` | `async fn on_load(&self, context: Context)` / `async fn on_unload(&self, context: Context)` (Rust) |
| **Security & Isolation** | Unrestricted JVM Reflection | Sandboxed Wasm capability model |
| **Concurrency** | Single-threaded tick loop (`BukkitScheduler`) | Async WIT callbacks and scheduled tasks |

---

## Detailed Migration Topics

Explore dedicated guides on migrating each major plugin subsystem:

- [Migrating Commands](./commands) — Transitioning from `getCommand().setExecutor()` and `plugin.yml` to Brigadier command trees.
- [Migrating Events](./events) — Replacing `@EventHandler` and `Listener` interfaces with Pumpkin's blocking vs. non-blocking event system.
- [Migrating Inventories & GUIs](./inventories) — Moving from `Bukkit.createInventory()` to Pumpkin container and window handlers.
- [Migrating Configuration & Data](./configuration) — Replaces `getConfig()` / `config.yml` with native TOML, JSON, or custom storage.
