# 最初のコマンドを作成する

Pumpkin で Go を使用してコマンドを登録することは、TinyGo WASM コンパイルを使用した標準的な Go のイディオムに基づいています。

---

## 1. クイック例

権限チェック付きで `/hello` コマンドを登録し、プレイヤーに応答を送信する、完全な Go プラグインファイル（`main.go`）の例です。

```go [main.go]
package main

import (
	"github.com/Pumpkin-MC/pumpkin-api-go/api"
	"github.com/Pumpkin-MC/pumpkin-api-go/pkg/pumpkin_plugin_command"
	"github.com/Pumpkin-MC/pumpkin-api-go/pkg/pumpkin_plugin_context"
	"github.com/Pumpkin-MC/pumpkin-api-go/pkg/pumpkin_plugin_permission"
	_ "github.com/Pumpkin-MC/pumpkin-api-go/pkg/wit_exports"
)

type MyPlugin struct {
	api.DefaultPlugin
}

func (p *MyPlugin) Metadata() api.Metadata {
	return api.Metadata{
		Name:        "my_go_plugin",
		Version:     "0.1.0",
		Authors:     []string{"Developer"},
		Description: "My first Pumpkin Go plugin",
	}
}

func (p *MyPlugin) OnLoad(ctx *pumpkin_plugin_context.Context) {
	// 1. Register permission node
	ctx.RegisterPermission(pumpkin_plugin_permission.Permission{
		Node:        "my_go_plugin:hello",
		Description: "Allows executing the /hello command",
		Default:     pumpkin_plugin_permission.PermissionDefaultAllow(),
	})

	// 2. Build and register command tree
	cmd := pumpkin_plugin_command.New([]string{"hello", "hi"}, "Greets the player")
	ctx.RegisterCommand(cmd, "my_go_plugin:hello")
}

func (p *MyPlugin) HandleCommand(cmdID uint32, sender pumpkin_plugin_command.CommandSender) int32 {
	sender.SendMessage("Hello from Go Plugin!")
	return 1
}

func init() {
	api.RegisterPlugin(&MyPlugin{})
}

func main() {}
```

---

## 2. ゲーム内プレビュー

登録されると、コマンドは Minecraft 内でクライアント側の自動補完、構文検証、色付けを自動的に取得します:

<img src="/assets/first_command_preview.png" alt="ゲーム内コマンド自動補完プレビュー" width="500"/>

---

## 3. 仕組み

::: details ステップごとの詳細

### ステップ 1: 権限を登録する
`OnLoad` 内で `ctx.RegisterPermission` を呼び出します:
```go
ctx.RegisterPermission(pumpkin_plugin_permission.Permission{
    Node:        "my_go_plugin:hello",
    Description: "Allows executing the /hello command",
    Default:     pumpkin_plugin_permission.PermissionDefaultAllow(),
})
```

### ステップ 2: コマンドツリーを構築する
`pumpkin_plugin_command.New` でコマンドツリーをインスタンス化します:
```go
cmd := pumpkin_plugin_command.New([]string{"hello", "hi"}, "Greets the player")
```

### ステップ 3: 登録と実行
`ctx.RegisterCommand` でコマンドを登録し、`HandleCommand` で実行を処理します:
```go
ctx.RegisterCommand(cmd, "my_go_plugin:hello")
```

:::

---

## 次のステップ

- TinyGo コンパイルを設定するには、[Go クイックスタートガイド](./quick-start)に従ってください。
- [基本ロジック](./basic-logic)について詳しく学んでください。
