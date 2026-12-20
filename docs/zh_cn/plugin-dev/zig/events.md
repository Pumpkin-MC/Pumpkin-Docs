# 事件

服务器会为游戏中发生的大多数事情触发事件：玩家加入、聊天、破坏方块、死亡。插件可以监听其中任何一个事件，查看事件、修改事件或取消事件。

## 监听事件

事件列在 `pub const events` 中，左侧是事件名称，右侧是处理函数：

<!-- #region example -->
```zig [src/main.zig]
const std = @import("std");
const pumpkin = @import("pumpkin");

const MyPlugin = struct {
    pub const metadata: pumpkin.Metadata = .{
        .name = "my-zig-plugin",
        .version = "0.1.0",
    };

    pub const events = .{
        .player_join = onJoin,
        .player_chat = onChat,
        .block_break = onBreak,
    };

    fn onJoin(_: pumpkin.Server, ev: *pumpkin.EventData(.player_join)) void {
        std.log.info("{s} joined", .{ev.player.getName()});
    }

    fn onChat(_: pumpkin.Server, ev: *pumpkin.EventData(.player_chat)) void {
        if (std.mem.find(u8, ev.message, "spoiler") != null) ev.cancelled = true;
    }

    fn onBreak(_: pumpkin.Server, ev: *pumpkin.EventData(.block_break)) void {
        ev.should_drop = false;
    }
};

comptime {
    pumpkin.register(MyPlugin);
}
```
<!-- #endregion example -->

每个处理函数接收服务器和一个指向事件的指针。`pumpkin.EventData(.player_chat)` 是该事件数据的类型，因此编译器知道它有哪些字段，拼错事件名称就无法通过编译。事件及其字段会生成到 `pumpkin.event` 中，在 `pumpkin.EventData(.` 上使用代码补全是浏览它们的快捷方式。

## 修改和取消事件

默认情况下，SDK 会读取本地的事件记录，然后在你的处理函数返回时把整条记录写回。[非阻塞处理函数](./runtime#events)会跳过这一步。大多数事件都有 `cancelled` 字段。设置它会阻止事件发生：上面的聊天消息永远不会被发送，被取消的方块破坏会让方块留在原处。其他字段的工作方式相同。上面的 `onBreak` 处理函数允许方块被破坏，但阻止其掉落任何物品；`player_join` 有一个可以替换的 `join_message`。

## 优先级和阻塞

可以通过将处理函数与 `pumpkin.EventOptions` 配对来为其指定选项：

```zig
pub const events = .{
    .player_chat = .{ onChat, pumpkin.EventOptions{ .priority = .high } },
    .player_join = .{ onJoin, pumpkin.EventOptions{ .blocking = false } },
};
```

`priority` 是 `.highest`、`.high`、`.normal`、`.low` 和 `.lowest` 之一，默认为 `.normal`。

`blocking` 决定服务器是否等待处理函数。默认情况下会等待，这正是处理函数能够修改或取消事件的原因。非阻塞处理函数不会让服务器等待，但它所做的任何更改都会被丢弃，因此只适合仅观察事件的处理函数，例如记录日志或统计。

## 在运行时注册处理函数

`pub const events` 中的处理函数会在 `onLoad` 运行之前注册。若要稍后注册，或仅在某种条件下注册，请使用插件上下文调用 `pumpkin.on`：

```zig
pub fn onLoad(ctx: pumpkin.Context) !void {
    pumpkin.on(ctx, .player_death, onDeath, .{});
}

fn onDeath(_: pumpkin.Server, ev: *pumpkin.EventData(.player_death)) void {
    std.log.info("{s} died", .{ev.player.getName()});
}
```

最后一个参数接受相同的 `EventOptions`。

`examples/hello.zig` 会监听事件并修改加入消息。

## 辅助函数使用的事件

除了声明自己的事件外，还要在 `onLoad` 中初始化辅助函数：

```zig
pub fn onLoad(ctx: pumpkin.Context) !void {
    pumpkin.menu.listen(ctx);
    try pumpkin.prompt.listen(ctx, .{});
}
```

`menu.listen` 处理物品栏点击、菜单关闭和玩家离开。`prompt.listen` 处理聊天和离开，并注册可点击选项背后的命令。它们不会取代 `pub const events` 中的处理函数。请让提示的聊天处理函数保持阻塞，这样捕获的答案才能在广播之前被取消；非阻塞处理函数无法让答案保持私密。

事件值仍具有[回调生命周期](./memory)。请复制需要保留的文本，并把玩家的 UUID 传给[任务](./scheduling)，而不是保存事件指针或其 `Player` 句柄。

## v0.2 中的事件资源

`events` 和 `pumpkin.on` 都使用借用的资源。SDK 会读取类型化记录、调用处理函数，并为阻塞式注册写回记录。如果你用 `ev.player.keep()` 保留了原始的 `ev.player`，SDK 会使用一个全新的句柄来写回事件。完成对保留玩家的使用后，请调用 `deinit()`。事件中的其他句柄仍会转移给 Pumpkin。

对于延迟通知，请复制玩家的 UUID，并在新任务中使用 `server.getPlayerByUuid`。[迁移指南](./migration#saved-handles)展示了这两个回调。在调度任何依赖这些修改的工作之前，请先完成事件修改。
