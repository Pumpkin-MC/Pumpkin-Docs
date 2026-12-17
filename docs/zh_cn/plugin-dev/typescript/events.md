# 事件

你可以让 TypeScript 插件响应玩家加入服务器、离开或聊天等事件。

## 注册事件

你可以在插件的 `onLoad` 方法中使用 `this.registerEvent` 注册事件处理器。

```typescript
import { Plugin, registerPlugin } from "@pumpkinmc/pumpkin-api-ts";
import type { Context } from "pumpkin:plugin/context@0.2.0";
import type { Event } from "pumpkin:plugin/event@0.2.0";
import { TextComponent } from "pumpkin:plugin/text@0.2.0";
import * as logging from "pumpkin:plugin/logging@0.2.0";

class EventPlugin extends Plugin {
  metadata() {
    return {
      name: "event-plugin",
      version: "0.1.0",
      authors: ["Developer"],
      description: "Event handling example",
      dependencies: [],
      permissions: [],
    };
  }

  async onLoad(ctx: Context): Promise<void> {
    await super.onLoad(ctx);

    this.registerEvent(ctx, "player-join", (_server, evt: Event) => {
      const data = evt.getPlayerJoin();
      const name = data.player.getName();
      logging.log("info", `Player ${name} joined!`);
      data.joinMessage = TextComponent.text(`Welcome ${name} to the server!`);
      evt.setPlayerJoin(data);
    }, "normal", true);
  }
}

registerPlugin(new EventPlugin());

export * from "@pumpkinmc/pumpkin-api-ts";
```

## 事件处理器

处理器接收服务器实例和借用的 `Event`，在回调中使用对应的 getter 和 setter 读写数据，返回 `void` 或 `Promise<void>`。回调结束后不能保留事件对象。

要取消聊天消息，请在 `onLoad` 中添加以下处理器。写回数据时会将资源的所有权交给宿主，因此先向玩家发送警告。

```typescript
this.registerEvent(ctx, "player-chat", (_server, evt: Event) => {
  const data = evt.getPlayerChat();
  if (data.message.startsWith("!badword")) {
    data.player.sendSystemMessage(
      TextComponent.text("That phrase is not allowed!"),
      false,
    );
    data.cancelled = true;
    evt.setPlayerChat(data);
  }
}, "normal", true);
```

## 优先级和阻塞

`this.registerEvent` 接受可选的优先级和阻塞参数：

```typescript
this.registerEvent(ctx, eventType, handler, priority, blocking);
```

- **`priority`**：`'lowest' | 'low' | 'normal' | 'high' | 'highest'`。确定相对于其他插件处理器的执行顺序（默认值：`'normal'`）。
- **`blocking`** 默认为 `true`，服务器会等待处理器完成并允许它修改事件。设为 `false` 时，事件只读，调用 setter 会失败。

## 常见事件类型

`EventType` 下可用的常见事件包括：

- `'player-join'`
- `'player-leave'`
- `'player-chat'`
- `'player-move'`
- `'player-teleport'`
- `'block-break'`
- `'block-place'`
- `'server-list-ping'`
