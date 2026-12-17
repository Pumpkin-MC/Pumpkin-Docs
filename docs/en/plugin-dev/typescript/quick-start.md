# Quick Start

Write Pumpkin plugins in [TypeScript](https://www.typescriptlang.org/) using the official [`@pumpkinmc/pumpkin-api-ts`](https://github.com/Pumpkin-MC/pumpkin-api-ts/tree/v0.2.0) bindings. The server loads each compiled WebAssembly component from its `plugins/` directory.

## Prerequisites

Install the following tools before you start.
- [Node.js](https://nodejs.org/) 24 or later and Git
- `npm` (bundled with Node.js)

## Setting Up a Project

1. Create a new directory for your plugin and initialize a Node.js project:

```bash
mkdir my-typescript-plugin
cd my-typescript-plugin
npm init -y
mkdir src
```

2. Use a Pumpkin 0.3 server with WIT `pumpkin:plugin@0.2.0`. Build the TypeScript SDK v0.2.0 from the pinned revision, including its WIT submodule.

```bash
git clone https://github.com/Pumpkin-MC/pumpkin-api-ts.git
cd pumpkin-api-ts
git checkout 054d03df6c489a39f91167c33f2c056428bc5601
git submodule update --init
```

3. In the SDK's `src/build.js`, add `stubWasi: true` to the `componentize` options. This revision of QuickJS imports WASI Preview 2 by default. Pumpkin provides Preview 3. These examples use Pumpkin's logging and game APIs, so they can run without WASI. Calls to stubbed WASI functions will trap.

```diff [pumpkin-api-ts/src/build.js]
       optSize: true,
+      stubWasi: true,
       sync: false,
```

4. Pack the SDK in `pumpkin-api-ts` and install it in your plugin project.

```bash
npm install
npm pack
cd ..
npm install ./pumpkin-api-ts/pumpkinmc-pumpkin-api-ts-0.2.0.tgz
```

5. Add the build script to `package.json`.

```bash
npm pkg set type=module "scripts.build=pumpkin-plugin-build src/index.ts build/my-plugin.wasm"
```

`pumpkin-plugin-build` uses `esbuild` to bundle your TypeScript code, then converts the JavaScript bundle into a WebAssembly component.

## Writing the Plugin

Create `src/index.ts` with your plugin entry point:

```typescript [src/index.ts]
import { Plugin, registerPlugin } from "@pumpkinmc/pumpkin-api-ts";
import type { PluginMetadata } from "pumpkin:plugin/metadata@0.2.0";
import type { Context } from "pumpkin:plugin/context@0.2.0";
import { TextComponent } from "pumpkin:plugin/text@0.2.0";
import * as logging from "pumpkin:plugin/logging@0.2.0";
import type { Event } from "pumpkin:plugin/event@0.2.0";

class MyPlugin extends Plugin {
  metadata(): PluginMetadata {
    return {
      name: "My TypeScript Plugin",
      version: "0.1.0",
      authors: ["You"],
      description: "A sample plugin written in TypeScript",
      dependencies: [],
      permissions: [],
    };
  }

  async onLoad(ctx: Context): Promise<void> {
    await super.onLoad(ctx);
    logging.log("info", "Hello from TypeScript plugin!");

    this.registerEvent(ctx, "player-join", (_srv, evt: Event) => {
      const data = evt.getPlayerJoin();
      const name = data.player.getName();
      logging.log("info", `Player ${name} joined!`);
      data.player.getWorld().broadcastSystemMessage(
        TextComponent.text(`Welcome ${name} to the server!`),
        false,
      );
    }, "normal", false);
  }
}

registerPlugin(new MyPlugin());

export * from "@pumpkinmc/pumpkin-api-ts";
```

### Key Elements

- **`Plugin` Class**: Extend `Plugin` and implement the `metadata()` method.
- **`metadata()`**: Returns plugin information (`name`, `version`, `authors`, `description`, `dependencies`, and `permissions`).
- **`onLoad(ctx)`**: Pumpkin calls this method when it loads the plugin. Always call `await super.onLoad(ctx)` to register pending handlers.
- **`registerPlugin(...)`**: Registers your plugin instance with the runtime.
- `export * from "@pumpkinmc/pumpkin-api-ts"` exposes the callbacks required by the WIT `plugin` world.

## Building and Running

Compile the plugin into a WebAssembly component:

```bash
npm run build
```

Copy the generated `build/my-plugin.wasm` file to your Pumpkin server's `plugins/` folder and start the server.

```bash
cp build/my-plugin.wasm /path/to/pumpkin/plugins/
```

Check the server console for the plugin's startup message.

```text
[INFO] Hello from TypeScript plugin!
```
