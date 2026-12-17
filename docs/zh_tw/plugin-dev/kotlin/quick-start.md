# 快速入門

使用 Pumpkin 0.3.0 的 [`pumpkin:plugin@0.2.0`](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/tree/6b557513c0804135620e49335b9a092f40a90c58/v0.2) 介面定義，在本機建置 [Kotlin SDK](https://github.com/Pumpkin-MC/pumpkin-api-kt/tree/06771256e0f848fa6ea547922ade39c26ce9b2b7)。

## 準備 Kotlin SDK

請準備 JDK 17 或更新版本、Rust、Git、支援 `sed` 的 Shell，以及使用 Gradle 9.x Wrapper 的插件專案。先將 WIT 子模組固定到與伺服器相同的版本，再更新繫結產生器的同步呼叫篩選條件。將 API 和 Gradle 插件發佈到本機 Maven 儲存庫時使用 `0.2.0-local`，以便與其他 SDK 版本區分。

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

## 建立插件專案

在自己的插件專案中，將 `mavenLocal()` 放在下面兩個倉庫列表的首位。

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

在 `build.gradle.kts` 中，應用 Kotlin Multiplatform 和 Pumpkin Gradle 插件：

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

`apiVersion` 選擇 Kotlin API 版本。Gradle 插件會將生成的原始碼新增到 Wasm 目標並生成引導程式碼。建構函式和 `metadata()` 中不要呼叫宿主介面。

編譯產生的 WIT 綁定時，Kotlin 編譯器的預設堆積空間可能不足。在插件專案中沿用 SDK 的設定，將 Kotlin 背景程序的堆積上限設為 2 GiB。

```properties [gradle.properties]
kotlin.daemon.jvmargs=-Xmx2g
```

## 編寫插件

建立 `src/wasmWasiMain/kotlin/example/ExamplePlugin.kt`。指定的類別必須繼承 `PumpkinPlugin`，並提供無參數建構函式。如果更改了套件名稱或類別名稱，請同步更新 `build.gradle.kts` 中的 `pumpkin.pluginClass`。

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

API 已實作 WIT 匯出橋接層。Gradle 插件會根據 `pumpkin.pluginClass` 產生引導程式碼，你不必編寫 `main()` 函式或手動註冊插件。

## 建置並載入

在插件專案中執行：

```sh
./gradlew build
wasm-tools component wit build/my-kotlin-plugin.wasm
```

使用 [`wasm-tools`](https://github.com/bytecodealliance/wasm-tools) 確認輸出包含 `export pumpkin:plugin/metadata@0.2.0`。

將產生的元件 `build/my-kotlin-plugin.wasm` 複製到 Pumpkin 伺服器的 `plugins/` 目錄，然後啟動伺服器。

有關 Kotlin 層的資訊，請參閱 [API 概覽](./api-overview)；有關型別和操作的資訊，請參閱 [WIT 定義](https://github.com/Pumpkin-MC/pumpkin-plugin-wit/tree/6b557513c0804135620e49335b9a092f40a90c58/v0.2)。[事件](./events)、[任務](./tasks)和[指令](./first-command)指南中提供了範例。

## 故障排除

如果 Gradle 無法解析依賴，請檢查兩項本地釋出是否成功，以及兩個倉庫列表是否都包含 `mavenLocal()`。重新發布後，請執行 `./gradlew build --refresh-dependencies`。

`type-checking export func`、`no export ... found` 或缺少 `pumpkin:plugin/...` 匯入等錯誤，通常意味著插件和伺服器基於不同的 WIT 定義建構。請選擇與伺服器相容的 API 釋出版本，然後重新建置元件。
