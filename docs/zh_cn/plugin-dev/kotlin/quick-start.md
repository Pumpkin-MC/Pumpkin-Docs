# 快速入门

使用 Pumpkin 0.3.0 的 [`pumpkin:plugin@0.2.0`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/tree/6b557513c0804135620e49335b9a092f40a90c58/v0.2) 接口定义，在本地构建 [Kotlin SDK](https://github.com/Pumpkin-MC/pumpkin-api-kt/tree/06771256e0f848fa6ea547922ade39c26ce9b2b7)。

## 准备 Kotlin SDK

请准备 JDK 17 或更高版本、Rust、Git、带有 `sed` 的 Shell，以及使用 Gradle 9.x Wrapper 的插件项目。先将 WIT 子模块固定到与服务器一致的版本，再更新绑定生成器的同步调用筛选条件。将 API 和 Gradle 插件发布到本地 Maven 仓库时使用 `0.2.0-local`，以便和其他 SDK 构建区分开。

```sh
git clone https://github.com/Pumpkin-MC/pumpkin-api-kt.git
cd pumpkin-api-kt
git checkout 06771256e0f848fa6ea547922ade39c26ce9b2b7
git submodule update --init wit
git -C wit checkout 6b557513c0804135620e49335b9a092f40a90c58
grep '^package ' wit/v0.2/plugin.wit
# package pumpkin:plugin@0.2.0;
sed 's/@0\.2\.[0-9][0-9]*#/@0.2.0#/g' api/build.gradle.kts > api/build.gradle.kts.tmp
mv api/build.gradle.kts.tmp api/build.gradle.kts
./gradlew -PpumpkinApiVersion=0.2.0-local :api:publishToMavenLocal :gradle-plugin:publishToMavenLocal
cd ..
```

## 创建插件项目

在自己的插件项目中，将 `mavenLocal()` 放在下面两个仓库列表的首位。

```kotlin [settings.gradle.kts]
pluginManagement {
    repositories {
        mavenLocal()
        gradlePluginPortal()
        mavenCentral()
    }
}

rootProject.name = "my-kotlin-plugin"
```

在 `build.gradle.kts` 中，应用 Kotlin Multiplatform 和 Pumpkin Gradle 插件：

```kotlin [build.gradle.kts]
import org.jetbrains.kotlin.gradle.ExperimentalWasmDsl

plugins {
    kotlin("multiplatform") version "2.5.0"
    id("org.pumpkinmc.plugin") version "0.2.0-local"
}

repositories {
    mavenLocal()
    mavenCentral()
}

kotlin {
    @OptIn(ExperimentalWasmDsl::class)
    wasmWasi {
        wasmtime()
        binaries.executable()
    }
}

pumpkin {
    apiVersion.set("0.2.0-local")
    pluginClass.set("example.ExamplePlugin")
}
```

`apiVersion` 选择 Kotlin API 版本。Gradle 插件会将生成的源代码添加到 Wasm 目标并生成引导代码。构造函数和 `metadata()` 中不要调用宿主接口。

编译生成的 WIT 绑定时，Kotlin 编译器的默认堆空间可能不足。在插件项目中沿用 SDK 的配置，将 Kotlin 守护进程的最大堆空间设为 2 GiB。

```properties [gradle.properties]
kotlin.daemon.jvmargs=-Xmx2g
```

## 编写插件

创建 `src/wasmWasiMain/kotlin/example/ExamplePlugin.kt`。你指定的类必须继承 `PumpkinPlugin`，并提供无参数构造函数。如果更改了包名或类名，请同步更新 `build.gradle.kts` 中的 `pumpkin.pluginClass`。

```kotlin [src/wasmWasiMain/kotlin/example/ExamplePlugin.kt]
package example

import org.pumpkinmc.plugin.PluginContext
import org.pumpkinmc.plugin.PluginMetadata
import org.pumpkinmc.plugin.PumpkinPlugin
import org.pumpkinmc.api.Logging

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

API 已实现 WIT 导出桥接层。Gradle 插件会根据 `pumpkin.pluginClass` 生成引导代码，你无需编写 `main()` 函数或手动注册插件。

## 构建并加载

在插件项目中运行：

```sh
./gradlew build
wasm-tools component wit build/my-kotlin-plugin.wasm
```

使用 [`wasm-tools`](https://github.com/bytecodealliance/wasm-tools) 检查输出是否包含 `export pumpkin:plugin/metadata@0.2.0`。

将產生的组件 `build/my-kotlin-plugin.wasm` 复制到 Pumpkin 服务器的 `plugins/` 目录，然后启动服务器。

有关 Kotlin 层的信息，请参阅 [API 概览](./api-overview)；有关类型和操作的信息，请参阅 [WIT 定义](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/tree/6b557513c0804135620e49335b9a092f40a90c58/v0.2)。[事件](./events)、[任务](./tasks)和[命令](./first-command)指南中提供了示例。

## 故障排除

如果 Gradle 无法解析依赖，请检查两项本地发布是否成功，以及两个仓库列表是否都包含 `mavenLocal()`。重新发布后，请运行 `./gradlew build --refresh-dependencies`。

`type-checking export func`、`no export ... found` 或缺少 `pumpkin:plugin/...` 导入等错误，通常意味着插件和服务器基于不同的 WIT 定义构建。请选择与服务器兼容的 API 发布版本，然后重新构建组件。
