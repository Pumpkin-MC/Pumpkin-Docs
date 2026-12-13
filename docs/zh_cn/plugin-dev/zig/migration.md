# 从插件 API v0.1 迁移到 v0.2

如果插件只注册了几个命令，更新依赖后先试着编译。原来的 `player.hasPermission(...)` 仍然可用。监听事件的插件通常要改两个地方：事件注册和处理函数的参数。

## 先确认你用的是哪个 v0.2

插件 API `pumpkin:plugin@0.2.0` 对应 Zig SDK `v0.3.0`。Zig 会自动下载 [zig-wasi-p3](https://github.com/MegalithOfficial/zig-wasi-p3)。

```bash
zig fetch --save "git+https://github.com/Pumpkin-MC/pumpkin-api-zig#v0.3.0"
```

打开 SDK 的 `src/bindings/plugin.wit`，找到 `package pumpkin:plugin@0.2.0;`。Zig 包的旧标签 `v0.2.1` 仍然使用 API v0.1。插件自己的 `metadata.version` 可以保持不变。

这里使用 Zig 0.17.1、`wasm-tools`、[WIT 6b55751](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/commit/6b557513c0804135620e49335b9a092f40a90c58) 和支持 WASI Preview 3 的服务器。开发版即使包名相同，WIT 定义也可能不同。

## 替换依赖

如果 SDK 和插件在同一父目录下，只需替换 `build.zig.zon` 中 `.dependencies` 下的这一项。使用发布版时，按[快速入门](./quick-start)选择对应的标签。

```zig
.pumpkin_api_zig = .{ .path = "../pumpkin-api-zig" },
```

`pumpkin_api.addPlugin`、`pumpkin_api.target(b)` 和 `pumpkin.register` 保持不变。Zig 仍然以 `wasm32-wasi` 为目标。SDK 负责将标准库的 Preview 1 调用转到 Preview 3。只有自己打包组件的插件才需要移除旧的 Preview 2 适配器。

## 事件名去掉了 `_event`

```diff
-pub const events = .{ .player_join_event = joined };
+pub const events = .{ .player_join = joined };

-fn joined(_: pumpkin.Server, ev: *pumpkin.EventData(.player_join_event)) void {
+fn joined(_: pumpkin.Server, ev: *pumpkin.EventData(.player_join)) void {
     std.log.info("{s} joined", .{ev.player.getName()});
 }
```

通过 `pumpkin.on` 注册的事件也要改。原来直接引用 `PlayerJoinEventData` 的地方改用 `PlayerJoinEvent`。其他字段可以在 `src/bindings/pumpkin/event.zig` 中查到。

## 应该用哪个事件拦截玩家输入的命令？

如果你曾在 `.player_command_send_event` 中读取 `ev.command` 或修改 `ev.cancelled`，请把注册处和参数类型都改成 `.player_command_preprocess`。只去掉 `_event` 会监听到另一个事件。

```diff
-pub const events = .{ .player_command_send_event = intercept };
+pub const events = .{ .player_command_preprocess = intercept };

-fn intercept(_: pumpkin.Server, ev: *pumpkin.EventData(.player_command_send_event)) void {
+fn intercept(_: pumpkin.Server, ev: *pumpkin.EventData(.player_command_preprocess)) void {
     if (std.mem.eql(u8, ev.command, "oldspawn")) ev.cancelled = true;
 }
```

在测试服务器上依次输入 `/oldspawn` 和 `/oldspawn home`。只有第一条会被取消。处理函数收到的命令不含通常的开头斜杠。

要隐藏命令提示，请在 `.player_command_send` 中从 `ev.commands` 删去相应名称。服务器会忽略新增的名称。玩家仍可手动输入隐藏的命令，因此要在执行命令时检查权限。

### 服务器何时收到修改？

默认的 `.blocking = true` 下，SDK 读取记录，在处理函数返回时立即写回，即使没有任何改动。只记日志时可用 `.blocking = false` 跳过写回。稍后运行的任务无法再取消命令。

手动构造测试数据时，请给 `.block_break` 补上 `target_world`。处理 `.player_interact` 时请检查 `hand`，并在使用 `clicked_face` 前判断它是否有值。

## 三处调用变化

检查 `CommandSender` 的权限时去掉服务器参数。玩家的 `player.hasPermission(node)` 用法不变。

```diff
-const allowed = sender.hasPermission(server, "minecraft:command.gamemode");
+const allowed = sender.hasPermission("minecraft:command.gamemode");
```

`transfer` 现在返回布尔值。`true` 只表示数据包已排队等待发送，玩家到达目标服务器前仍可能断线。若不需要结果，用 `_ =` 显式丢弃。

```diff
-player.transfer(host, port);
+const queued = player.transfer(host, port);
+if (!queued) std.log.warn("Transfer failed for {s}", .{player.getName()});
```

世界年龄现在用有符号整数表示。如果文件格式要求 `u64`，请在转换前处理负值。

```diff
-const ticks: u64 = world.getWorldAge();
+const ticks: i64 = world.getWorldAge();
```

## 如何替换 `server.broadcast`

```diff
-server.broadcast("Restart in five minutes.");
+pumpkin.msg.broadcast(server, "Restart in five minutes.");
```

`pumpkin.msg.broadcast` 发送系统消息。如果要显示发送者，请使用 `server.broadcastMessage(message, sender)`。它会接管两个文本组件。不要批量替换所有的 `.broadcast(`，TCP 监听器的 `net.Listener.broadcast` 仍然有效。

## 为什么延迟发送的欢迎消息会失败？

如果用 `ev.player.keep()` 保留原来的玩家句柄，SDK 会用新句柄回写事件。用完后请调用 `deinit()` 释放保留的句柄。其他句柄仍会交还 Pumpkin。延迟发送消息时，建议用 UUID 重新查找玩家，因为玩家可能已经离线。

```zig
fn joined(_: pumpkin.Server, ev: *pumpkin.EventData(.player_join)) void {
    _ = pumpkin.tasks.after(.seconds(2), greet, ev.player.getId());
}

fn greet(server: pumpkin.Server, id: pumpkin.uuid.Uuid) void {
    const player = server.getPlayerByUuid(id) orelse return;
    player.sendSystemMessage(pumpkin.msg.plain("Welcome!"), false);
}
```

两秒内玩家可能已经退出，此时直接返回即可。需要保留聊天内容时，请复制字符串本身。`.blocking = false` 会丢弃事件修改。要拦截消息，必须在原来的阻塞处理函数中决定。耗时的查询可以交给[异步任务](./async)。

### 哪些操作可以留到下一刻？

玩家加入时，告诉他是否有权使用 `/gamemode`。把 UUID 传给任务，在任务中查询权限。玩家可能已经离线，发送消息前要再次查找。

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

在加入事件中调用 `scheduleCheck(ev.player)`。分别测试有权限和无权限的情况，再试试在结果返回前退出。最后一次查询会返回 `null`。如果需要阻止当前事件，请在阻塞处理函数中直接调用 `player.hasPermission`。

遇到 `error.Consumed` 时，检查是否把同一个操作同时交给了 `tasks.then` 和 `wait()`。复制操作也会共享结果。`http.getAsync` 需要 `http.outbound` 权限，绑定到任务时才开始请求。参见[异步调用](./async)。

## 还有哪些代码需要检查？

- `item.copy` 和 `item.canStack` 保留原来的物品句柄。直接调用 `a.isSimilar(b)` 会消耗 `b`。
- 如果插件处理数据包，请核对 Java 和 Bedrock 类型。运行时修改命令树后，调用 `ctx.reloadCommandsForEveryone()`。
- 使用 [GameTest](./gametest) 时检查注册结果。测试升级前备份组件、配置和 `plugins/data/<plugin-name>/`，保持插件名和存储格式不变。

## 服务器仍然加载旧版？

```bash
zig build
wasm-tools validate zig-out/my-zig-plugin.wasm
wasm-tools component wit zig-out/my-zig-plugin.wasm
```

查看导入的 `pumpkin:plugin/event@0.2.0` 和 `wasi:cli/environment@0.3.0`。如果仍显示旧版本，请核对依赖和实际复制到 `plugins/` 的文件。在测试服务器上修改一条消息，试试在欢迎消息发出前退出，再重启一次确认玩家数据仍在。需要回退时，一起恢复服务器、插件和数据。
