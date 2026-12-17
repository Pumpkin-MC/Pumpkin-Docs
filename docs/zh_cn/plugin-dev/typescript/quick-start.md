# 快速入门

你可以使用官方的 [`@pumpkinmc/pumpkin-api-ts`](https://github.com/Pumpkin-MC/pumpkin-api-ts/tree/v0.2.0) 绑定，以 [TypeScript](https://www.typescriptlang.org/) 编写 Pumpkin 插件。插件会编译为 WebAssembly 组件，由服务器从其 `plugins/` 目录加载。

## 前提条件

开始前，请先安装以下工具：
- [Node.js](https://nodejs.org/) 24 或更高版本和 Git
- `npm`（随 Node.js 一起提供）

## 设置项目

1. 为插件创建目录并初始化 Node.js 项目：

```bash
mkdir my-typescript-plugin
cd my-typescript-plugin
npm init -y
mkdir src
```

2. 请使用支持 WIT `pumpkin:plugin@0.2.0` 的 Pumpkin 0.3 服务器。从下面指定的提交构建 TypeScript SDK v0.2.0，记得包含 WIT 子模块。

```bash
git clone https://github.com/Pumpkin-MC/pumpkin-api-ts.git
cd pumpkin-api-ts
git checkout 054d03df6c489a39f91167c33f2c056428bc5601
git submodule update --init
```

3. 在 SDK 的 `src/build.js` 中为 `componentize` 添加 `stubWasi: true` 选项。这个版本的 QuickJS 默认导入 WASI Preview 2，而 Pumpkin 提供 Preview 3。这些示例只使用 Pumpkin 的日志和游戏接口，不需要 WASI。调用被替换的 WASI 函数会导致运行时错误。

```diff [pumpkin-api-ts/src/build.js]
       optSize: true,
+      stubWasi: true,
       sync: false,
```

4. 在 `pumpkin-api-ts` 目录中打包 SDK，然后在插件项目中安装。

```bash
npm install
npm pack
cd ..
npm install ./pumpkin-api-ts/pumpkinmc-pumpkin-api-ts-0.2.0.tgz
```

5. 在 `package.json` 中添加构建脚本。

```bash
npm pkg set type=module "scripts.build=pumpkin-plugin-build src/index.ts build/my-plugin.wasm"
```

`pumpkin-plugin-build` 工具先用 `esbuild` 打包 TypeScript 源代码，再将產生的 JavaScript 包转换为 WebAssembly 组件。

## 编写插件

创建 `src/index.ts` 作为插件入口点：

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

### 关键要素

- **`Plugin` 类**：继承 `Plugin` 并实现 `metadata()` 方法。
- **`metadata()`**：返回插件信息（`name`、`version`、`authors`、`description`、`dependencies` 和 `permissions`）。
- **`onLoad(ctx)`**：Pumpkin 加载插件时调用。务必调用 `await super.onLoad(ctx)`，让 SDK 完成处理器注册。
- **`registerPlugin(...)`**：向运行时注册你的插件实例。
- `export * from "@pumpkinmc/pumpkin-api-ts"` 导出 WIT `plugin` world 所需的回调。

## 构建并运行

将插件编译为 WebAssembly 组件：

```bash
npm run build
```

构建完成后，将產生的 `build/my-plugin.wasm` 复制到 Pumpkin 服务器的 `plugins/` 目录，然后启动服务器：

```bash
cp build/my-plugin.wasm /path/to/pumpkin/plugins/
```

服务器启动后，你会在控制台看到 TypeScript 插件的加载消息：

```text
[INFO] Hello from TypeScript plugin!
```
