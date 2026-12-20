# クイックスタート

このガイドでは、[D 言語](https://dlang.org/)を使用して Pumpkin サーバープラグインを書き始める方法を説明します。

Pumpkin 用の D プラグインは、公式の [`pumpkin-api-d`](https://github.com/Pumpkin-MC/pumpkin-api-d) バインディングを使用して WebAssembly (Wasm) コンポーネントにコンパイルされます。

---

## 前提条件

Pumpkin 用の D プラグインをビルドする前に、以下がインストールされていることを確認してください:

- **[LDC](https://github.com/ldc-developers/ldc)**: バージョン 1.43 以降（LLVM ベースの D コンパイラー）。
- **`addon-wasi`**: LDC 用の WASI ターゲットパッケージ。
- **[DUB](https://dub.pm/)**: D のパッケージおよびビルドツール（通常 LDC に含まれています）。

---

## 1. プロジェクトのセットアップ

プラグインプロジェクト用の新しいディレクトリを作成し、`dub.json` 設定ファイルを追加します:

```bash
mkdir my-d-plugin
cd my-d-plugin
```

プロジェクトルートに `dub.json` を作成します:

```json [dub.json]
{
    "name": "my-d-plugin",
    "description": "A minimal Pumpkin plugin built with D.",
    "license": "proprietary",
    "authors": ["You"],
    "copyright": "Copyright © 2026, You",

    "dependencies": {
        "pumpkin-api-d": "~>0.1.0"
    },

    "targetType": "executable",
    "dflags": ["-Xcc=-mexec-model=reactor"],
    "buildTypes": {
        "debug": {
            "buildOptions": ["debugMode", "debugInfo"]
        },
        "release": {
            "buildOptions": ["optimize", "inline"],
            "dflags": ["-L-S"]
        }
    }
}
```

> [!NOTE]
> `-Xcc=-mexec-model=reactor` フラグは、WebAssembly リンカーによってプラグインが終了ポイントを持つコマンドラインプログラムではなく、エントリポイントを公開するコンポーネント（リアクター）として扱われるために必要です。

---

## 2. プラグインの記述

`source` ディレクトリを作成し、`source/app.d` にコードを記述します:

```d [source/app.d]
module plugin;

import wit.pumpkin.plugin.plugin;
import wit.common;
import pumpkin.register;

struct MyPlugin {
    @GetMetadata PluginMetadata getMetadata()
    {
        immutable(WitString)[$] authors = [
            "You".witList
        ];

        return (immutable PluginMetadata(
                name: "my-d-plugin".witList,
                version_: "0.1.0".witList,
                authors: authors.witList,
                description: "An example plugin in D.".witList,
                dependencies: WitList!WitString(),
                permissions: WitList!WitString()
        )).witClone;
    }

    @OnLoad
    Result!(void, WitString) onLoad(Context ctx)
    {
        scope (exit)
            ctx.witDrop; // Incoming resources must be cleaned up after use

        log(Level.info, "Hello from D plugin!".witList);
        return ok!WitString;
    }
}

mixin RegisterPlugin!MyPlugin;
```

### 主な要素:
- **`@GetMetadata`**: コンポーネントの読み込み時に Pumpkin が要求するプラグイン情報（名前、バージョン、作者、説明、権限）を定義します。
- **`@OnLoad`**: Pumpkin がプラグインを初期化するときに呼び出されるエントリポイントです。受信したコンテキストリソース（`ctx`）は `ctx.witDrop` で解放してください。
- **`mixin RegisterPlugin!MyPlugin;`**: Pumpkin の WASM ローダーに必要な WebAssembly コンポーネントのエクスポートとボイラープレートを生成します。

---

## 3. プラグインのビルド

`wasm32-wasip3` をターゲットとして WebAssembly コンポーネントにプラグインをコンパイルします:

```bash
dub build -b release -a wasm32-wasip3
```

プロジェクトルートに `my-d-plugin.wasm` が生成されます。

---

## 4. プラグインの実行

1. コンパイルされた `.wasm` ファイルをサーバーの `plugins/` ディレクトリにコピーします:
   ```bash
   cp my-d-plugin.wasm /path/to/pumpkin/plugins/
   ```
2. Pumpkin を起動または再起動します:
   ```bash
   ./pumpkin
   ```
3. サーバーログを確認して、プラグインが読み込まれたことを確認します:
   ```text
   [INFO] Hello from D plugin!
   ```
