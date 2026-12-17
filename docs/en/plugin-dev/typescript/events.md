# Events

Events allow your TypeScript plugin to respond to actions occurring on the server, such as players joining, leaving, or chatting.

## Registering an Event

You can register an event handler inside the `onLoad` method of your plugin using `this.registerEvent`.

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

## Event Handlers

A handler receives the server and a borrowed `Event`. Use the matching getter and setter during the callback. The handler returns `void` or `Promise<void>`. Do not retain the event after the callback ends.

To cancel a chat message, add this handler inside `onLoad`. Send the warning before passing the data back to the host, since the setter takes ownership of its resources.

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

## Priorities and Blocking

`this.registerEvent` takes optional priority and blocking parameters:

```typescript
this.registerEvent(ctx, eventType, handler, priority, blocking);
```

- **`priority`**: `'lowest' | 'low' | 'normal' | 'high' | 'highest'`. Determines execution order relative to other plugin handlers (default: `'normal'`).
- **`blocking`** defaults to `true`. The server waits for the handler and allows it to update the event. With `false`, the event is read-only and setter calls fail.

## Common Event Types

Common events available under `EventType` include:

- `'player-join'`
- `'player-leave'`
- `'player-chat'`
- `'player-move'`
- `'player-teleport'`
- `'block-break'`
- `'block-place'`
- `'server-list-ping'`
