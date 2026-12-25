# 从插件 API v0.1 迁移到 v0.2

如果你的插件只注册命令，请先尝试用新 SDK 重新构建。`player.hasPermission(...)` 这类调用仍然可用。如果你监听事件，请在源码中[搜索 `_event`](#event-names)。通常每个处理函数会有两处需要修改。

已经能成功构建？请检查[为稍后保存的句柄](#saved-handles)。这个变化很容易漏掉，因为旧代码仍然可以编译。

## 我需要哪个 v0.2？

在你本地的 `pumpkin-api-zig` 副本中打开 `src/bindings/plugin.wit`，查找 `package pumpkin:plugin@0.2.0;`。

插件 API `pumpkin:plugin@0.2.0` 对应 Zig SDK `v0.3.0`。该 SDK 会自动引入 [zig-wasi-p3](https://github.com/MegalithOfficial/zig-wasi-p3)。

```bash
zig fetch --save "git+https://github.com/Pumpkin-MC/pumpkin-api-zig#v0.3.0"
```

旧的 **Zig 包标签 `v0.2.0` 和 `v0.2.1`** 附带的是 v0.1 插件 API。如果你在之前的快速入门中固定了其中任一标签，请更新 `build.zig.zon` 中的依赖。插件的 `metadata.version` 可以保持不变。

对于与插件相邻的本地检出，请将 `.dependencies` 下的 `pumpkin_api_zig` 项替换为以下行。

```zig
.pumpkin_api_zig = .{ .path = "../pumpkin-api-zig" },
```

对于已发布的包，请遵循[快速入门](./quick-start)，选择一个列出了你服务器所用 WIT 修订版本的发布版本。这里的示例使用 Zig 0.17.1、`wasm-tools` 和 [WIT `6b55751`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/commit/6b557513c0804135620e49335b9a092f40a90c58)。

### 我需要修改构建脚本吗？

如果你使用 `pumpkin_api.addPlugin`，请保留它。你也可以保留用于依赖的 `pumpkin_api.target(b)` 以及插件中的 `pumpkin.register`。

如果你自己打包组件，请移除添加 Preview 2 reactor 的步骤。Zig 仍以 `wasm32-wasi` 为目标。SDK 现在会将标准库的 Preview 1 调用适配到 WASI Preview 3。你的服务器需要提供 Preview 3。

## 事件名去掉了 `_event` 后缀 {#event-names}

请同时修改注册项和处理函数参数。

```diff
-pub const events = .{ .player_join_event = joined };
+pub const events = .{ .player_join = joined };

-fn joined(_: pumpkin.Server, ev: *pumpkin.EventData(.player_join_event)) void {
+fn joined(_: pumpkin.Server, ev: *pumpkin.EventData(.player_join)) void {
     std.log.info("{s} joined", .{ev.player.getName()});
 }
```

`pumpkin.on(ctx, .player_join, joined, .{})` 也需要做同样的修改。如果你直接使用生成的记录类型，它们的名称也变了。

| v0.1 | v0.2 |
| --- | --- |
| `.player_chat_event` | `.player_chat` |
| `.block_break_event` | `.block_break` |
| `pumpkin.event.PlayerJoinEventData` | `pumpkin.event.PlayerJoinEvent` |

在事件处理函数中优先使用 `pumpkin.EventData(.player_join)`。Zig 会根据标签推断记录类型。如果你过去对原始事件联合类型进行 switch，请改为为每个标签注册一个处理函数。SDK 会从主机的事件资源中读取匹配的负载。字段可在 `src/bindings/pumpkin/event.zig` 中找到。

## 应该使用哪个命令事件？

如果你的旧 `.player_command_send_event` 处理函数检查了 `ev.command` 或设置了 `ev.cancelled`，请将注册项**和**参数都改为 `.player_command_preprocess`。单纯重命名为 `.player_command_send` 会得到另一个事件。

```diff
-pub const events = .{ .player_command_send_event = intercept };
+pub const events = .{ .player_command_preprocess = intercept };

-fn intercept(_: pumpkin.Server, ev: *pumpkin.EventData(.player_command_send_event)) void {
+fn intercept(_: pumpkin.Server, ev: *pumpkin.EventData(.player_command_preprocess)) void {
     if (std.mem.eql(u8, ev.command, "oldspawn")) ev.cancelled = true;
 }
```

请在测试服务器上尝试：输入 `/oldspawn`，然后输入 `/oldspawn home`。只有完全匹配的第一条命令会被取消。处理函数收到的命令不含通常的前导斜杠。

要隐藏命令建议，请改用 `.player_command_send`。它的 `ev.commands` 包含发送给客户端的名称。你可以移除名称，但添加名称不会产生效果。玩家仍然可以手动输入被隐藏的命令。请在命令自身中强制检查权限。

### Pumpkin 何时看到我的修改？

在默认的 `.blocking = true` 下，SDK 会读取记录，调用你的处理函数，并在处理函数返回时立即将其写回，即使你什么也没有修改。在 `.blocking = false` 下，它会跳过设置器。请将其用于日志记录。稍后的任务无法取消该命令。

如果你在测试中构造事件记录，请检查 `.block_break` 新增的 `target_world` 字段。对于 `.player_interact`，请检查 `hand`，并且仅在 `clicked_face` 存在时再解包它。

## 值得搜索的三处调用

从**命令发送者**的权限检查中去掉服务器参数。玩家的 `player.hasPermission(node)` 调用保持不变。

```diff
-const allowed = sender.hasPermission(server, "minecraft:command.gamemode");
+const allowed = sender.hasPermission("minecraft:command.gamemode");
```

`transfer` 现在返回布尔值。返回 `true` 表示服务器已将数据包排入队列。客户端仍可能在到达目标之前断开连接。如果你只关心是否发出了请求，请用 `_ =` 显式丢弃结果。

```diff
-player.transfer(host, port);
+const queued = player.transfer(host, port);
+if (!queued) std.log.warn("Transfer failed for {s}", .{player.getName()});
```

存储世界年龄时请保持有符号类型。如果你的文件格式需要 `u64`，请在转换之前决定如何处理负值。

```diff
-const ticks: u64 = world.getWorldAge();
+const ticks: i64 = world.getWorldAge();
```

## `Server.broadcast` 已被移除

对于普通公告，只需修改一行。

```diff
-server.broadcast("Restart in five minutes.");
+pumpkin.msg.broadcast(server, "Restart in five minutes.");
```

对于带发送者的聊天，请使用 `server.broadcastMessage(message, sender)`。该调用会接管[两个文本组件](./text)。如果你的插件还运行 TCP 服务器，请保留 `net.Listener.broadcast` 不变。它仍然会写入已连接的客户端。

## 从事件中保存玩家 {#saved-handles}

玩家加入两秒后，可能已经离线。保留句柄无法告诉你他们是否仍然在线。

如果你用 `ev.player.keep()` 保留原来的 `ev.player`，SDK 会使用新的句柄写回事件。使用完保留的玩家句柄后，请调用 `deinit()`。事件中的其他句柄仍会转交给 Pumpkin。

请将 UUID 传给定时器，并在需要时查找玩家。

```zig
fn joined(_: pumpkin.Server, ev: *pumpkin.EventData(.player_join)) void {
    _ = pumpkin.tasks.after(.seconds(2), greet, ev.player.getId());
}

fn greet(server: pumpkin.Server, id: pumpkin.uuid.Uuid) void {
    const player = server.getPlayerByUuid(id) orelse return;
    player.sendSystemMessage(pumpkin.msg.plain("Welcome!"), false);
}
```

试着在这两秒内断开连接。`getPlayerByUuid` 会返回 `null`，任务会安静退出。如果你要保存聊天消息的文本，也请[复制字节](./memory)。复制切片只会复制其指针和长度。

### 可以从任务中取消事件吗？

不可以。请在阻塞处理函数返回之前决定是否取消事件。在 `.blocking = false` 时，Pumpkin 会完全忽略你的修改。任务应仅用于之后可以完成的工作，例如记录一条管理操作。

### 什么可以等到下一个 tick？

告诉加入的玩家是否有权使用 `/gamemode`。将他们的 UUID 传给任务，并在任务中开始检查。发送回复前再次查找玩家，以防他们已经断开连接。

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

在加入处理函数中调用 `scheduleCheck(ev.player)`。分别在有权限和无权限的情况下测试，然后尝试在回复前断开连接。最后一次查找应当直接返回 `null`。对于必须影响当前事件的决策，请在阻塞处理函数中改为调用 `player.hasPermission`。

如果遇到 `error.Consumed`，请检查是否将同一个操作同时传给了 `tasks.then` 和 `wait()`。副本会共享结果。调用 `http.getAsync` 需要 `http.outbound`，并且当它附加到任务时才会开始。参见[异步调用](./async)。

## 我必须使用异步吗？

不。如果你需要根据结果决定命令能否运行，请保留 `player.hasPermission(node)`。当两项检查相互独立时，[在等待之前同时启动它们](./async)。对于可以稍后到达的回复，将 UUID 传给 `tasks.after`，并在任务内部调用 `tasks.then`。

如果你正在把 Web 请求从命令中移出，还有一项修改。调度 `http.get` 只会推迟阻塞调用。`http.getAsync` 能让任务让出执行权，并使用主机的 TLS 设置。该路径需要申请 `http.outbound`。[同步客户端](./networking)仍然使用套接字和 CA 文件。

## 其他需要检查的修改

- **物品。** 将手动复制组件替换为 `item.copy(stack)`。如果你之后还会再次使用两个物品堆叠，请使用 `item.canStack(a, b)`。原始的 `a.isSimilar(b)` 会消耗 `b`。
- **数据包。** 将你的 switch 与重新生成的 Java 和 Bedrock 类型进行对比。`ctx.registerJavaVersions` 接受 Java 版本值。`ctx.registerBedrockVersions` 接受协议号。
- **命令。** 如果你在运行时修改命令树，请调用 `ctx.reloadCommandsForEveryone()`，为已在线的玩家刷新。
- **GameTest。** 在使用构建器之前[检查注册结果](./gametest)。有些主机暴露了该接口，但会返回错误。

## 我的插件能构建，但 Pumpkin 无法加载它

构建组件并检查其导入。请使用你插件的文件名。如果你已经将其复制到服务器，请在 `plugins/` 中的副本上运行相同的两条 `wasm-tools` 命令。

```bash
zig build
wasm-tools validate zig-out/my-zig-plugin.wasm
wasm-tools component wit zig-out/my-zig-plugin.wasm
```

查找诸如 `pumpkin:plugin/event@0.2.0` 和 `wasi:cli/environment@0.3.0` 的导入。如果看到 Pumpkin `@0.1.0`，请检查 Zig 解析了哪个依赖，以及服务器上是否仍保留着旧副本。如果版本看起来正确，但 Pumpkin 报告了不同的 API 迭代，请对比 WIT 修订。开发构建可能在不更改包版本的情况下修改记录。

在替换可正常工作的安装之前，请备份组件、配置和 `plugins/data/<plugin-name>/`。在测试服务器上使用现有配置尝试升级。保持插件名称和[存储格式](./player-data)不变，以便判断是否读取了同一个文件。再重启一次，并确认新数据得以保留。如果回滚，请将匹配的服务器、插件和数据一起恢复。
