# 建立你的第一個指令

本節介紹如何用 TypeScript 註冊和處理自訂指令，並利用型別檢查減少錯誤。

---

## 1. 快速範例

下面是一個完整的 TypeScript 插件（`src/index.ts`）。它註冊 `/hello` 指令，檢查權限後向玩家傳送回覆。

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

    // 1. 註冊權限節點
    const permission: Permission = {
      node: "my_ts_plugin:hello",
      description: "Allows executing the /hello command",
      default: { tag: "allow" },
      children: [],
    };
    ctx.registerPermission(permission);

    // 2. 建構帶別名的指令樹
    const cmd = new Command(["hello", "hi"], "Greets the player");

    // 3. 註冊指令及其處理器和權限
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

## 2. 遊戲內預覽

指令註冊後，Minecraft 用戶端會自動提供指令補全、語法檢查和色彩醒目提示：

<img src="/assets/first_command_preview.png" alt="遊戲內指令自動完成預覽" width="500"/>

---

## 3. 工作原理

::: details 分步解析

### 步驟 1：定義權限節點
Pumpkin 中的指令需要權限節點。使用 `default: { tag: "allow" }` 註冊，預設允許所有玩家執行：
```typescript
const permission: Permission = {
  node: "my_ts_plugin:hello",
  description: "Allows executing the /hello command",
  default: { tag: "allow" },
  children: [],
};
ctx.registerPermission(permission);
```

### 步驟 2：建構指令樹
用主指令名、別名和描述建立一個 `Command` 實例：
```typescript
const cmd = new Command(["hello", "hi"], "Greets the player");
```

### 步驟 3：註冊指令並處理執行
在 `async onLoad` 中將指令、處理器和權限節點傳給 `this.registerCommand(...)`，並等待註冊完成。處理器執行成功後傳回 `1`。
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

## 後續步驟

- 檢視[事件](./events)，瞭解如何在 TypeScript 中處理玩家操作和伺服器事件。
- 進一步瞭解[基本邏輯](./basic-logic)。
