# 从插件 API v0.1 迁移到 v0.2

如果插件只注册命令，可以先用新 SDK 重新构建。原来的 `player.hasPermission(...)` 等调用仍然可用。如果插件监听事件，请在源码中[搜索 `_event`](#event-names)。每个处理函数通常有两处要修改。

已经构建成功了？请再检查[留到以后使用的句柄](#saved-handles)。旧代码仍能通过编译，很容易漏掉这项变化。

## 哪个 SDK 版本支持 WIT 0.2？

打开本地 `pumpkin-api-zig` 中的 `src/bindings/plugin.wit`，确认其中包含 `package pumpkin:plugin@0.2.0;`。

请使用 Zig SDK [`v0.3.0`](https://github.com/Pumpkin-MC/pumpkin-api-zig/tree/v0.3.0) 提供的 `pumpkin:plugin@0.2.0` 绑定。SDK 会自动下载 [zig-wasi-p3](https://github.com/MegalithOfficial/zig-wasi-p3)。

```bash
zig fetch --save "git+https://github.com/Pumpkin-MC/pumpkin-api-zig#v0.3.0"
```

旧的 **Zig 包标签 `v0.2.x`** 使用 v0.1 插件 API。如果之前固定了其中一个版本，请更新 `build.zig.zon` 中的依赖。插件自身的 `metadata.version` 可以保持不变。

如果本地 SDK 目录和插件目录位于同一父目录下，请用下面这行替换 `.dependencies` 下的 `pumpkin_api_zig` 条目。

```zig
.pumpkin_api_zig = .{ .path = "../pumpkin-api-zig" },
```

使用已发布的软件包时，请按[快速入门](./quick-start)选择与服务器 WIT 版本相符的发行版。本文示例使用 Zig 0.17.1、`wasm-tools` 和 [WIT `6b55751`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/commit/6b557513c0804135620e49335b9a092f40a90c58)。

### 构建脚本需要改吗？

可以继续使用 `pumpkin_api.addPlugin`。为依赖指定目标平台的 `pumpkin_api.target(b)` 和插件中的 `pumpkin.register` 也无需修改。

如果你自行打包组件，请移除添加 Preview 2 reactor 适配器的步骤。Zig 的目标平台仍是 `wasm32-wasi`。SDK 会将标准库的 Preview 1 调用转到 WASI Preview 3，服务器需要支持 Preview 3。

## 事件名去掉了 `_event` 后缀 {#event-names}

请同时修改事件注册和处理函数的参数类型。

```diff
-pub const events = .{ .player_join_event = joined };
+pub const events = .{ .player_join = joined };

-fn joined(_: pumpkin.Server, ev: *pumpkin.EventData(.player_join_event)) void {
+fn joined(_: pumpkin.Server, ev: *pumpkin.EventData(.player_join)) void {
     std.log.info("{s} joined", .{ev.player.getName()});
 }
```

通过 `pumpkin.on(ctx, .player_join, joined, .{})` 注册事件时，也要这样修改。如果直接使用生成的记录类型，请注意这些类型也已改名。

| v0.1 | v0.2 |
| --- | --- |
| `.player_chat_event` | `.player_chat` |
| `.block_break_event` | `.block_break` |
| `pumpkin.event.PlayerJoinEventData` | `pumpkin.event.PlayerJoinEvent` |

处理函数中建议使用 `pumpkin.EventData(.player_join)`，让 Zig 根据标签推断记录类型。如果以前用 `switch` 匹配原始事件联合类型，现在请为每个标签分别注册处理函数。SDK 会从宿主的事件资源中读取对应的数据。各字段的定义见 `src/bindings/pumpkin/event.zig`。

## 应该使用哪个命令事件？

如果旧的 `.player_command_send_event` 处理函数会读取 `ev.command` 或设置 `ev.cancelled`，请将**注册处和参数类型**都改成 `.player_command_preprocess`。直接改成 `.player_command_send` 会监听到另一个事件。

```diff
-pub const events = .{ .player_command_send_event = intercept };
+pub const events = .{ .player_command_preprocess = intercept };

-fn intercept(_: pumpkin.Server, ev: *pumpkin.EventData(.player_command_send_event)) void {
+fn intercept(_: pumpkin.Server, ev: *pumpkin.EventData(.player_command_preprocess)) void {
     if (std.mem.eql(u8, ev.command, "oldspawn")) ev.cancelled = true;
 }
```

在测试服务器上依次输入 `/oldspawn` 和 `/oldspawn home`。只有完全匹配的第一条命令会被取消。处理函数收到的命令不含开头的斜杠。

要隐藏命令提示，请使用 `.player_command_send`。其中的 `ev.commands` 包含发送给客户端的命令名称。可以从中删除名称，但新增名称不会生效。玩家仍可手动输入隐藏的命令，因此执行命令时也要检查权限。

### Pumpkin 何时收到修改？

使用默认的 `.blocking = true` 时，SDK 会读取记录并调用处理函数。函数一返回，SDK 就会立即写回记录，即使内容没有改动。只记录日志时可用 `.blocking = false` 跳过写回。稍后执行的任务无法取消命令。

如果测试中要手动构造事件记录，请给 `.block_break` 补上新增的 `target_world` 字段。处理 `.player_interact` 时请检查 `hand`，并在确认 `clicked_face` 有值后再解包。

## 需要检查的三处调用

检查**命令发送者**的权限时，去掉服务器参数。玩家的 `player.hasPermission(node)` 用法不变。

```diff
-const allowed = sender.hasPermission(server, "minecraft:command.gamemode");
+const allowed = sender.hasPermission("minecraft:command.gamemode");
```

`transfer` 现在返回布尔值。返回真值只表示服务器已将数据包加入发送队列，客户端在到达目标服务器前仍可能断开连接。如果只需要发送请求，请用 `_ =` 显式丢弃结果。

```diff
-player.transfer(host, port);
+const queued = player.transfer(host, port);
+if (!queued) std.log.warn("Transfer failed for {s}", .{player.getName()});
```

保存世界年龄时请保留符号。如果文件格式要求 `u64`，请在转换前决定如何处理负值。

```diff
-const ticks: u64 = world.getWorldAge();
+const ticks: i64 = world.getWorldAge();
```

## `Server.broadcast` 已移除

发送纯文本公告时，只需修改一行代码。

```diff
-server.broadcast("Restart in five minutes.");
+pumpkin.msg.broadcast(server, "Restart in five minutes.");
```

要发送带有发送者信息的聊天消息，请调用 `server.broadcastMessage(message, sender)`。它会接管[两个文本组件](./text)的所有权。如果插件还运行 TCP 服务器，请保留 `net.Listener.broadcast`，它仍然负责向已连接的客户端写入数据。

## 如何保留事件中的玩家信息？ {#saved-handles}

玩家加入两秒后可能已经离线。保留句柄无法判断玩家是否仍然在线。

调用 `ev.player.keep()` 保留原来的 `ev.player` 时，SDK 会用一个新句柄写回事件。用完后请调用 `deinit()` 释放保留的玩家句柄。事件中的其他句柄仍会移交给 Pumpkin。

把 UUID 传给定时器，等需要时再查找玩家。

```zig
fn joined(_: pumpkin.Server, ev: *pumpkin.EventData(.player_join)) void {
    _ = pumpkin.tasks.after(.seconds(2), greet, ev.player.getId());
}

fn greet(server: pumpkin.Server, id: pumpkin.uuid.Uuid) void {
    const player = server.getPlayerByUuid(id) orelse return;
    player.sendSystemMessage(pumpkin.msg.plain("Welcome!"), false);
}
```

试着在这两秒内断开连接。`getPlayerByUuid` 会返回 `null`，任务随即结束，不会报错。如果还要保存聊天消息的文本，请[复制实际的字节数据](./memory)。复制切片只会复制指针和长度。

### 能在任务中取消事件吗？

不能。必须在阻塞处理函数返回前决定是否取消事件。设置 `.blocking = false` 时，Pumpkin 会忽略所有改动。可以把记录管理操作等后续工作交给任务处理。

### 哪些操作可以留到下一个游戏刻？

例如，玩家加入时，告诉他是否有权使用 `/gamemode`。把 UUID 传给任务，在任务中查询权限。玩家可能已经离线，发送回复前要再次查找。

```zig
fn scheduleCheck(player: pumpkin.Player) void {
    _ = pumpkin.tasks.after(.fromTicks(1), checkPermission, player.getId());
}

fn checkPermission(server: pumpkin.Server, id: pumpkin.uuid.Uuid) void {
    const player = server.getPlayerByUuid(id) orelse return;
    const pending = player.hasPermissionAsync("minecraft:command.gamemode");
    pumpkin.tasks.then(pending, reply, .{ .server = server, .id = id });
}

fn reply(allowed: bool, data: anytype) void {
    const player = data.server.getPlayerByUuid(data.id) orelse return;
    const text = if (allowed) "You can use /gamemode" else "You do not have permission to use /gamemode";
    player.sendSystemMessage(pumpkin.msg.plain(text), false);
}
```

在加入事件的处理函数中调用 `scheduleCheck(ev.player)`。分别测试有权限和无权限的情况，再试试在结果返回前断开连接。最后一次查询应返回 `null`。如果判断结果必须影响当前事件，请在阻塞处理函数中直接调用 `player.hasPermission`。

遇到 `error.Consumed` 时，检查是否把同一个操作同时交给了 `tasks.then` 和 `wait()`。复制操作后，副本仍共享同一份结果。`http.getAsync` 需要 `http.outbound` 权限，绑定到任务时才开始请求。参见[异步调用](./async)。

## 必须使用异步调用吗？

不用。如果需要立即判断命令能否执行，可以继续使用 `player.hasPermission(node)`。如果两项检查彼此独立，可以[同时发起，再等待结果](./async)。如果可以稍后回复，请将 UUID 传给 `tasks.after`，再在任务中调用 `tasks.then`。

将网络请求移出命令处理函数时，仅把 `http.get` 放进定时任务，只会推迟阻塞发生的时间。改用 `http.getAsync` 后，任务可以在等待时让出执行权，并使用宿主的 TLS 设置。该调用需要申请 `http.outbound` 权限。[同步客户端](./networking)仍通过套接字和 CA 证书文件建立连接。

## 其他需要检查的变化

- 复制**物品**时，用 `item.copy(stack)` 替代手动复制组件的代码。如果之后还要使用两个物品堆，请用 `item.canStack(a, b)`。直接调用 `a.isSimilar(b)` 会消耗 `b`。
- 处理**数据包**时，请对照重新生成的 Java 版和基岩版类型，检查各个 `switch` 分支。`ctx.registerJavaVersions` 接收 Java 版的版本值，`ctx.registerBedrockVersions` 接收协议编号。
- 在运行时修改**命令树**后，调用 `ctx.reloadCommandsForEveryone()` 为已在线的玩家刷新命令。
- 使用 **GameTest** 构建器前，先[检查注册结果](./gametest)。某些宿主虽然提供接口，但调用时仍会返回错误。

## 插件构建成功，Pumpkin 却无法加载

构建组件并检查它的导入。请将示例中的文件名替换为自己的插件文件名。如果已经把插件复制到服务器，请对 `plugins/` 中的副本再执行一次这两条 `wasm-tools` 命令。

```bash
zig build
wasm-tools validate zig-out/my-zig-plugin.wasm
wasm-tools component wit zig-out/my-zig-plugin.wasm
```

检查导入中是否有 `pumpkin:plugin/event@0.2.0` 和 `wasi:cli/environment@0.3.0` 等接口。如果看到 Pumpkin `@0.1.0`，请检查 Zig 实际解析出的依赖，以及服务器上是否仍有旧副本。如果版本正确但 Pumpkin 仍提示 API 版本不匹配，请比较双方使用的 WIT 提交。开发版可能在不更改包版本的情况下修改记录定义。

更新正在使用的插件前，请备份组件、配置和 `plugins/data/<plugin-name>/`。在测试服务器上用现有玩家的存档测试升级流程。保持插件名和[存储格式](./player-data)不变，以便确认插件读取了同一份文件。再次重启服务器，检查新数据是否仍在。如果需要回退，请一起恢复相互匹配的服务器、插件和数据。
