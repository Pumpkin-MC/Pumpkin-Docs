# イベント

イベントを使用すると、プレイヤーの参加、退出、チャットなど、サーバーで発生するアクションに TypeScript プラグインが応答できます。

## イベントの登録

プラグインの `onLoad` メソッド内で `this.registerEvent` を使用してイベントハンドラーを登録できます。

```typescript
import { Plugin, registerPlugin } from "@pumpkinmc/pumpkin-api-ts";
import { Context } from "pumpkin:plugin/context@0.2.0";
import { PlayerJoinEventData } from "pumpkin:plugin/event@0.2.0";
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

  onLoad(ctx: Context): void {
    super.onLoad(ctx);

    this.registerEvent(
      ctx,
      "player-join-event",
      (_server, evt: PlayerJoinEventData) => {
        logging.log("info", `Player ${evt.player.getName()} joined!`);

        // Custom welcome message
        evt.joinMessage = TextComponent.text(`Welcome ${evt.player.getName()} to the server!`);
        return evt;
      },
    );
  }
}

registerPlugin(new EventPlugin());

export * from "@pumpkinmc/pumpkin-api-ts";
```

## イベントハンドラー

イベントハンドラーは、`Server` インスタンスと型付きイベントデータを受け取るコールバック関数です:

```typescript
(server: Server, eventData: T) => T | void
```

- ハンドラーがブロッキングの場合、イベントデータを返すと変更がサーバーに適用されます。
- キャンセルをサポートするイベントをキャンセルするには、`evt.cancelled = true` を設定します。

```typescript
import { PlayerChatEventData } from "pumpkin:plugin/event@0.2.0";

this.registerEvent(
  ctx,
  "player-chat-event",
  (_server, evt: PlayerChatEventData) => {
    if (evt.message.startsWith("!badword")) {
      evt.cancelled = true;
      evt.player.sendMessage(TextComponent.text("That phrase is not allowed!"));
    }
    return evt;
  },
);
```

## 優先度とブロッキング

`this.registerEvent` はオプションの優先度とブロッキングパラメーターを受け取ります:

```typescript
this.registerEvent(ctx, eventType, handler, priority, blocking);
```

- **`priority`**: `'lowest' | 'low' | 'normal' | 'high' | 'highest'`。他のプラグインハンドラーに対する実行順序を決定します（デフォルト: `'normal'`）。
- **`blocking`**: `true`（デフォルト）の場合、サーバーはハンドラーを待機し、イベントから返された変更を適用します。`false` の場合、ハンドラーはサーバーパイプラインをブロックせずに実行され、返された変更は無視されます。

## 一般的なイベント種別

`EventType` で利用できる一般的なイベントには次のものがあります:

- `'player-join-event'`
- `'player-leave-event'`
- `'player-chat-event'`
- `'player-move-event'`
- `'player-teleport-event'`
- `'block-break-event'`
- `'block-place-event'`
- `'server-list-ping-event'`
