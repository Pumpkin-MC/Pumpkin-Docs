# クイックスタート

Pumpkin プラグインは、公式の [`@pumpkinmc/pumpkin-api-ts`](https://github.com/Pumpkin-MC/pumpkin-api-ts) バインディングを使用して [TypeScript](https://www.typescriptlang.org/) で書くことができます。プラグインは WebAssembly コンポーネントにコンパイルされ、サーバーは `plugins/` ディレクトリから読み込みます。

## 前提条件

始める前に、以下をインストールしていることを確認してください:
- [Node.js](https://nodejs.org/)（バージョン 18 以降を推奨）
- `npm`（Node.js に同梱）

## プロジェクトのセットアップ

1. プラグイン用の新しいディレクトリを作成し、Node.js プロジェクトを初期化します:

```bash
mkdir my-typescript-plugin
cd my-typescript-plugin
npm init -y
```

2. [CI リリース](https://github.com/Pumpkin-MC/pumpkin-api-ts/releases/tag/CI)から Pumpkin TypeScript バインディングをインストールします:

```bash
npm install https://github.com/Pumpkin-MC/pumpkin-api-ts/releases/download/CI/pumpkinmc-pumpkin-api-ts-XXXXXXXX.tgz
```

> [!TIP]
> [GitHub Releases](https://github.com/Pumpkin-MC/pumpkin-api-ts/releases) ページから最新の `.tgz` アーカイブをダウンロードし、`npm install ./pumpkinmc-pumpkin-api-ts-*.tgz` を実行することもできます。

3. `package.json` にビルドスクリプトを追加します:

```json [package.json]
{
  "name": "my-typescript-plugin",
  "version": "0.1.0",
  "type": "module",
  "scripts": {
    "build": "pumpkin-plugin-build src/index.ts build/my-plugin.wasm"
  },
  "dependencies": {
    "@pumpkinmc/pumpkin-api-ts": "..."
  }
}
```

`pumpkin-plugin-build` ツールは `esbuild` を使用して TypeScript ソースコードをバンドルし、JavaScript バンドルを WebAssembly コンポーネント化します。

## プラグインを書く

プラグインのエントリポイントとして `src/index.ts` を作成します:

```typescript [src/index.ts]
import { Plugin, registerPlugin } from "@pumpkinmc/pumpkin-api-ts";
import { PluginMetadata } from "pumpkin:plugin/metadata@0.2.0";
import { Context } from "pumpkin:plugin/context@0.2.0";
import { TextComponent } from "pumpkin:plugin/text@0.2.0";
import * as logging from "pumpkin:plugin/logging@0.2.0";
import { PlayerJoinEventData } from "pumpkin:plugin/event@0.2.0";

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

  onLoad(ctx: Context): void {
    super.onLoad(ctx);
    logging.log("info", "Hello from TypeScript plugin!");

    this.registerEvent(
      ctx,
      "player-join-event",
      (_srv, evt: PlayerJoinEventData) => {
        logging.log("info", `Player ${evt.player.getName()} joined!`);

        evt.player
          .getWorld()
          .broadcastSystemMessage(
            TextComponent.text(
              `Welcome ${evt.player.getName()} to the server!`,
            ),
            false,
          );
      },
    );
  }
}

registerPlugin(new MyPlugin());

export * from "@pumpkinmc/pumpkin-api-ts";
```

### 主な要素

- **`Plugin` クラス**: `Plugin` を継承し、`metadata()` メソッドを実装します。
- **`metadata()`**: プラグイン情報（`name`、`version`、`authors`、`description`、`dependencies`、`permissions`）を返します。
- **`onLoad(ctx)`**: Pumpkin がプラグインを読み込むときに呼び出されます。保留中のハンドラーを登録するために、常に `super.onLoad(ctx)` を呼び出してください。
- **`registerPlugin(...)`**: プラグインインスタンスをランタイムに登録します。
- **`export * from "@pumpkinmc/pumpkin-api-ts"`**: WIT ワールド契約を満たすために必要な WASI コンポーネントシンボルを再エクスポートします。

## ビルドと実行

プラグインを WebAssembly コンポーネントにコンパイルします:

```bash
npm run build
```

これにより `build/my-plugin.wasm` が生成されます。このファイルを Pumpkin サーバーの `plugins/` フォルダーにコピーし、サーバーを起動します:

```bash
cp build/my-plugin.wasm /path/to/pumpkin/plugins/
```

サーバーが起動すると、コンソールに TypeScript プラグインが読み込まれたことが表示されます:

```text
[INFO] Hello from TypeScript plugin!
```
