# 最初のコマンドを作成する

Pumpkin 用の C でコマンドを書くことは、オーバーヘッドが小さく、高速で、C の WIT バインディングを使用します。

---

## 1. クイック例

権限チェック付きで `/hello` コマンドを登録し、プレイヤーに応答を送信する、完全な C プラグインファイル（`main.c`）の例です。

```c [main.c]
#include <stdio.h>
#include "pumpkin_api.h"

void plugin_on_load(pumpkin_context_t ctx) {
    // 1. Register permission node
    pumpkin_permission_t perm = {
        .node = "my_c_plugin:hello",
        .description = "Allows executing the /hello command",
        .default_access = PERMISSION_DEFAULT_ALLOW
    };
    pumpkin_register_permission(ctx, &perm);

    // 2. Build and register command tree
    const char* names[] = {"hello", "hi"};
    pumpkin_command_t cmd = pumpkin_command_new(names, 2, "Greets the player");
    
    pumpkin_register_command(ctx, cmd, "my_c_plugin:hello");
}

int32_t plugin_handle_command(uint32_t command_id, pumpkin_sender_t sender, pumpkin_server_t server) {
    pumpkin_sender_send_message(sender, "Hello from C Plugin!");
    return 1;
}

pumpkin_metadata_t plugin_get_metadata() {
    pumpkin_metadata_t meta = {
        .name = "my_c_plugin",
        .version = "0.1.0",
        .description = "My first Pumpkin C plugin"
    };
    return meta;
}
```

---

## 2. ゲーム内プレビュー

登録されると、コマンドは Minecraft 内でクライアント側の自動補完、構文検証、色付けを自動的に取得します:

<img src="/assets/first_command_preview.png" alt="ゲーム内コマンド自動補完プレビュー" width="500"/>

---

## 3. 仕組み

::: details ステップごとの詳細

### ステップ 1: 権限構造体を定義する
`pumpkin_permission_t` 構造体を設定し、`pumpkin_register_permission` を呼び出します:
```c
pumpkin_permission_t perm = {
    .node = "my_c_plugin:hello",
    .description = "Allows executing the /hello command",
    .default_access = PERMISSION_DEFAULT_ALLOW
};
pumpkin_register_permission(ctx, &perm);
```

### ステップ 2: コマンドツリーを構築する
名前配列と説明を渡してコマンドツリーを作成します:
```c
const char* names[] = {"hello", "hi"};
pumpkin_command_t cmd = pumpkin_command_new(names, 2, "Greets the player");
```

### ステップ 3: コマンドを登録して実行を処理する
コマンドハンドルを `pumpkin_register_command` に渡し、`plugin_handle_command` 内で応答を処理します:
```c
pumpkin_register_command(ctx, cmd, "my_c_plugin:hello");
```

:::

---

## 次のステップ

- コンパイラツールチェーンをセットアップするには、[C クイックスタートガイド](./quick-start)を確認してください。
