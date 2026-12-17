# 创建你的第一个命令

本节介绍如何用 TypeScript 注册和处理自定义命令，并利用类型检查减少错误。

---

## 1. 快速示例

下面是一个完整的 TypeScript 插件（`src/index.ts`）。它注册 `/hello` 命令，检查权限后向玩家发送回复。

```typescript [src/index.ts]
import { Plugin, registerPlugin } from "@pumpkinmc/pumpkin-api-ts";
import type { PluginMetadata } from "pumpkin:plugin/metadata@0.2.0";
import type { Context } from "pumpkin:plugin/context@0.2.0";
import { Command } from "pumpkin:plugin/command@0.2.0";
import type { Permission } from "pumpkin:plugin/permission@0.2.0";
import { TextComponent } from "pumpkin:plugin/text@0.2.0";

class HelloPlugin extends Plugin {
  metadata(): PluginMetadata {
    return {
      name: "my_ts_plugin",
      version: "0.1.0",
      authors: ["Developer"],
      description: "My first Pumpkin TypeScript plugin",
      dependencies: [],
      permissions: [],
    };
  }

  async onLoad(ctx: Context): Promise<void> {
    await super.onLoad(ctx);

    // 1. 注册权限节点
    const permission: Permission = {
      node: "my_ts_plugin:hello",
      description: "Allows executing the /hello command",
      default: { tag: "allow" },
      children: [],
    };
    ctx.registerPermission(permission);

    // 2. 构建带别名的命令树
    const cmd = new Command(["hello", "hi"], "Greets the player");

    // 3. 注册命令及其处理器和权限
    await this.registerCommand(
      ctx,
      cmd,
      (sender, _server, _args) => {
        sender.sendMessage(TextComponent.text("Hello from TypeScript Plugin!"));
        return 1;
      },
      "my_ts_plugin:hello",
    );
  }
}

registerPlugin(new HelloPlugin());

export * from "@pumpkinmc/pumpkin-api-ts";
```

---

## 2. 游戏内预览

命令注册后，Minecraft 客户端会自动提供命令补全、语法检查和颜色高亮：

<img src="/assets/first_command_preview.png" alt="游戏内命令自动补全预览" width="500"/>

---

## 3. 工作原理

::: details 分步解析

### 步骤 1：定义权限节点
Pumpkin 中的命令需要权限节点。使用 `default: { tag: "allow" }` 注册，默认允许所有玩家执行：
```typescript
const permission: Permission = {
  node: "my_ts_plugin:hello",
  description: "Allows executing the /hello command",
  default: { tag: "allow" },
  children: [],
};
ctx.registerPermission(permission);
```

### 步骤 2：构建命令树
用主命令名、别名和描述创建一个 `Command` 实例：
```typescript
const cmd = new Command(["hello", "hi"], "Greets the player");
```

### 步骤 3：注册命令并处理执行
在 `async onLoad` 中将命令、处理器和权限节点传给 `this.registerCommand(...)`，并等待注册完成。处理器执行成功后返回 `1`。
```typescript
await this.registerCommand(
  ctx,
  cmd,
  (sender, server, args) => {
    sender.sendMessage(TextComponent.text("Hello from TypeScript Plugin!"));
    return 1;
  },
  "my_ts_plugin:hello",
);
```

:::

---

## 后续步骤

- 查看[事件](./events)，了解如何在 TypeScript 中处理玩家操作和服务器事件。
- 进一步了解[基本逻辑](./basic-logic)。
