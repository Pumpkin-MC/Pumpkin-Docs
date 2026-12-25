# クイックスタート

[Pumpkin Java Gradle プラグイン](https://github.com/Pumpkin-MC/pumpkin-api-java)は、TeaVM（`wasm-gc`）を使用して Java プラグインを WebAssembly コンポーネントとしてビルドします。Maven Central で公開されている [Java API](https://central.sonatype.com/artifact/org.pumpkinmc/pumpkin-api-java)を使用します。

## 前提条件

- JDK 17 以降
- Gradle プロジェクト（Gradle 8.x または 9.x）

API アーティファクトには、生成された WIT バインディングと `PumpkinPlugin` 基底クラスが含まれています。プラグインのビルドに Rust、`wit-bindgen`、`wasm-tools` は不要です。Gradle プラグインが Java バイトコードを TeaVM でコンパイルし、`wit-bindgen-java` を自動的にダウンロードして `.wasm` コンポーネントをパッケージ化します。

## プラグインプロジェクトを作成する

`my-java-plugin` という名前の Gradle Kotlin DSL プロジェクトを作成します。`settings.gradle.kts` で、Gradle Plugin Portal と Maven Central からプラグインを解決します:

```kotlin [settings.gradle.kts]
pluginManagement {
    repositories {
        gradlePluginPortal()
        mavenCentral()
    }
}

rootProject.name = "my-java-plugin"
```

`build.gradle.kts` で、`java` プラグインと `org.pumpkinmc.plugin.java` Gradle プラグインを適用します:

```kotlin [build.gradle.kts]
plugins {
    java
    id("org.pumpkinmc.plugin.java") version "0.2.0"
}

repositories {
    mavenCentral()
}

tasks.withType<JavaCompile>().configureEach {
    options.release.set(17)
}

pumpkin {
    apiVersion.set("0.2.0")
    pluginClass.set("example.ExamplePlugin")
}
```

`apiVersion` は Maven Central から `org.pumpkinmc:pumpkin-api-java` リリースを選択します。Gradle プラグインは API 依存関係を自動的に追加し、`pluginClass` 用の WebAssembly ブートストラップを生成し、バイトコードを TeaVM でコンパイルし、検証済みの WebAssembly コンポーネントを出力します。

## プラグインを記述する

`src/main/java/example/ExamplePlugin.java` を作成します。プラグインクラスは `PumpkinPlugin` を継承し、引数なしのパブリックコンストラクターを持つ必要があります。パッケージ名またはクラス名を変更する場合は、`build.gradle.kts` の `pumpkin.pluginClass` を更新してください。

```java [src/main/java/example/ExamplePlugin.java]
package example;

import java.util.ArrayList;
import java.util.List;
import org.pumpkinmc.api.PumpkinPlugin;
import wit.exports.pumpkin.plugin.Metadata;
import wit.imports.pumpkin.plugin.Context;
import wit.imports.pumpkin.plugin.Logging;
import wit.worlds.Plugin;

public class ExamplePlugin extends PumpkinPlugin {
    @Override
    public Metadata.PluginMetadata metadata() {
        return new Metadata.PluginMetadata(
            "my-java-plugin",
            "0.1.0",
            new ArrayList<>(List.of("Your name")),
            "My first Java plugin",
            new ArrayList<>(),
            new ArrayList<>()
        );
    }

    @Override
    public Plugin.Result<Plugin.Tuple0, String> onLoad(Context.Context_ context) {
        Logging.log(Logging.Level.INFO, "Hello from Java!");
        return ok();
    }

    @Override
    public Plugin.Result<Plugin.Tuple0, String> onUnload(Context.Context_ context) {
        Logging.log(Logging.Level.INFO, "Goodbye from Java!");
        return ok();
    }
}
```

## ビルドと読み込み

プラグインプロジェクトのディレクトリで:

```sh
./gradlew build
```

検証済みの WebAssembly コンポーネントは `build/my-java-plugin.wasm` に出力されます。Pumpkin サーバーの `plugins/` ディレクトリにコピーしてサーバーを起動します。

Java で `/hello` コマンドを登録するには [最初のコマンドを作成する](./first-command) に進むか、[`pumpkin-api-java` リポジトリ](https://github.com/Pumpkin-MC/pumpkin-api-java)でソースコードと例を確認してください。

## トラブルシューティング

- **Gradle プラグインが見つからない**: `org.pumpkinmc.plugin.java` は Maven Central に公開されているため、`settings.gradle.kts` の `pluginManagement.repositories` に `mavenCentral()` が記載されていることを確認してください。
- **API 依存関係が見つからない**: `build.gradle.kts` の `repositories` に `mavenCentral()` があり、`pumpkin.apiVersion` が公開済みリリースと一致することを確認してください。
- **クラスファイルバージョンがサポートされていない**: `JavaCompile` で `options.release.set(17)` が設定されていることを確認してください。これにより、JDK 17 以降で TeaVM と互換性のある JDK 17 バイトコードを生成できます。
