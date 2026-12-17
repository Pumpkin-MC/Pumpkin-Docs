<script setup>
import ZigRuntime from '../../../.vitepress/components/ZigRuntime.vue'
</script>

# 插件如何运行

## Pumpkin 使用 Preview 3，为什么还需要 Preview 1 适配器？ {#adapter}

假设你已经用 Zig 写好了从文件读取出生点的代码。用 Zig 0.17.1 编译到 `wasm32-wasi` 时，标准库可能会请求 `wasi_snapshot_preview1` 的 `fd_read`。Pumpkin 通过 WASI Preview 3 为 API v0.2 插件提供文件访问。仅选择编译目标无法解析这个导入。

为了让你能沿用已有代码并且只安装一个 `.wasm` 文件，我们把适配器放进了插件。构建时，`addPlugin` 使用 [zig-wasi-p3](https://github.com/MegalithOfficial/zig-wasi-p3) 把 Preview 1 的导入连接到一个小型 WAT 模块。背后的 Zig 代码会找到文件描述符对应的 P3 资源，从它的数据流读取内容。服务器只需提供 P3 文件系统接口。

<ZigRuntime diagram="build" standard="Zig 标准库" direct="异步读取" />

`fd_read` 仍然会等待本次读取完成。如果想让 Pumpkin 在此期间处理其他事件，可以在定时任务中把 [`pumpkin.files.readAsync`](./files) 交给 `tasks.then`。这条路径直接使用 P3 流。`player.hasPermission` 等游戏调用使用 Pumpkin 自己的 WIT 接口，无需经过适配器。

### 服务器能看到哪些接口？

```sh
wasm-tools component wit zig-out/my-zig-plugin.wasm
```

请对实际部署的文件运行这条命令，检查是否能看到 `pumpkin:plugin/…@0.2.0` 和 `wasi:…@0.3.0`。具体的导入取决于你使用的代码。在核心模块中看到 `wasi_snapshot_preview1` 很正常。如果命令无法读取组件，请确认复制的是 `addPlugin` 的输出。单独运行 `zig build-exe` 会跳过打包步骤。

## 回调何时执行？ {#task}

服务器有多少种附魔？插件加载一个游戏刻后，Pumpkin 会调用定时任务 `inspect`。它请求附魔 ID 列表，并用 `tasks.then` 注册 `report`。后一个函数把 Minecraft 版本和 ID 数量写入日志。两个函数都可以在[示例](./async)中找到。

<ZigRuntime diagram="task" />

如果 `inspect` 返回时列表已就绪，SDK 可以在同一刻运行 `report`。否则 SDK 返回 `WAIT` 和需要监听的句柄集合。列表到达后，Pumpkin 再次调用 SDK。SDK 恢复任务的临时内存，将 ID 和保存的版本字符串传给 `report`。此时 `inspect` 的局部变量已经失效。

## `.blocking` {#events}

玩家正在挖钻石矿石。在 [`.block_break` 处理函数](./events)中设置 `ev.cancelled = true` 会保留方块。设置 `ev.should_drop = false` 则会让方块被破坏但不掉落物品。默认情况下，处理函数返回时 SDK 会写回所有字段，即使没有任何修改。`.blocking = false` 会跳过这一步。到下一刻，`ev` 已经失效，也来不及阻止方块被破坏。

## `onUnload` {#unload}

声明的命令和事件会在 `onLoad` 之前注册。卸载时先执行你的 `onUnload`，随后 SDK 清理 HTTP 资源、关闭网络连接、将缓存的数据写入磁盘，再取消辅助函数创建的任务。在 `onUnload` 中安排的延迟保存可能永远不会执行。如果需要报告写入失败，请直接在此处调用 [`save(key)`](./player-data) 并处理错误。

可从以下文件查看实现。

[`addPlugin`](https://github.com/Pumpkin-MC/pumpkin-api-zig/blob/v0.3.0/build.zig) · [`register`](https://github.com/Pumpkin-MC/pumpkin-api-zig/blob/v0.3.0/src/pumpkin.zig) · [`tasks.zig`](https://github.com/Pumpkin-MC/pumpkin-api-zig/blob/v0.3.0/src/api/tasks.zig) · [`preview1.zig`](https://github.com/MegalithOfficial/zig-wasi-p3/blob/d58e98a14e5da1e9797aed5690735281335b8aaf/src/runtime/preview1.zig)
