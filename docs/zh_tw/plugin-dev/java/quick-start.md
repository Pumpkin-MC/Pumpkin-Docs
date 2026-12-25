# 快速入門

[Pumpkin Java Gradle 插件](https://github.com/Pumpkin-MC/pumpkin-api-java)使用 TeaVM（`wasm-gc`）將 Java 插件建構為 WebAssembly 元件。它使用發布在 Maven Central 上的 [Java API](https://central.sonatype.com/artifact/org.pumpkinmc/pumpkin-api-java)。

## 前提條件

- JDK 17 或更新版本
- 一個 Gradle 專案（Gradle 8.x 或 9.x）

API 構件包含生成的 WIT 繫結和 `PumpkinPlugin` 基底類別。建構插件不需要 Rust、`wit-bindgen` 或 `wasm-tools`；Gradle 插件會使用 TeaVM 編譯你的 Java 位元組碼，並自動下載 `wit-bindgen-java` 以封裝 `.wasm` 元件。

## 建立插件專案

建立一個名為 `my-java-plugin` 的 Gradle Kotlin DSL 專案。在 `settings.gradle.kts` 中，設定從 Gradle Plugin Portal 和 Maven Central 解析插件：

```kotlin [settings.gradle.kts]
pluginManagement {
    repositories {
        gradlePluginPortal()
        mavenCentral()
    }
}

rootProject.name = "my-java-plugin"
```

在 `build.gradle.kts` 中，套用 `java` 插件和 `org.pumpkinmc.plugin.java` Gradle 插件：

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

`apiVersion` 會從 Maven Central 選擇 `org.pumpkinmc:pumpkin-api-java` 的發行版本。Gradle 插件會自動新增 API 相依性、為 `pluginClass` 生成 WebAssembly 啟動程式碼、使用 TeaVM 編譯位元組碼，並輸出經驗證的 WebAssembly 元件。

## 撰寫插件

建立 `src/main/java/example/ExamplePlugin.java`。你的插件類別必須繼承 `PumpkinPlugin`，並具有公用的無參數建構函式。如果你變更套件或類別名稱，請更新 `build.gradle.kts` 中的 `pumpkin.pluginClass`。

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

## 建構並載入

在插件專案目錄中：

```sh
./gradlew build
```

經驗證的 WebAssembly 元件會寫入 `build/my-java-plugin.wasm`。將其複製到 Pumpkin 伺服器的 `plugins/` 目錄，然後啟動伺服器。

繼續閱讀[建立你的第一個指令](./first-command)，瞭解如何在 Java 中註冊 `/hello` 指令；或瀏覽 [`pumpkin-api-java` 儲存庫](https://github.com/Pumpkin-MC/pumpkin-api-java)以取得原始碼和範例。

## 疑難排解

- **找不到 Gradle 插件**：請確保 `settings.gradle.kts` 的 `pluginManagement.repositories` 下列出了 `mavenCentral()`，因為 `org.pumpkinmc.plugin.java` 發布在 Maven Central 上。
- **找不到 API 相依性**：請確保 `build.gradle.kts` 的 `repositories` 下包含 `mavenCentral()`，並且 `pumpkin.apiVersion` 與已發布的版本相符。
- **不支援的類別檔案版本**：請確保在 `JavaCompile` 上設定了 `options.release.set(17)`，這樣任何 JDK 17+ 都會產生與 TeaVM 相容的 JDK 17 位元組碼。
