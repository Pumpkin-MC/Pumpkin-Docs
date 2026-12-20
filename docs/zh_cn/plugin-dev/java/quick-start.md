# 快速入门

[Pumpkin Java Gradle 插件](https://github.com/Pumpkin-MC/pumpkin-api-java)使用 TeaVM（`wasm-gc`）将 Java 插件构建为 WebAssembly 组件。它使用发布在 Maven Central 上的 [Java API](https://central.sonatype.com/artifact/org.pumpkinmc/pumpkin-api-java)。

## 前提条件

- JDK 17 或更高版本
- 一个 Gradle 项目（Gradle 8.x 或 9.x）

API 构件包含生成的 WIT 绑定和 `PumpkinPlugin` 基类。构建插件不需要 Rust、`wit-bindgen` 或 `wasm-tools`；Gradle 插件会使用 TeaVM 编译你的 Java 字节码，并自动下载 `wit-bindgen-java` 以打包 `.wasm` 组件。

## 创建插件项目

创建一个名为 `my-java-plugin` 的 Gradle Kotlin DSL 项目。在 `settings.gradle.kts` 中，配置从 Gradle Plugin Portal 和 Maven Central 解析插件：

```kotlin [settings.gradle.kts]
pluginManagement {
    repositories {
        gradlePluginPortal()
        mavenCentral()
    }
}

rootProject.name = "my-java-plugin"
```

在 `build.gradle.kts` 中，应用 `java` 插件和 `org.pumpkinmc.plugin.java` Gradle 插件：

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

`apiVersion` 用于选择 Maven Central 上 `org.pumpkinmc:pumpkin-api-java` 的发布版本。Gradle 插件会自动添加 API 依赖项、为 `pluginClass` 生成 WebAssembly 引导代码、使用 TeaVM 编译字节码，并输出经过验证的 WebAssembly 组件。

## 编写插件

创建 `src/main/java/example/ExamplePlugin.java`。你的插件类必须继承 `PumpkinPlugin`，并具有公共无参数构造函数。如果更改包名或类名，请更新 `build.gradle.kts` 中的 `pumpkin.pluginClass`。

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

## 构建并加载

在插件项目目录中：

```sh
./gradlew build
```

经过验证的 WebAssembly 组件会写入 `build/my-java-plugin.wasm`。将其复制到 Pumpkin 服务器的 `plugins/` 目录，然后启动服务器。

继续阅读[创建你的第一个命令](./first-command)，了解如何在 Java 中注册 `/hello` 命令；或浏览 [`pumpkin-api-java` 仓库](https://github.com/Pumpkin-MC/pumpkin-api-java)以获取源代码和示例。

## 故障排除

- **找不到 Gradle 插件**：请确保 `settings.gradle.kts` 的 `pluginManagement.repositories` 下列出了 `mavenCentral()`，因为 `org.pumpkinmc.plugin.java` 发布在 Maven Central 上。
- **找不到 API 依赖**：请确保 `build.gradle.kts` 的 `repositories` 下包含 `mavenCentral()`，并且 `pumpkin.apiVersion` 与已发布的版本相匹配。
- **不支持的类文件版本**：请确保在 `JavaCompile` 上配置了 `options.release.set(17)`，这样任何 JDK 17+ 都会生成与 TeaVM 兼容的 JDK 17 字节码。
