# 基本邏輯

本節介紹 TypeScript 插件的基本結構、生命週期方法和內建工具。

## 插件結構

每個 TypeScript 插件都繼承自 `@pumpkinmc/pumpkin-api-ts` 提供的 `Plugin` 基類。

```typescript [src/index.ts]
import { Plugin, registerPlugin } from "@pumpkinmc/pumpkin-api-ts";
import type { PluginMetadata } from "pumpkin:plugin/metadata@0.2.0";
import type { Context } from "pumpkin:plugin/context@0.2.0";
import * as logging from "pumpkin:plugin/logging@0.2.0";

class MyPlugin extends Plugin {
  metadata(): PluginMetadata {
    return {
      name: "my_ts_plugin",
      version: "0.1.0",
      authors: ["Developer"],
      description: "Plugin structure and basic logic",
      dependencies: [],
      permissions: [],
    };
  }

  async onLoad(ctx: Context): Promise<void> {
    await super.onLoad(ctx);
    logging.log("info", "Plugin loaded successfully!");
  }

  async onUnload(ctx: Context): Promise<void> {
    await super.onUnload(ctx);
    logging.log("info", "Plugin unloaded. Cleaning up...");
  }
}

registerPlugin(new MyPlugin());

export * from "@pumpkinmc/pumpkin-api-ts";
```

## 生命週期方法

- **`metadata()`**：返回包含插件名稱、版本、作者、描述、依賴項和權限的 `PluginMetadata` 物件。這是純描述方法，不得呼叫主機匯入。
- **`onLoad(ctx: Context)`**：在註冊後呼叫。使用此方法設定指令、事件和初始任務。始終呼叫 `await super.onLoad(ctx)`。
- **`onUnload(ctx: Context)`**：伺服器停止或插件卸載時呼叫。你可以在這裡清理資源或儲存狀態。
- **`handleIpcMessage(sender: PluginId, message: IpcMessage)`**：可選方法，用於處理其他插件發來的訊息。

## 內建輔助方法

`Plugin` 類在 `this` 上提供了以下常用方法：

### 事件註冊
```typescript
this.registerEvent(ctx, "player-join", (_srv, evt) => {
  const data = evt.getPlayerJoin();
  logging.log("info", `Player ${data.player.getName()} joined!`);
}, "normal", false);
```

### 指令註冊
在 `async onLoad` 中，使用[第一個指令](./first-command)範例定義的 `cmd` 和權限節點，等待註冊完成後再返回。權限節點必須以插件名稱和冒號開頭，本例中的前綴是 `my_ts_plugin:`。

```typescript
await this.registerCommand(
  ctx,
  cmd,
  (_sender, _server, _args) => 1,
  "my_ts_plugin:hello",
);
```

### 計劃任務
```typescript
// 延遲任務（tick）
this.scheduleDelayedTask(20, (srv) => {
  logging.log("info", "Executed after 20 ticks!");
});

// 重複任務（delayTicks、periodTicks）
this.scheduleRepeatingTask(0, 100, (srv) => {
  logging.log("info", "Executed every 5 seconds (100 ticks)!");
});
```

## 日誌和文字

Pumpkin 透過 `pumpkin:plugin/logging@0.2.0` 提供結構化日誌，並透過 `pumpkin:plugin/text@0.2.0` 建立富文字：

```typescript
import * as logging from "pumpkin:plugin/logging@0.2.0";
import { TextComponent } from "pumpkin:plugin/text@0.2.0";

function greeting(): TextComponent {
  logging.log("info", "Creating a greeting");
  return TextComponent.text("Hello players!");
}
```
