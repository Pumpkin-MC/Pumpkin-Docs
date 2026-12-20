# 基本ロジックを書く

## プラグインのエントリポイント

Go では、プラグインは `api.Plugin` インターフェースを実装し、`init()` 関数で自身を登録する必要があります。また、WebAssembly 互換性のために `wit_exports` をインポートする必要があります。

:::code-group

```go [main.go]
package main

import (
	"github.com/Pumpkin-MC/pumpkin-api-go/api"
	"github.com/Pumpkin-MC/pumpkin-api-go/pkg/pumpkin_plugin_context"
	"github.com/Pumpkin-MC/pumpkin-api-go/pkg/pumpkin_plugin_logging"
	_ "github.com/Pumpkin-MC/pumpkin-api-go/pkg/wit_exports" // Required for WASM exports
)

type MyPlugin struct {
	api.DefaultPlugin
}

func (p *MyPlugin) Metadata() api.Metadata {
	return api.Metadata{
		Name:    "my-go-plugin",
		Version: "0.1.0",
		Authors: []string{"you"},
	}
}

func (p *MyPlugin) OnLoad(ctx *pumpkin_plugin_context.Context) {
	pumpkin_plugin_logging.Log(pumpkin_plugin_logging.LevelInfo(), "Go plugin loaded!")
}

func init() {
	api.RegisterPlugin(&MyPlugin{})
}

func main() {}
```

:::

## プラグインをコンパイルする

プラグインを WebAssembly にコンパイルするには、**TinyGo** を使用する必要があります。標準の Go コンパイラーは、Pumpkin が必要とする特定の WASI ターゲットをまだ同じようにはサポートしていません。

プロジェクトフォルダーで次のコマンドを実行します:

```bash
tinygo build -o my_plugin.wasm -target=wasi main.go
```

これにより、Pumpkin が読み込める `my_plugin.wasm` ファイルが生成されます。

## プラグインをテストする

プラグインのインストールは、プラグインのバイナリ（`.wasm`）を Pumpkin サーバーの `plugins/` フォルダーに置くだけです。

サーバーを起動して `/plugins` コマンドを実行すると、プラグインが一覧に表示されるはずです。
