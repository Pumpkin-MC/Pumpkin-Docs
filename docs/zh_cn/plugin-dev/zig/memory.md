# 句柄与内存

你的回调会从插件 API 接收字符串、列表、记录和句柄。句柄引用服务器中存在的对象，例如 `Player`、`World` 或 `ItemStack`。所有这些都会在回调返回时自动清理，因此插件不会意外泄漏内存或句柄。

## 对象存活多久

请把回调结束视为可以使用其数据的最晚时间点。如果你转移了所有权，句柄可能会更早失效。这些数据包括事件数据、命令参数、API 调用的返回值、`player.getName()` 这类字符串、`server.getAllPlayers()` 这类切片以及句柄。

在回调内部，你可以自由使用所有这些内容。不能做的是把它保存在全局变量中并在之后的回调里使用，因为到那时内存已经被复用，句柄也已被释放。

## 为稍后使用而保存玩家

如果你用 `ev.player.keep()` 保留了原始的 `ev.player`，SDK 会使用一个全新的句柄来写回事件。完成对保留玩家的使用后，请调用 `deinit()`。事件中的其他句柄仍会转移给 Pumpkin。对于延迟消息，请按 UUID 查找玩家，以防玩家已经断开连接。

<!-- #region example -->
```zig
var host_id: ?pumpkin.uuid.Uuid = null;

fn onJoin(_: pumpkin.Server, ev: *pumpkin.EventData(.player_join)) void {
    if (host_id == null) host_id = ev.player.getId();
}

fn notify(server: pumpkin.Server) void {
    const id = host_id orelse return;
    const player = server.getPlayerByUuid(id) orelse return;
    player.sendSystemMessage(pumpkin.msg.plain("Ready"), false);
}
```
<!-- #endregion example -->

有些函数会取得传入句柄的所有权，例如 `player.openGui(gui)`。它们的文档会注明“Consumes”，调用后不应再使用或释放该句柄。

## 保留数据

来自 API 的字符串和切片位于内存 arena 中，每次回调后都会重置。若要保留其中一个，请将其复制到生命周期超过回调的内存中。`pumpkin.abi.heap` 就是用于此目的的分配器：

```zig
var last_message: ?[]const u8 = null;

fn onChat(_: pumpkin.Server, ev: *pumpkin.EventData(.player_chat)) void {
    const copy = pumpkin.abi.heap.dupe(u8, ev.message) catch return;
    if (last_message) |old| pumpkin.abi.heap.free(old);
    last_message = copy;
}
```

对于只在回调期间需要的内存，请使用 `pumpkin.abi.arena()`。回调返回时，它会与其他所有内容一起重置，因此无需自行释放。

## API 调用期间的回调

API 调用可能在返回前运行插件的另一个回调。例如，`player.openGui` 会先关闭玩家当前打开的界面，这会在 `openGui` 仍在运行时触发 `inventory_close`。

发生这种情况时，内存和句柄仍然保持正确，因为内部回调只会清理它自己接收到的内容。但你自己的状态可能在调用期间发生变化。如果你的某个回调可能在这期间修改你自己的映射或列表，就不要在 API 调用前后一直持有指向该映射或列表内部的指针。

## 辅助函数中的所有权

即使你拥有一个玩家句柄，`player.getName()` 返回的文本也来自当前回调的 arena。如果需要稍后使用，请单独复制该字符串。把句柄复制到另一个 Zig 变量也不会克隆底层服务器对象。

| 值 | 需要注意的生命周期 |
| --- | --- |
| 任务或回调数据中的 UUID 或整数 | 按值复制。 |
| 任务数据中的切片 | 只复制其指针和长度；其内容必须比任务存活更久。 |
| 菜单图标、提示标签和消息片段 | 同步消耗或构建；栈数组必须在打开调用返回前保持有效。 |
| `menu.items(player)` | 由菜单拥有；在其 `on_close` 回调期间可用。 |
| `config.value` 中的字符串和切片 | 直到安装另一个解析值或运行 `deinit`，即使加载后写入默认值失败也是如此。 |
| `store.allocator(entry)` 分配的内存 | 直到该条目被移除或驱逐。在每个回调中重新查找其条目。 |
| HTTP 响应体和套接字回调数据 | 保留前复制到自有内存中。 |

对于需要持久化的菜单或提示流程，请存储 UUID 和应用程序数据，而不是回调句柄。新菜单可能在 `menu.open` 返回前调用上一个菜单的关闭处理函数，因此只应在打开新菜单后记录它代表哪个页面。[仓库示例](./menus#a-vault-with-pages)采用了这一顺序。

插件堆不会在回调后自动重置。所有者使用完毕后，请释放你分配的内存；临时工作使用 `abi.arena()`，属于存储条目的字符串则使用该存储的分配器。将句柄传给文档注明会消耗它的 API 后，绝不要再反初始化该句柄。

## 独立拥有的句柄与挂起的任务

对于独立拥有的句柄（例如 `ctx.getServer()`），`keep()` 会将其从自动清理中移除。完成后请配以 `deinit()`，如 [TCP 监听器](./networking#a-tcp-server)所示。这不能延长主机借出的生命周期，也不能复制已消耗的资源。请使用传入每次任务调用的服务器。

[异步任务](./async)会在其自身的后续回调之间保留其 arena。独立的任务会开始全新的生命周期。绝不要把来自事件的 pending 操作传给之后的任务。请在任务内部启动它，并只向 `tasks.then` 传递一次。
