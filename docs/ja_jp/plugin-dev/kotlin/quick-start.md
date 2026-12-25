# クイックスタート

[Pumpkin Gradle プラグイン](https://plugins.gradle.org/plugin/io.github.pumpkin-mc.plugin)は Kotlin プラグインを WebAssembly コンポーネントとしてビルドします。Maven Central で公開されている [Kotlin API](https://central.sonatype.com/artifact/io.github.pumpkin-mc/pumpkin-api-kt-wasm-wasi)を使用します。

## 前提条件

- JDK 17 以降
- Gradle 9.x ラッパーを含む Gradle プロジェクト

API アーティファクトには生成されたバインディングが含まれます。プラグインのビルドに `wit-bindgen` や Rust は不要で、Gradle プラグインが残りのビルドツールをダウンロードします。

## プラグインプロジェクトを作成する

`my-kotlin-plugin` という名前の Gradle Kotlin DSL プロジェクトを作成します。`settings.gradle.kts` で、プラグインを Plugin Portal から、依存関係を Maven Central から解決します:

```kotlin [settings.gradle.kts]
pluginManagement {
    repositories {
        gradlePluginPortal()
        mavenCentral()
    }
}

rootProject.name = "my-kotlin-plugin"
```

`build.gradle.kts` で Kotlin Multiplatform と Pumpkin Gradle プラグインを適用します:

```kotlin [build.gradle.kts]
import org.jetbrains.kotlin.gradle.ExperimentalWasmDsl

plugins {
    kotlin("multiplatform") version "2.4.0"
    id("io.github.pumpkin-mc.plugin") version "0.1.0"
}

repositories {
    mavenCentral()
}

kotlin {
    @OptIn(ExperimentalWasmDsl::class)
    wasmWasi {
        nodejs()
        binaries.executable()
    }
}

pumpkin {
    apiVersion.set("0.1.0")
    pluginClass.set("example.ExamplePlugin")
}
```

`apiVersion` は `io.github.pumpkin-mc:pumpkin-api-kt-wasm-wasi` リリースを選択します。Gradle プラグインはそのソースを Wasm ターゲットに追加し、ブートストラップを生成します。別途 API 依存関係を宣言する必要はありません。

## プラグインを記述する

`src/wasmWasiMain/kotlin/example/ExamplePlugin.kt` を作成します。設定したクラスは `PumpkinPlugin` を継承し、引数なしのコンストラクターを持つ必要があります。パッケージ名またはクラス名を変更する場合は、`build.gradle.kts` の `pumpkin.pluginClass` を更新してください。

```kotlin [src/wasmWasiMain/kotlin/example/ExamplePlugin.kt]
package example

import plugin.PluginContext
import plugin.PluginMetadata
import plugin.PumpkinPlugin
import pumpkin.Logging

class ExamplePlugin : PumpkinPlugin() {
    override fun metadata() = PluginMetadata(
        name = "my-kotlin-plugin",
        version = "0.1.0",
        authors = listOf("Your name"),
        description = "My first Kotlin plugin",
        dependencies = emptyList(),
        permissions = emptyList(),
    )

    override fun onLoad(context: PluginContext): Result<Unit> {
        Logging.log(Logging.Level.INFO, "Hello from Kotlin!")
        return Result.success(Unit)
    }
}
```

API は WIT エクスポートブリッジを実装しています。Gradle プラグインは `pumpkin.pluginClass` を使用してブートストラップを生成するため、プラグインに `main()` 関数や手動登録は不要です。

## ビルドと読み込み

プラグインプロジェクトで:

```sh
./gradlew build
```

コンポーネントは `build/my-kotlin-plugin.wasm` に出力されます。Pumpkin サーバーの `plugins/` ディレクトリにコピーしてサーバーを起動します。

Kotlin レイヤーについては [API 概要](./api-overview)、型と操作については [WIT 定義](https://github.com/Pumpkin-MC/Pumpkin/tree/60b808ec89e05911c7b33aa3f58f78459105bf30/crates/pumpkin-plugin-wit/v0.1)を参照してください。[イベント](./events)、[タスク](./tasks)、[コマンド](./first-command)ガイドに例があります。

## トラブルシューティング

Gradle プラグインを解決できない場合は、`settings.gradle.kts` の `gradlePluginPortal()` を確認してください。API アーティファクトを解決できない場合は、`build.gradle.kts` の `mavenCentral()` と、`pumpkin.apiVersion` が選択したリリースと一致していることを確認してください。

`type-checking export func`、`no export ... found`、`pumpkin:plugin/...` インポートが見つからない、といったエラーは、プラグインとサーバーが異なる WIT 定義に対してビルドされていることを示すことがよくあります。サーバーと互換性のある API リリースを選択し、コンポーネントを再ビルドしてください。
