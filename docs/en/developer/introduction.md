# Contributor Documentation

Use these guides to explore Pumpkin's internals and contribute to the server.

Pumpkin is an extensible Minecraft server written in **Rust**. It supports **Minecraft: Java Edition** and **Minecraft: Bedrock Edition**, with an emphasis on performance, concurrency, memory safety, and vanilla compatibility.

These guides cover the core server, its internal crates, and the tools used to develop it.

---

## Core Philosophy & Design Principles

The following principles guide Pumpkin's design.

- **Performance**: Pumpkin uses Rust's zero-cost abstractions, efficient memory layouts, and cache-friendly data structures to reduce CPU and memory use.
- **Strict Concurrency Model**:
  - **Asynchronous I/O via Tokio**: Tokio handles network sockets, client handshakes, packet streaming, and file I/O.
  - **Parallel Compute via Rayon**: Rayon thread pools handle CPU-intensive work such as terrain generation, lighting, chunk serialization, and physics so the async network loop can keep running.
  - **Thread-safe Communication**: Nonblocking channels (`tokio::sync::mpsc`, crossbeam) coordinate work between async tasks and thread pools.
- **Error Handling**: Pumpkin enforces strict Clippy rules. Production builds reject panics, `unwrap()`, `expect()`, and unhandled errors at compile time.
- **Modular Workspace**: Each crate has a specific role and clear dependency boundaries. Examples include `pumpkin-protocol`, `pumpkin-world`, `pumpkin-inventory`, `pumpkin-command`, and `pumpkin-data`.
- **Protocol Fidelity**: Pumpkin aims for vanilla compatibility while supporting the Linear region format, Bedrock cross-play, and WebAssembly plugins in multiple languages.

---

## Documentation Roadmap

Choose a guide to explore a subsystem or start contributing.

| Section | Description |
| :--- | :--- |
| **[Contributing Guide](/developer/contributing)** | Step-by-step instructions for environment setup, building, testing, clippy rules, and PR standards. |
| **[Architecture & Crates](/developer/architecture)** | Deep dive into Pumpkin's multi-crate workspace structure, crate responsibilities, and data flow. |
| **[Data Extractor](/developer/extractor)** | Extracting hardcoded vanilla Minecraft registries, bounding boxes, and packet structures via our Fabric mod. |
| **[Networking Overview](/developer/networking/)** | Core networking architecture, transports, and multi-edition support. |
| **[Java Edition Networking](/developer/networking/java/overview)** | Protocol states, [adding packets](/developer/networking/java/adding-packets), and [authentication](/developer/networking/java/authentication). |
| **[Bedrock Edition Networking](/developer/networking/bedrock/overview)** | RakNet/NetherNet transport, [adding packets](/developer/networking/bedrock/adding-packets), [authentication](/developer/networking/bedrock/authentication), and [NetherNet](/developer/networking/bedrock/nethernet). |
| **[Proxy Forwarding](/developer/networking/proxy/)** | Secure player info forwarding for [BungeeCord](/developer/networking/proxy/bungeecord), [Velocity](/developer/networking/proxy/velocity), and [Vine](/developer/networking/proxy/vine). |
| **[Query Protocol](/developer/networking/query)** | GameSpy4 UDP query implementation for external monitoring bots and server lists. |
| **[Blocks](/developer/blocks/)** | Block architecture, states, collisions, properties, and [adding block behaviors](/developer/blocks/adding-blocks). |
| **[Items](/developer/items/)** | Item architecture, data components, food, cooldowns, and [adding item behaviors](/developer/items/adding-items). |
| **[Entities & Mobs](/developer/entities/)** | Entity trait hierarchy, [spawning & tracking](/developer/entities/spawning-and-tracking), and [mob AI & pathfinding](/developer/entities/ai-and-mobs). |
| **[Commands](/developer/commands/)** | Pure-Rust Brigadier command tree, [adding commands](/developer/commands/adding-commands), [arguments & suggestions](/developer/commands/arguments-and-suggestions), and [execution context](/developer/commands/execution-and-context). |
| **[Plugin Engine](/developer/plugins/)** | Internal plugin engine architecture, [adding plugin loaders](/developer/plugins/loaders), and [Wasm signing & licensing](/developer/plugins/wasm-signing). |
| **[World Engine & Formats](/developer/world)** | Chunk loading, saving, Anvil/Linear/Slime/Pump formats, terrain generation, and lighting. |
| **[Code Generation](/developer/codegen)** | How `tools/pumpkin-codegen` processes vanilla Minecraft data to generate `pumpkin-data`. |
| **[Porting Minecraft Versions](/developer/porting-versions)** | End-to-end guide to upgrading Pumpkin: data extraction, assets & datapacks, codegen, compiler fixes, new block/item/entity logic, and ViaVersion remapping. |
| **[Mobile Development](/developer/mobile)** | Developing and compiling Pumpkin on mobile environments like Android (Termux). |

---

## Plugin Development vs. Core Development

> [!NOTE]
> If you are looking to build third-party plugins that extend Pumpkin rather than contributing to the server itself, please check out the dedicated **[Plugin Development](/plugin-dev/introduction)** section.
>
> Pumpkin supports writing plugins in **Rust**, **Python**, **C#**, **C**, **Go**, and **Kotlin** powered by our WebAssembly (Wasmtime) runtime and WIT interfaces.
