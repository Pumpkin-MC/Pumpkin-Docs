# 基本逻辑

本节介绍 TypeScript 插件的基本结构、生命周期方法和内置工具。

## 插件结构

每个 TypeScript 插件都继承自 `@pumpkinmc/pumpkin-api-ts` 提供的 `Plugin` 基类。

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

## 生命周期方法

- **`metadata()`**：返回包含插件名称、版本、作者、描述、依赖项和权限的 `PluginMetadata` 对象。这是纯描述方法，不得调用宿主导入。
- **`onLoad(ctx: Context)`**：在注册后调用。使用此方法配置命令、事件和初始任务。始终调用 `await super.onLoad(ctx)`。
- **`onUnload(ctx: Context)`**：服务器停止或插件卸载时调用。你可以在这里清理资源或保存状态。
- **`handleIpcMessage(sender: PluginId, message: IpcMessage)`**：可选方法，用于处理其他插件发来的消息。

## 内置辅助方法

`Plugin` 类在 `this` 上提供了以下常用方法：

### 事件注册
```typescript
this.registerEvent(ctx, "player-join", (_srv, evt) => {
  const data = evt.getPlayerJoin();
  logging.log("info", `Player ${data.player.getName()} joined!`);
}, "normal", false);
```

### 命令注册
在 `async onLoad` 中，使用[第一个命令](./first-command)示例定义的 `cmd` 和权限节点，等待注册完成后再返回。权限节点必须以插件名和冒号开头，本例中的前缀是 `my_ts_plugin:`。

```typescript
await this.registerCommand(
  ctx,
  cmd,
  (_sender, _server, _args) => 1,
  "my_ts_plugin:hello",
);
```

### 计划任务
```typescript
// 延迟任务（tick）
this.scheduleDelayedTask(20, (srv) => {
  logging.log("info", "Executed after 20 ticks!");
});

// 重复任务（delayTicks、periodTicks）
this.scheduleRepeatingTask(0, 100, (srv) => {
  logging.log("info", "Executed every 5 seconds (100 ticks)!");
});
```

## 日志和文本

Pumpkin 通过 `pumpkin:plugin/logging@0.2.0` 提供结构化日志，并通过 `pumpkin:plugin/text@0.2.0` 创建富文本：

```typescript
import * as logging from "pumpkin:plugin/logging@0.2.0";
import { TextComponent } from "pumpkin:plugin/text@0.2.0";

function greeting(): TextComponent {
  logging.log("info", "Creating a greeting");
  return TextComponent.text("Hello players!");
}
```
