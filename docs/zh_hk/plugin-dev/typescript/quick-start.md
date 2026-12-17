# 快速入門

你可以使用官方的 [`@pumpkinmc/pumpkin-api-ts`](https://github.com/Pumpkin-MC/pumpkin-api-ts/tree/v0.2.0) 綁定，以 [TypeScript](https://www.typescriptlang.org/) 編寫 Pumpkin 插件。插件會編譯為 WebAssembly 元件，由伺服器從其 `plugins/` 目錄載入。

## 前提條件

開始前，請先安裝以下工具：
- [Node.js](https://nodejs.org/) 24 或更高版本和 Git
- `npm`（隨 Node.js 一起提供）

## 設定項目

1. 為插件建立目錄並初始化 Node.js 項目：

```bash
mkdir my-typescript-plugin
cd my-typescript-plugin
npm init -y
mkdir src
```

2. 請使用支援 WIT `pumpkin:plugin@0.2.0` 的 Pumpkin 0.3 伺服器。從下面指定的提交構建 TypeScript SDK v0.2.0，記得包含 WIT 子模組。

```bash
git clone https://github.com/Pumpkin-MC/pumpkin-api-ts.git
cd pumpkin-api-ts
git checkout 054d03df6c489a39f91167c33f2c056428bc5601
git submodule update --init
```

3. 在 SDK 的 `src/build.js` 中為 `componentize` 新增 `stubWasi: true` 選項。這個版本的 QuickJS 預設匯入 WASI Preview 2，而 Pumpkin 提供 Preview 3。這些範例只使用 Pumpkin 的日誌和遊戲介面，不需要 WASI。調用被替換的 WASI 函數會導致執行時錯誤。

```diff [pumpkin-api-ts/src/build.js]
       optSize: true,
+      stubWasi: true,
       sync: false,
```

4. 在 `pumpkin-api-ts` 目錄中打包 SDK，然後在插件項目中安裝。

```bash
npm install
npm pack
cd ..
npm install ./pumpkin-api-ts/pumpkinmc-pumpkin-api-ts-0.2.0.tgz
```

5. 在 `package.json` 中新增構建指令碼。

```bash
npm pkg set type=module "scripts.build=pumpkin-plugin-build src/index.ts build/my-plugin.wasm"
```

`pumpkin-plugin-build` 工具先用 `esbuild` 打包 TypeScript 原始碼，再將產生的 JavaScript 包轉換為 WebAssembly 組件。

## 編寫插件

建立 `src/index.ts` 作為插件入口點：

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

### 關鍵要素

- **`Plugin` 類**：繼承 `Plugin` 並實現 `metadata()` 方法。
- **`metadata()`**：返回插件資訊（`name`、`version`、`authors`、`description`、`dependencies` 和 `permissions`）。
- **`onLoad(ctx)`**：Pumpkin 載入插件時調用。務必調用 `await super.onLoad(ctx)`，讓 SDK 完成處理器註冊。
- **`registerPlugin(...)`**：向執行階段註冊你的插件實例。
- `export * from "@pumpkinmc/pumpkin-api-ts"` 匯出 WIT `plugin` world 所需的回調。

## 構建並執行

將插件編譯為 WebAssembly 元件：

```bash
npm run build
```

構建完成後，將產生的 `build/my-plugin.wasm` 複製到 Pumpkin 伺服器的 `plugins/` 目錄，然後啟動伺服器：

```bash
cp build/my-plugin.wasm /path/to/pumpkin/plugins/
```

伺服器啟動後，你會在控制台看到 TypeScript 插件的載入訊息：

```text
[INFO] Hello from TypeScript plugin!
```
