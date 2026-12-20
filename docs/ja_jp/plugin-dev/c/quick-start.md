# クイックスタート

このガイドでは、C または C++ を使用して Pumpkin サーバープラグインを書き始める方法を説明します。

## 前提条件

開始する前に、以下がインストールされていることを確認してください:
- [wasi-sdk](https://github.com/WebAssembly/wasi-sdk/releases)（バージョン 31 以降を推奨。`wasm32-wasip3-clang` を提供）
- `curl` と `tar`（または手動ダウンロードツール）

## プロジェクトのセットアップ

1. [CI リリース](https://github.com/Pumpkin-MC/pumpkin-api-c/releases/tag/CI)から C バインディングパッケージの最新バージョンをダウンロードします:

```bash
# Download and extract the archive (replace <hash> with the current commit hash)
curl -OL https://github.com/Pumpkin-MC/pumpkin-api-c/releases/download/CI/pumpkin-api-c-<hash>.tar.xz
tar -xJvf pumpkin-api-c-<hash>.tar.xz
mv pumpkin-api-c-<hash> pumpkin-api
```

このフォルダーには `pumpkin-api/include` ヘッダーと、ビルド済みのスタティックライブラリ `pumpkin-api/lib/libpumpkin-api.a` が用意されています。

## 最初のプラグインを作成する

`pumpkin-api` ディレクトリの隣に `main.c` という名前のファイルを作成します:

```c [main.c]
#include "pumpkin_api.h"
#include <stdio.h>

pumpkin_metadata_t get_meta(void) {
    static const char* authors[] = {"you"};
    return (pumpkin_metadata_t) {
        .name = "my-c-plugin",
        .version = "0.1.0",
        .authors = authors,
        .authors_count = 1,
        .description = "A simple C plugin for Pumpkin",
        .dependencies_count = 0,
        .permissions_count = 0
    };
}

void on_load(plugin_own_context_t ctx) {
    printf("C plugin loaded!\n");
}

REGISTER_PUMPKIN_PLUGIN(((pumpkin_plugin_t){
    .get_metadata = get_meta,
    .on_load = on_load
}))
```

## プラグインをビルドする

`wasi-sdk` の `wasm32-wasip3-clang` を使用してプラグインを WebAssembly にコンパイルします。`/path/to/wasi-sdk` を実際のインストールパスに置き換えてください:

```bash
/path/to/wasi-sdk/bin/wasm32-wasip3-clang -Oz \
    -Ipumpkin-api/include \
    pumpkin-api/lib/libpumpkin-api.a \
    main.c \
    -o my_plugin.wasm \
    -mexec-model=reactor
```

これにより `my_plugin.wasm` が生成されます。このファイルを Pumpkin サーバーの `plugins/` ディレクトリに配置し、サーバーを起動します。
