# 最初のコマンドを作成する

Pumpkin で TypeScript を使用してカスタムコマンドを登録し処理すると、強力な型付けとクリーンな構造が得られます。

---

## 1. クイック例

権限チェック付きで `/hello` コマンドを登録し、プレイヤーに応答を送信する、完全な TypeScript プラグインファイル（`src/index.ts`）の例です。

```typescript [src/index.ts]
import { Plugin, registerPlugin } from "@pumpkinmc/pumpkin-api-ts";
import { PluginMetadata } from "pumpkin:plugin/metadata@0.2.0";
import { Context } from "pumpkin:plugin/context@0.2.0";
import { Command } from "pumpkin:plugin/command@0.2.0";
import { Permission } from "pumpkin:plugin/permission@0.2.0";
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

  onLoad(ctx: Context): void {
    super.onLoad(ctx);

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
    this.registerCommand(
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

## 2. ゲーム内プレビュー

登録されると、コマンドは Minecraft 内でクライアント側の自動補完、構文検証、色付けを自動的に取得します:

<img src="/assets/first_command_preview.png" alt="ゲーム内コマンド自動補完プレビュー" width="500"/>

---

## 3. 仕組み

::: details ステップごとの詳細

### ステップ 1: 権限ノードを定義する
Pumpkin のコマンドには権限ノードが必要です。すべてのプレイヤーにデフォルトで実行を許可するには、`default: { tag: "allow" }` で登録します:
```typescript
const permission: Permission = {
  node: "my_ts_plugin:hello",
  description: "Allows executing the /hello command",
  default: { tag: "allow" },
  children: [],
};
ctx.registerPermission(permission);
```

### ステップ 2: コマンドツリーを構築する
プライマリ名、エイリアス、説明を指定して `Command` をインスタンス化します:
```typescript
const cmd = new Command(["hello", "hi"], "Greets the player");
```

### ステップ 3: コマンドを登録して実行を処理する
コマンドツリーと権限ノードを `this.registerCommand(...)` に渡し、正常に実行された場合は `1` を返します:
```typescript
this.registerCommand(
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

## 次のステップ

- TypeScript でプレイヤーのアクションやサーバーイベントを処理するには、[イベント](./events)を確認してください。
- [基本ロジック](./basic-logic)について詳しく学んでください。
