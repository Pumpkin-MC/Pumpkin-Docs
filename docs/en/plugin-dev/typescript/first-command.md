# Creating Your First Command

Use TypeScript to define a custom command and a strongly typed handler.

---

## 1. Quick Example

This complete TypeScript plugin (`src/index.ts`) registers `/hello`, checks permissions, and replies to the player.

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

    // 1. Register permission node
    const permission: Permission = {
      node: "my_ts_plugin:hello",
      description: "Allows executing the /hello command",
      default: { tag: "allow" },
      children: [],
    };
    ctx.registerPermission(permission);

    // 2. Build the command tree with aliases
    const cmd = new Command(["hello", "hi"], "Greets the player");

    // 3. Register the command with handler and permission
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

## 2. In-Game Preview

Once you register the command, the Minecraft client provides autocompletion, syntax validation, and syntax highlighting.

<img src="/assets/first_command_preview.png" alt="In-Game Command Autocompletion Preview" width="500"/>

---

## 3. How It Works

::: details Step-by-Step Breakdown

### Step 1: Define the Permission Node
Commands in Pumpkin require a permission node. Register it with `default: { tag: "allow" }` to allow execution by default for all players:
```typescript
const permission: Permission = {
  node: "my_ts_plugin:hello",
  description: "Allows executing the /hello command",
  default: { tag: "allow" },
  children: [],
};
ctx.registerPermission(permission);
```

### Step 2: Build the Command Tree
Instantiate a `Command` with the primary name, aliases, and description:
```typescript
const cmd = new Command(["hello", "hi"], "Greets the player");
```

### Step 3: Register Command & Handle Execution
In `async onLoad`, await `this.registerCommand(...)` with the command, handler and permission node. The handler returns `1` on success.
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

## Next Steps

- See [Events](./events) to handle player actions and server events in TypeScript.
- Learn more about [Basic Logic](./basic-logic).
