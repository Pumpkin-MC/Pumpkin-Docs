# 事件

你可以讓 TypeScript 插件回應玩家加入伺服器、離開或聊天等事件。

## 註冊事件

你可以在插件的 `onLoad` 方法中使用 `this.registerEvent` 註冊事件處理器。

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

## 事件處理器

處理器接收伺服器例項和借用的 `Event`，在回調中使用對應的 getter 和 setter 讀寫資料，返回 `void` 或 `Promise<void>`。回調結束後不能保留事件物件。

要取消聊天訊息，請在 `onLoad` 中新增以下處理器。寫回資料時會將資源的所有權交給宿主，因此先向玩家傳送警告。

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

## 優先順序和阻塞

`this.registerEvent` 接受可選的優先順序和阻塞參數：

```typescript
this.registerEvent(ctx, eventType, handler, priority, blocking);
```

- **`priority`**：`'lowest' | 'low' | 'normal' | 'high' | 'highest'`。確定相對於其他插件處理器的執行順序（預設值：`'normal'`）。
- **`blocking`** 預設為 `true`，伺服器會等待處理器完成並允許它修改事件。設為 `false` 時，事件只讀，調用 setter 會失敗。

## 常見事件類型

`EventType` 下可用的常見事件包括：

- `'player-join'`
- `'player-leave'`
- `'player-chat'`
- `'player-move'`
- `'player-teleport'`
- `'block-break'`
- `'block-place'`
- `'server-list-ping'`
