<script setup>
import ZigRuntime from '../../../.vitepress/components/ZigRuntime.vue'
</script>

# 插件如何运行

## Pumpkin 使用 Preview 3，为什么还需要 Preview 1 适配器？ {#adapter}

假设你已经用 Zig 写好了从文件读取出生点列表的代码。当你用 Zig 0.17.1 将其编译为 `wasm32-wasi` 时，标准库可能会向 `wasi_snapshot_preview1` 请求 `fd_read`。Pumpkin 通过 WASI Preview 3 向 v0.2 插件开放文件访问。仅更改目标并不会解析这个导入。

为了让你能保留那段代码并且只发布一个 `.wasm` 文件，我们把适配器放进了插件内部。构建时，`addPlugin` 使用 [zig-wasi-p3](https://github.com/MegalithOfficial/zig-wasi-p3) 将 Preview 1 导入连接到一个小型 WAT 模块。它的 Zig 实现会为文件描述符查找对应的 P3 文件资源，并从其流中读取。服务器只需提供 P3 文件系统接口。

<ZigRuntime diagram="build" standard="Zig 标准库" direct="异步读取" />

适配器会让调用保持同步。`fd_read` 会等待读取完成。如果你希望在文件加载期间让 Pumpkin 处理其他事件，请在已调度任务中搭配 `tasks.then` 发起一个 [`pumpkin.files.readAsync` 请求](./files)。这条路径直接使用 P3 流。`player.hasPermission` 等游戏调用使用 Pumpkin 自己的 WIT 接口，绝不会经过 Preview 1 适配器。

### 服务器能看到什么？

```sh
wasm-tools component wit zig-out/my-zig-plugin.wasm
```

在你实际部署的文件上运行它。查找 `pumpkin:plugin/…@0.2.0` 和 `wasi:…@0.3.0`。确切的导入取决于你使用的代码。在核心模块内看到 `wasi_snapshot_preview1` 是正常的。如果该命令无法读取组件，请检查你复制的确实是 `addPlugin` 的输出。直接运行 `zig build-exe` 会跳过打包。

## 回调何时执行？ {#task}

这个服务器有多少种附魔？插件加载一个 tick 后，Pumpkin 会运行一个名为 `inspect` 的调度函数。它请求附魔 ID 列表，并使用 `tasks.then` 注册 `report`。第二个函数会打印 Minecraft 版本和 ID 数量。两个名称都来自[示例代码](./async)。

<ZigRuntime diagram="task" />

如果 `inspect` 返回时列表已经就绪，SDK 可以在同一 tick 内运行 `report`。否则它返回 `WAIT`，并告诉 Pumpkin 需要监视哪些句柄。当列表到达时，Pumpkin 会回调 SDK。SDK 恢复任务的临时内存，并将 ID 和已保存的版本字符串传给 `report`。此时 `inspect` 栈上的局部变量已经不存在了。

## `.blocking` {#events}

现在考虑一个玩家正在挖掘钻石矿石。在 [`.block_break` 处理函数](./events)中，设置 `ev.cancelled = true` 可让方块保持原位，或设置 `ev.should_drop = false` 让方块被破坏但不掉落物品。默认情况下，处理函数返回时 SDK 会写回整个记录，即使没有任何修改。设置 `.blocking = false` 会跳过这一步。安排在下一个 tick 的任务已经太晚，无法阻止破坏，而且 `ev` 指针已经失效。

## `onUnload` {#unload}

声明的命令和事件会在 `onLoad` 之前注册。关闭时，你的 `onUnload` 会最先运行。随后 SDK 清理 HTTP、关闭网络资源、刷新存储并取消辅助任务。在 `onUnload` 中安排的延迟保存可能永远不会运行。如果你需要报告写入失败，请在那里调用 [`save(key)`](./player-data) 并处理其错误。

要追踪 SDK 中的调用，可以从这里开始。

[`addPlugin`](https://github.com/Pumpkin-MC/pumpkin-api-zig/blob/v0.3.0/build.zig) · [`register`](https://github.com/Pumpkin-MC/pumpkin-api-zig/blob/v0.3.0/src/pumpkin.zig) · [`tasks.zig`](https://github.com/Pumpkin-MC/pumpkin-api-zig/blob/v0.3.0/src/api/tasks.zig) · [`preview1.zig`](https://github.com/MegalithOfficial/zig-wasi-p3/blob/d58e98a14e5da1e9797aed5690735281335b8aaf/src/runtime/preview1.zig)
