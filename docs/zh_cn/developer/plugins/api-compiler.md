<script setup>
import ApiCompiler from '../../../.vitepress/components/ApiCompiler.vue'
</script>

# 插件 API 编译器

我们用 Rust 编写供插件调用的方法，并在触发事件的游戏代码旁定义事件。[API 编译器](https://github.com/Pumpkin-MC/Pumpkin/tree/e4ed72ac2/tools/pumpkin-api-compiler)读取这两类声明，生成插件可见的接口以及 Pumpkin 实现这些接口所需的代码。

想动手试试？可以跟着教程[添加一个函数](./api-compiler/adding-a-function)，一次调用就能读取整份 UUID 列表。[类型映射](./api-compiler/type-mapping)介绍了可以使用哪些 Rust 签名。

## 为什么要开发这个编译器

过去，给 Pumpkin 添加事件时，写完事件定义后还有不少工作要做。

以[旧版传送事件处理函数](https://github.com/Pumpkin-MC/Pumpkin/blob/6b2666d6f/crates/pumpkin-wasm-host/src/events/player.rs#L524-L560)为例。`PlayerTeleportEvent` 已经包含了传送前后的位置。我们还得在 `event.wit` 里再列出这两个位置，然后编写 Rust 代码，让每个字段都能在 Rust 和 WIT 之间双向转换。

我们还在 [context.rs](https://github.com/Pumpkin-MC/Pumpkin/blob/6b2666d6f/crates/pumpkin-wasm-host/src/context.rs#L547) 中维护了一张表，方便服务器查出插件所说的 `PlayerTeleport` 对应哪个 Rust 事件。Rust SDK 则在 [kinds.rs](https://github.com/Pumpkin-MC/Pumpkin/blob/6b2666d6f/crates/pumpkin-plugin-api/src/events/kinds.rs#L28) 中列出读写该事件的方法。每添加一个事件，我们都要修改同一批文件。

我们希望只需定义一次事件，Pumpkin 就能根据定义完成其余工作，同时让已经编译好的插件继续运行。

## 架构

<ApiCompiler diagram="build" left="服务器" right="Rust SDK" />

编译器从 `pumpkin-plugin-host` 中的 `#[api]` 声明读取[方法与资源](./api-compiler/methods)，并在 `pumpkin-core` 中查找派生了 `Event` 的结构体，收集[事件](./api-compiler/events)。哪些方法可以供插件调用，由我们明确指定。仅在游戏代码中将 Rust 方法设为公开，并不会将其公开给插件。

这两类声明最终会写入同一个 WebAssembly 接口类型（WIT）包。可以从 [plugin.wit](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-plugin-wit/v0.2/plugin.wit) 中的 `world plugin` 开始，从插件的角度理解导入和导出。插件从 Pumpkin 导入方法来获取玩家位置，也会导出回调，供 Pumpkin 在事件触发时调用。

编译器解析包中的类型后，会分别为两端生成代码。因此，图中出现了两份 `event_bindings.rs`。服务器用它来查找对应的 Rust 事件，SDK 用它来选择读取和更新该事件的方法。

## 如何让已有插件继续工作

我们为 `PlayerTeleportEvent` 添加 `yaw`、`pitch` 和 `cause` 时，已有插件在使用 `set-player-teleport`。这些插件可以修改传送目的地，但它们传回的记录没有这三个新字段。

在[旧版宿主代码](https://github.com/Pumpkin-MC/Pumpkin/blob/6b2666d6f/crates/pumpkin-wasm-host/src/events/player.rs#L552-L559)中，每次更新都要从当前事件中复制这三个值。现在，我们给每个新字段标上 `#[event(extension = "teleport-details")]`。编译器会为它们生成[另一对访问器](./api-compiler/events#teleport)，保留原有记录的结构。

这样，即使插件是在 API 支持视角调整之前编译的，也能修改玩家的传送落点，同时保持玩家的朝向不变。要让这个插件继续工作，还需要[保持事件编号不变](./api-compiler/compatibility)。

## 编译器何时运行

Cargo 在构建 `pumpkin-wasm-host` 时通过 [build.rs](https://github.com/Pumpkin-MC/Pumpkin/blob/e4ed72ac2/crates/pumpkin-wasm-host/build.rs) 运行编译器，输出文件保存在 Cargo 的构建目录中。我们用 [`pumpkin-codegen`](./api-compiler/commands#generate) 更新仓库中的 WIT 文件和 Rust SDK。Pumpkin 加载插件时，这两步都已完成。

[编译器内部原理](./api-compiler/internals)以 UUID 为例，从 Rust 语法树出发，介绍编译器如何生成宿主方法和随 SDK 分发的接口副本。
