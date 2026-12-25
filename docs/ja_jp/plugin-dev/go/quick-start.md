# クイックスタート

Pumpkin プラグインは [Go](https://go.dev/) プログラミング言語を使用し、WebAssembly にコンパイルされます。

## 前提条件

開始する前に、以下がインストールされていることを確認してください:
- [Go](https://go.dev/doc/install)（最新バージョンを推奨）
- [TinyGo](https://tinygo.org/getting-started/install/)（WASM のコンパイルに必要）

## 新しいモジュールを初期化する

まず、プロジェクト用の新しいディレクトリを作成し、Go モジュールを初期化します:

```bash
mkdir hello-pumpkin
cd hello-pumpkin
go mod init github.com/yourname/hello-pumpkin
```

次に、Pumpkin Go API を依存関係として追加します:

```bash
go get github.com/Pumpkin-MC/pumpkin-api-go
```

## プロジェクト構造

プロジェクトには少なくとも `main.go` ファイルが必要です。構造は次のようになります:

```text
├── go.mod
├── go.sum
└── main.go
```
