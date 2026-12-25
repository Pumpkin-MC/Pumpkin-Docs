# 基本ロジック

このセクションでは、TypeScript で Pumpkin プラグインを開発する際に利用できるコアアーキテクチャ、ライフサイクルメソッド、組み込みユーティリティについて説明します。

## プラグイン構造

すべての TypeScript プラグインは、`@pumpkinmc/pumpkin-api-ts` が提供する `Plugin` 基底クラスを継承します。

```typescript [src/index.ts]
import { Plugin, registerPlugin } from "@pumpkinmc/pumpkin-api-ts";
import { PluginMetadata } from "pumpkin:plugin/metadata@0.2.0";
import { Context } from "pumpkin:plugin/context@0.2.0";
import * as logging from "pumpkin:plugin/logging@0.2.0";

class MyPlugin extends Plugin {
  metadata(): PluginMetadata {
    return {
      name: "my-ts-plugin",
      version: "0.1.0",
      authors: ["Developer"],
      description: "Plugin structure and basic logic",
      dependencies: [],
      permissions: [],
    };
  }

  onLoad(ctx: Context): void {
    super.onLoad(ctx);
    logging.log("info", "Plugin loaded successfully!");
  }

  onUnload(ctx: Context): void {
    super.onUnload(ctx);
    logging.log("info", "Plugin unloaded. Cleaning up...");
  }
}

registerPlugin(new MyPlugin());

export * from "@pumpkinmc/pumpkin-api-ts";
```

## ライフサイクルメソッド

- **`metadata()`**: プラグインの name、version、authors、description、dependencies、permissions を含む `PluginMetadata` オブジェクトを返します。これは純粋な記述子メソッドであり、ホストインポートを呼び出してはいけません。
- **`onLoad(ctx: Context)`**: 登録後に呼び出されます。コマンド、イベント、初期タスクを設定するにはこのメソッドを使用します。常に `super.onLoad(ctx)` を呼び出してください。
- **`onUnload(ctx: Context)`**: サーバーが停止するかプラグインがアンロードされるときに呼び出されます。リソースをクリーンアップしたり状態を永続化したりするにはこのメソッドを使用します。
- **`handleIpcMessage(sender: PluginId, message: IpcMessage)`**: 他のプラグインから送信されたメッセージを処理するオプションのメソッドです。

## 組み込みヘルパーメソッド

`Plugin` クラスは、一般的なプラグインタスク用のヘルパーメソッドを `this` に提供します:

### イベント登録
```typescript
this.registerEvent(
  ctx,
  "player-join-event",
  (srv, evt) => {
    // Handle event
  },
  "normal", // optional priority: 'lowest' | 'low' | 'normal' | 'high' | 'highest'
  true,     // optional blocking boolean: true awaits handler result
);
```

### コマンド登録
```typescript
this.registerCommand(
  ctx,
  command,
  (sender, srv, args) => {
    return 1;
  },
  "my_plugin.permission", // optional permission string
);
```

### スケジュールタスク
```typescript
// Delayed task (ticks)
this.scheduleDelayedTask(20, (srv) => {
  logging.log("info", "Executed after 20 ticks!");
});

// Repeating task (delayTicks, periodTicks)
this.scheduleRepeatingTask(0, 100, (srv) => {
  logging.log("info", "Executed every 5 seconds (100 ticks)!");
});
```

## ログとテキスト

Pumpkin は `pumpkin:plugin/logging@0.2.0` による構造化ログと、`pumpkin:plugin/text@0.2.0` によるリッチテキスト作成を提供します:

```typescript
import * as logging from "pumpkin:plugin/logging@0.2.0";
import { TextComponent } from "pumpkin:plugin/text@0.2.0";

// Log levels: 'trace', 'debug', 'info', 'warn', 'error'
logging.log("info", "Informational server log");
logging.log("warn", "Warning message");

// Create text components
const message = TextComponent.text("Hello players!");
```
